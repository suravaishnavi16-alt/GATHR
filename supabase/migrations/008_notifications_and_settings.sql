-- GATHR Module 8: Notifications, Privacy Settings & Account Management
-- Run this migration in your Supabase SQL Editor.

-- 1. Upgrade notifications table with structured type & related entity links
alter table public.notifications
  add column if not exists notification_type text not null default 'system' check (
    notification_type in (
      'connection_request',
      'connection_decision',
      'group_request',
      'group_decision',
      'meetup_plan',
      'meetup_reminder',
      'arrival_update',
      'experience_interaction',
      'achievement_verification',
      'system'
    )
  ),
  add column if not exists related_event_id uuid references public.events(id) on delete set null,
  add column if not exists related_group_id uuid references public.groups(id) on delete set null,
  add column if not exists related_request_id uuid;

drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id, is_read, created_at desc);

-- 2. Upgrade profiles with persisted privacy & notification preferences
alter table public.profiles
  add column if not exists default_experience_visibility text not null default 'private' check (
    default_experience_visibility in ('private', 'event_participants', 'accepted_connections', 'public')
  ),
  add column if not exists achievement_visibility text not null default 'private' check (
    achievement_visibility in ('private', 'connections_only', 'event_opt_in')
  ),
  add column if not exists notify_connections boolean not null default true,
  add column if not exists notify_groups boolean not null default true,
  add column if not exists notify_meetups boolean not null default true,
  add column if not exists notify_experiences boolean not null default true;

-- 3. Account deletion requests table
create table if not exists public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending', 'processed', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (user_id)
);

alter table public.account_deletion_requests enable row level security;

drop policy if exists "Users can view own deletion request" on public.account_deletion_requests;
create policy "Users can view own deletion request"
  on public.account_deletion_requests
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own deletion request" on public.account_deletion_requests;
create policy "Users can create own deletion request"
  on public.account_deletion_requests
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- 4. RPCs for managing blocked users in Settings
create or replace function public.get_blocked_users()
returns table (
  block_id uuid,
  blocked_user_id uuid,
  display_name text,
  organization text,
  created_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    ub.id as block_id,
    ub.blocked_id as blocked_user_id,
    coalesce(p.display_name, 'GATHR Member') as display_name,
    p.organization,
    ub.created_at
  from public.user_blocks ub
  left join public.profiles p on p.id = ub.blocked_id
  where ub.blocker_id = auth.uid()
  order by ub.created_at desc;
$$;

grant execute on function public.get_blocked_users() to authenticated;

create or replace function public.unblock_user(target_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.user_blocks
  where blocker_id = auth.uid() and blocked_id = target_user_id;
end;
$$;

grant execute on function public.unblock_user(uuid) to authenticated;

create or replace function public.request_account_deletion(deletion_reason text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.account_deletion_requests (user_id, reason, status)
  values (v_user_id, trim(coalesce(deletion_reason, '')), 'pending')
  on conflict (user_id) do update
    set reason = trim(coalesce(deletion_reason, '')),
        status = 'pending',
        created_at = now();

  -- Immediately lock down profile visibility & event discoverability
  update public.profiles
  set profile_visibility = 'private',
      default_event_discoverable = false,
      accepts_connection_requests = false,
      accepts_group_requests = false
  where id = v_user_id;

  update public.event_memberships
  set is_discoverable = false,
      allow_connection_requests = false,
      allow_group_requests = false
  where user_id = v_user_id;
end;
$$;

grant execute on function public.request_account_deletion(text) to authenticated;
