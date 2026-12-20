-- GATHR Module 7: Post-Event Experiences, Media Storage, Achievements & Mutual Feedback
-- Run this migration in your Supabase SQL Editor.

-- 1. Supabase Storage bucket for event experiences & achievement evidence
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gathr-media',
  'gathr-media',
  true,
  31457280, -- 30 MB max
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'application/pdf'
  ]
)
on conflict (id) do nothing;

drop policy if exists "Authenticated users can upload own media" on storage.objects;
create policy "Authenticated users can upload own media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'gathr-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Authenticated users can view media" on storage.objects;
create policy "Authenticated users can view media"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'gathr-media');

drop policy if exists "Users can delete own media" on storage.objects;
create policy "Users can delete own media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'gathr-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 2. Event Experiences
create table if not exists public.event_experiences (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  project_highlights text not null default '',
  what_learned text not null default '',
  collaborators_note text not null default '',
  visibility text not null default 'private' check (
    visibility in ('private', 'event_participants', 'accepted_connections', 'public')
  ),
  allow_public_policy boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.event_experiences enable row level security;

drop trigger if exists set_event_experiences_updated_at on public.event_experiences;
create trigger set_event_experiences_updated_at
  before update on public.event_experiences
  for each row
  execute function public.handle_updated_at();

-- Visibility & block enforcement on event_experiences
drop policy if exists "Users can view permitted event experiences" on public.event_experiences;
create policy "Users can view permitted event experiences"
  on public.event_experiences
  for select
  to authenticated
  using (
    auth.uid() = author_id
    or (
      not exists (
        select 1 from public.user_blocks ub
        where (ub.blocker_id = auth.uid() and ub.blocked_id = event_experiences.author_id)
           or (ub.blocker_id = event_experiences.author_id and ub.blocked_id = auth.uid())
      )
      and (
        (
          visibility = 'event_participants'
          and exists (
            select 1 from public.event_memberships em
            where em.event_id = event_experiences.event_id
              and em.user_id = auth.uid()
          )
        )
        or (
          visibility = 'accepted_connections'
          and exists (
            select 1 from public.connection_requests cr
            where cr.event_id = event_experiences.event_id
              and cr.status = 'accepted'
              and ((cr.sender_id = auth.uid() and cr.receiver_id = event_experiences.author_id)
                or (cr.sender_id = event_experiences.author_id and cr.receiver_id = auth.uid()))
          )
        )
        or (
          visibility = 'public' and allow_public_policy = true
        )
      )
    )
  );

drop policy if exists "Event participants can create own experiences" on public.event_experiences;
create policy "Event participants can create own experiences"
  on public.event_experiences
  for insert
  to authenticated
  with check (
    auth.uid() = author_id
    and exists (
      select 1 from public.event_memberships em
      where em.event_id = event_experiences.event_id
        and em.user_id = auth.uid()
    )
  );

drop policy if exists "Authors can update own experiences" on public.event_experiences;
create policy "Authors can update own experiences"
  on public.event_experiences
  for update
  to authenticated
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Authors can delete own experiences" on public.event_experiences;
create policy "Authors can delete own experiences"
  on public.event_experiences
  for delete
  to authenticated
  using (auth.uid() = author_id);

-- 3. Experience Media Metadata (never raw binary)
create table if not exists public.experience_media (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references public.event_experiences(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  media_type text not null check (media_type in ('image', 'video')),
  mime_type text not null,
  file_name text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0),
  created_at timestamptz not null default now()
);

alter table public.experience_media enable row level security;

drop policy if exists "Users can view media for visible experiences" on public.experience_media;
create policy "Users can view media for visible experiences"
  on public.experience_media
  for select
  to authenticated
  using (
    exists (
      select 1 from public.event_experiences ee
      where ee.id = experience_media.experience_id
    )
  );

drop policy if exists "Owners can insert own media metadata" on public.experience_media;
create policy "Owners can insert own media metadata"
  on public.experience_media
  for insert
  to authenticated
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can delete own media metadata" on public.experience_media;
create policy "Owners can delete own media metadata"
  on public.experience_media
  for delete
  to authenticated
  using (auth.uid() = owner_id);

-- 4. Achievements (never auto-verified on upload)
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  category text not null check (
    category in (
      'Hackathon participation',
      'Competition results',
      'Certificates',
      'Awards',
      'Projects',
      'Recognitions'
    )
  ),
  title text not null,
  description text not null default '',
  achieved_on date not null,
  evidence_storage_path text,
  evidence_url text,
  verification_status text not null default 'self_reported' check (
    verification_status in (
      'self_reported',
      'submitted_for_verification',
      'verified_by_organiser',
      'rejected'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.achievements enable row level security;

drop trigger if exists set_achievements_updated_at on public.achievements;
create trigger set_achievements_updated_at
  before update on public.achievements
  for each row
  execute function public.handle_updated_at();

drop policy if exists "Users can view own achievements" on public.achievements;
create policy "Users can view own achievements"
  on public.achievements
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own achievements without self-verifying" on public.achievements;
create policy "Users can create own achievements without self-verifying"
  on public.achievements
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and verification_status in ('self_reported', 'submitted_for_verification')
  );

drop policy if exists "Users can delete own achievements" on public.achievements;
create policy "Users can delete own achievements"
  on public.achievements
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. Mutual Experience Feedback (one per reviewer/reviewee/event, no self-review)
create table if not exists public.experience_feedback (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  reviewer_id uuid not null references auth.users(id) on delete cascade,
  reviewee_id uuid not null references auth.users(id) on delete cascade,
  cooperation integer not null check (cooperation between 1 and 5),
  communication integer not null check (communication between 1 and 5),
  reliability integer not null check (reliability between 1 and 5),
  respect_for_commitments integer not null check (respect_for_commitments between 1 and 5),
  comment text not null default '',
  is_private_to_reviewee boolean not null default true,
  created_at timestamptz not null default now(),
  check (reviewer_id <> reviewee_id),
  unique (event_id, reviewer_id, reviewee_id)
);

alter table public.experience_feedback enable row level security;

drop policy if exists "Users can view feedback they gave or received" on public.experience_feedback;
create policy "Users can view feedback they gave or received"
  on public.experience_feedback
  for select
  to authenticated
  using (auth.uid() = reviewer_id or auth.uid() = reviewee_id);

-- 6. Content moderation / reporting table for experiences & feedback
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('experience', 'feedback')),
  target_id uuid not null,
  reason text not null,
  details text not null default '',
  created_at timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

alter table public.content_reports enable row level security;

drop policy if exists "Users can view own content reports" on public.content_reports;
create policy "Users can view own content reports"
  on public.content_reports
  for select
  to authenticated
  using (auth.uid() = reporter_id);

drop policy if exists "Users can submit content reports" on public.content_reports;
create policy "Users can submit content reports"
  on public.content_reports
  for insert
  to authenticated
  with check (auth.uid() = reporter_id);

-- 7. RPC: submit_experience_feedback (enforces shared event eligibility, no blocks, no duplicates)
create or replace function public.submit_experience_feedback(
  target_event_id uuid,
  target_reviewee_id uuid,
  score_cooperation integer,
  score_communication integer,
  score_reliability integer,
  score_respect integer,
  feedback_comment text default '',
  private_only boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reviewer_id uuid := auth.uid();
  v_feedback_id uuid;
begin
  if v_reviewer_id is null then
    raise exception 'Authentication required';
  end if;

  if v_reviewer_id = target_reviewee_id then
    raise exception 'You cannot submit feedback for yourself.';
  end if;

  -- Block check
  if exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = v_reviewer_id and ub.blocked_id = target_reviewee_id)
       or (ub.blocker_id = target_reviewee_id and ub.blocked_id = v_reviewer_id)
  ) then
    raise exception 'Unable to submit feedback for this user.';
  end if;

  -- Both users must have participated in the same event
  if not exists (
    select 1 from public.event_memberships em
    where em.event_id = target_event_id and em.user_id = v_reviewer_id
  ) or not exists (
    select 1 from public.event_memberships em
    where em.event_id = target_event_id and em.user_id = target_reviewee_id
  ) then
    raise exception 'Both participants must belong to this event to submit mutual feedback.';
  end if;

  insert into public.experience_feedback (
    event_id,
    reviewer_id,
    reviewee_id,
    cooperation,
    communication,
    reliability,
    respect_for_commitments,
    comment,
    is_private_to_reviewee
  )
  values (
    target_event_id,
    v_reviewer_id,
    target_reviewee_id,
    score_cooperation,
    score_communication,
    score_reliability,
    score_respect,
    trim(coalesce(feedback_comment, '')),
    private_only
  )
  returning id into v_feedback_id;

  insert into public.notifications (user_id, title, body)
  values (
    target_reviewee_id,
    'New experience feedback',
    'A fellow participant shared experience feedback with you.'
  );

  return v_feedback_id;
