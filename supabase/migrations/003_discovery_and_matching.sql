-- GATHR Module 3: Event-Scoped People Discovery, Blocks, Dismissals & Matching RPCs
-- Run this migration in your Supabase SQL Editor.

-- 1. User blocks (enforced in all discovery & connection queries)
create table if not exists public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (blocker_id <> blocked_id),
  unique (blocker_id, blocked_id)
);

alter table public.user_blocks enable row level security;

drop policy if exists "Users can view own blocks" on public.user_blocks;
create policy "Users can view own blocks"
  on public.user_blocks
  for select
  to authenticated
  using (auth.uid() = blocker_id);

drop policy if exists "Users can block users" on public.user_blocks;
create policy "Users can block users"
  on public.user_blocks
  for insert
  to authenticated
  with check (auth.uid() = blocker_id);

drop policy if exists "Users can unblock users" on public.user_blocks;
create policy "Users can unblock users"
  on public.user_blocks
  for delete
  to authenticated
  using (auth.uid() = blocker_id);

-- 2. Recommendation dismissals (per user, event, and mode)
create table if not exists public.recommendation_dismissals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  dismissed_user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'connection' check (mode in ('connection', 'team')),
  created_at timestamptz not null default now(),
  unique (user_id, event_id, dismissed_user_id, mode)
);

alter table public.recommendation_dismissals enable row level security;

drop policy if exists "Users can manage own dismissals" on public.recommendation_dismissals;
create policy "Users can manage own dismissals"
  on public.recommendation_dismissals
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Allow authenticated users to send connection requests (only if not blocked)
drop policy if exists "Users can send connection requests" on public.connection_requests;
create policy "Users can send connection requests"
  on public.connection_requests
  for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and sender_id <> receiver_id
    and not exists (
      select 1 from public.user_blocks ub
      where (ub.blocker_id = sender_id and ub.blocked_id = receiver_id)
         or (ub.blocker_id = receiver_id and ub.blocked_id = sender_id)
    )
  );

-- Prevent duplicate pending connection requests between same pair in an event
create unique index if not exists idx_unique_pending_connection_request
  on public.connection_requests (event_id, sender_id, receiver_id)
  where status = 'pending';

-- 4. Performance indexes for database-level discovery filtering
create index if not exists idx_event_memberships_discovery
  on public.event_memberships (event_id, is_discoverable)
  where is_discoverable = true;

create index if not exists idx_user_blocks_pair
  on public.user_blocks (blocker_id, blocked_id);

create index if not exists idx_dismissals_lookup
  on public.recommendation_dismissals (user_id, event_id, mode);

-- 5. Trusted database RPC for event-scoped discoverable attendees
-- Enforces: same event, explicit opt-in, mode permission, non-private profile, no blocks, pagination, and safe fields only.
create or replace function public.get_discoverable_event_attendees(
  target_event_id uuid,
  discovery_mode text default 'connection',
  search_query text default null,
  exclude_dismissed boolean default true,
  page_limit integer default 20,
  page_offset integer default 0
)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  organization text,
  bio text,
  skills text[],
  interests text[],
  languages text[],
  participation_intent text,
  allow_connection_requests boolean,
  allow_group_requests boolean
)
language sql
security definer
set search_path = public
as $$
  select
    p.id as user_id,
    p.display_name,
    p.avatar_url,
    p.organization,
    p.bio,
    p.skills,
    p.interests,
    p.languages,
    em.participation_intent,
    em.allow_connection_requests,
    em.allow_group_requests
  from public.event_memberships em
  join public.profiles p on p.id = em.user_id
  where em.event_id = target_event_id
    -- Requesting user must belong to the same event
    and exists (
      select 1
      from public.event_memberships self_em
      where self_em.event_id = target_event_id
        and self_em.user_id = auth.uid()
    )
    -- Exclude self
    and em.user_id <> auth.uid()
    -- Must have explicitly enabled discovery for this event
    and em.is_discoverable = true
    -- Must have completed onboarding and not set profile to strictly private
    and p.onboarding_completed = true
    and p.profile_visibility <> 'private'
    -- Mode-specific consent enforcement
    and (
      (discovery_mode = 'connection' and em.allow_connection_requests = true and p.accepts_connection_requests = true)
      or
      (discovery_mode = 'team' and em.allow_group_requests = true and p.accepts_group_requests = true)
      or
      (discovery_mode not in ('connection', 'team') and false)
    )
    -- Enforce mutual block exclusion
    and not exists (
      select 1 from public.user_blocks ub
      where (ub.blocker_id = auth.uid() and ub.blocked_id = em.user_id)
         or (ub.blocker_id = em.user_id and ub.blocked_id = auth.uid())
    )
    -- Optional dismissal exclusion
    and (
      exclude_dismissed = false
      or not exists (
        select 1 from public.recommendation_dismissals rd
        where rd.user_id = auth.uid()
          and rd.event_id = target_event_id
          and rd.dismissed_user_id = em.user_id
          and rd.mode = discovery_mode
      )
    )
    -- Database-side search over allowed fields only
    and (
      search_query is null
      or trim(search_query) = ''
      or p.display_name ilike '%' || trim(search_query) || '%'
      or coalesce(p.organization, '') ilike '%' || trim(search_query) || '%'
      or p.bio ilike '%' || trim(search_query) || '%'
      or exists (
        select 1 from unnest(p.skills) s where s ilike '%' || trim(search_query) || '%'
      )
      or exists (
        select 1 from unnest(p.interests) i where i ilike '%' || trim(search_query) || '%'
      )
    )
  order by em.updated_at desc, p.display_name asc
  limit greatest(1, least(page_limit, 50))
  offset greatest(0, page_offset);
$$;

grant execute on function public.get_discoverable_event_attendees(uuid, text, text, boolean, integer, integer) to authenticated;

-- 6. Trusted database RPC for single event-scoped profile inspection (prevents URL bypass)
create or replace function public.get_discoverable_event_profile(
  target_event_id uuid,
  target_user_id uuid
)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  organization text,
  bio text,
  skills text[],
  interests text[],
  languages text[],
  participation_intent text,
  allow_connection_requests boolean,
  allow_group_requests boolean
)
language sql
security definer
set search_path = public
as $$
  select
    p.id as user_id,
    p.display_name,
    p.avatar_url,
    p.organization,
    p.bio,
    p.skills,
    p.interests,
    p.languages,
    em.participation_intent,
    em.allow_connection_requests,
    em.allow_group_requests
  from public.event_memberships em
  join public.profiles p on p.id = em.user_id
  where em.event_id = target_event_id
    and em.user_id = target_user_id
    and exists (
      select 1
      from public.event_memberships self_em
      where self_em.event_id = target_event_id
        and self_em.user_id = auth.uid()
    )
    and em.is_discoverable = true
    and p.onboarding_completed = true
    and p.profile_visibility <> 'private'
    and not exists (
      select 1 from public.user_blocks ub
      where (ub.blocker_id = auth.uid() and ub.blocked_id = em.user_id)
         or (ub.blocker_id = em.user_id and ub.blocked_id = auth.uid())
    );
$$;

grant execute on function public.get_discoverable_event_profile(uuid, uuid) to authenticated;