end;
$$;

grant execute on function public.submit_experience_feedback(uuid, uuid, integer, integer, integer, integer, text, boolean) to authenticated;

-- 8. RPC: get_visible_experiences (joins safe author profile + event title + media)
create or replace function public.get_visible_experiences(target_event_id uuid default null)
returns table (
  id uuid,
  event_id uuid,
  event_title text,
  author_id uuid,
  author_name text,
  author_avatar_url text,
  author_organization text,
  content text,
  project_highlights text,
  what_learned text,
  collaborators_note text,
  visibility text,
  allow_public_policy boolean,
  created_at timestamptz
)
language sql
security invoker
set search_path = public
as $$
  select
    ee.id,
    ee.event_id,
    e.title as event_title,
    ee.author_id,
    coalesce(p.display_name, 'GATHR Member') as author_name,
    p.avatar_url as author_avatar_url,
    p.organization as author_organization,
    ee.content,
    ee.project_highlights,
    ee.what_learned,
    ee.collaborators_note,
    ee.visibility,
    ee.allow_public_policy,
    ee.created_at
  from public.event_experiences ee
  join public.events e on e.id = ee.event_id
  left join public.profiles p on p.id = ee.author_id
  where (target_event_id is null or ee.event_id = target_event_id)
  order by ee.created_at desc;
$$;

grant execute on function public.get_visible_experiences(uuid) to authenticated;

-- 9. RPC: get_eligible_feedback_peers (same-event peers user collaborated with via connection or group)
create or replace function public.get_eligible_feedback_peers(target_event_id uuid)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  organization text,
  already_reviewed boolean
)
language sql
security definer
set search_path = public
as $$
  select distinct
    p.id as user_id,
    p.display_name,
    p.avatar_url,
    p.organization,
    exists (
      select 1 from public.experience_feedback ef
      where ef.event_id = target_event_id
        and ef.reviewer_id = auth.uid()
        and ef.reviewee_id = p.id
    ) as already_reviewed
  from public.event_memberships em
  join public.profiles p on p.id = em.user_id
  where em.event_id = target_event_id
    and em.user_id <> auth.uid()
    and exists (
      select 1 from public.event_memberships self_em
      where self_em.event_id = target_event_id and self_em.user_id = auth.uid()
    )
    and not exists (
      select 1 from public.user_blocks ub
      where (ub.blocker_id = auth.uid() and ub.blocked_id = p.id)
         or (ub.blocker_id = p.id and ub.blocked_id = auth.uid())
    )
    and (
      -- Accepted event connection
      exists (
        select 1 from public.connection_requests cr
        where cr.event_id = target_event_id
          and cr.status = 'accepted'
          and ((cr.sender_id = auth.uid() and cr.receiver_id = p.id)
            or (cr.sender_id = p.id and cr.receiver_id = auth.uid()))
      )
      -- Or shared accepted group in this event
      or exists (
        select 1
        from public.group_members gm1
        join public.group_members gm2 on gm2.group_id = gm1.group_id
        join public.groups g on g.id = gm1.group_id
        where g.event_id = target_event_id
          and gm1.user_id = auth.uid() and gm1.status = 'accepted'
          and gm2.user_id = p.id and gm2.status = 'accepted'
      )
    )
  order by p.display_name asc;
$$;

grant execute on function public.get_eligible_feedback_peers(uuid) to authenticated;
