-- GATHR Module 2: Events, Event Memberships & Dashboard Support Tables
-- Run this migration in your Supabase SQL Editor.

-- 1. Events table
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null check (
    category in (
      'Hackathons',
      'Workshops',
      'Conferences',
      'Competitions',
      'Seminars',
      'College festivals',
      'Networking events'
    )
  ),
  organiser text not null,
  venue text not null,
  city text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  image_url text,
  external_registration_url text,
  available_group_types text[] not null default '{}',
  is_featured boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.events enable row level security;

drop policy if exists "Authenticated users can view events" on public.events;
create policy "Authenticated users can view events"
  on public.events
  for select
  to authenticated
  using (true);

-- 2. Event memberships (consent-first: is_discoverable defaults to false)
create table if not exists public.event_memberships (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  participation_intent text check (
    participation_intent is null or participation_intent in (
      'Learning',
      'Networking',
      'Finding project collaborators',
      'Competition/team participation',
      'Social attendance',
      'Independent attendance'
    )
  ),
  is_discoverable boolean not null default false,
  allow_connection_requests boolean not null default false,
  allow_group_requests boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);

alter table public.event_memberships enable row level security;

drop policy if exists "Users can view own event memberships" on public.event_memberships;
create policy "Users can view own event memberships"
  on public.event_memberships
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can join events for themselves" on public.event_memberships;
create policy "Users can join events for themselves"
  on public.event_memberships
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own event memberships" on public.event_memberships;
create policy "Users can update own event memberships"
  on public.event_memberships
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can leave events" on public.event_memberships;
create policy "Users can leave events"
  on public.event_memberships
  for delete
  to authenticated
  using (auth.uid() = user_id);

drop trigger if exists set_events_updated_at on public.events;
create trigger set_events_updated_at
  before update on public.events
  for each row
  execute function public.handle_updated_at();

drop trigger if exists set_event_memberships_updated_at on public.event_memberships;
create trigger set_event_memberships_updated_at
  before update on public.event_memberships
  for each row
  execute function public.handle_updated_at();

-- 3. Aggregate event stats RPC (exposes only counts, never individual private users)
create or replace function public.get_event_stats(target_event_id uuid default null)
returns table (
  event_id uuid,
  participant_count bigint,
  discoverable_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    e.id as event_id,
    count(em.id) as participant_count,
    count(em.id) filter (where em.is_discoverable = true) as discoverable_count
  from public.events e
  left join public.event_memberships em on em.event_id = e.id
  where target_event_id is null or e.id = target_event_id
  group by e.id;
$$;

grant execute on function public.get_event_stats(uuid) to authenticated;

-- 4. Dashboard support tables (used in Dashboard & upcoming Modules)
create table if not exists public.connection_requests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  note text,
  created_at timestamptz not null default now()
);

alter table public.connection_requests enable row level security;

drop policy if exists "Users can view own connection requests" on public.connection_requests;
create policy "Users can view own connection requests"
  on public.connection_requests
  for select
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  purpose text not null default '',
  group_type text not null default 'Project Team',
  max_members integer not null default 5 check (max_members >= 2 and max_members <= 50),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.groups enable row level security;

drop policy if exists "Authenticated users can view groups" on public.groups;
create policy "Authenticated users can view groups"
  on public.groups
  for select
  to authenticated
  using (true);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

alter table public.group_members enable row level security;

drop policy if exists "Users can view own group memberships" on public.group_members;
create policy "Users can view own group memberships"
  on public.group_members
  for select
  to authenticated
  using (auth.uid() = user_id);

create table if not exists public.group_requests (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.group_requests enable row level security;

drop policy if exists "Users can view own group requests" on public.group_requests;
create policy "Users can view own group requests"
  on public.group_requests
  for select
  to authenticated
  using (auth.uid() = user_id);

create table if not exists public.meetup_plans (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  group_id uuid references public.groups(id) on delete cascade,
  title text not null,
  meeting_point text not null,
  scheduled_at timestamptz not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.meetup_plans enable row level security;

drop policy if exists "Users can view meetup plans they created or belong to" on public.meetup_plans;
create policy "Users can view meetup plans they created or belong to"
  on public.meetup_plans
  for select
  to authenticated
  using (
    auth.uid() = created_by
    or exists (
      select 1 from public.group_members gm
      where gm.group_id = meetup_plans.group_id and gm.user_id = auth.uid()
    )
  );

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 5. Seed initial student events (idempotent)
insert into public.events (
  title,
  description,
  category,
  organiser,
  venue,
  city,
  starts_at,
  ends_at,
  external_registration_url,
  available_group_types,
  is_featured
)
select * from (
  values
    (
      'Deccan HackSprint 2027',
      'A 24-hour student hackathon focused on civic tech, campus tools, and accessible web engineering. Form a team of up to 4 or attend solo for mentorship.',
      'Hackathons',
      'IIIT Innovation Cell',
      'Himalaya Auditorium, IIIT Campus',
      'Hyderabad',
      now() + interval '4 days',
      now() + interval '5 days',
      'https://example.org/deccan-hacksprint',
      array['Hackathon Team', 'Design + Frontend Pod', 'Mentor Critique Circle'],
      true
    ),
    (
      'Systems & Design Tokens Workshop',
      'Hands-on session covering Tailwind v4 architecture, accessible dark UI contrast, and component primitives for student product teams.',
      'Workshops',
      'GATHR Design Guild',
      'Studio B, Central Library',
      'Bengaluru',
      now() + interval '2 days',
      now() + interval '2 days 3 hours',
      null,
      array['Study Pair', 'UI Critique Group'],
      true
    ),
    (
      'Open Source Student Summit',
      'Lightning talks, maintainer office hours, and first-PR sprints for students contributing to open-source tooling.',
      'Conferences',
      'Campus FOSS Collective',
      'Main Convention Hall',
      'Pune',
      now() + interval '9 days',
      now() + interval '9 days 7 hours',
      'https://example.org/oss-summit',
      array['Track Buddies', 'Contributor Pod'],
      false
    ),
    (
      'Campus Product Case Competition',
      'Solve real-world student mobility and community challenges in a 48-hour product strategy sprint.',
      'Competitions',
      'E-Cell & Product Club',
      'Management Block Seminar Hall',
      'Chennai',
      now() + interval '12 days',
      now() + interval '14 days',
      null,
      array['Case Team', 'Pitch Prep Circle'],
      false
    ),
    (
      'Applied AI & Privacy Seminar',
      'Academic seminar examining privacy-preserving architectures, consent-first systems, and ethical evaluation.',
      'Seminars',
      'Department of Computer Science',
      'Lecture Theatre 3',
      'Hyderabad',
      now() + interval '6 days',
      now() + interval '6 days 2 hours',
      null,
      array['Reading Group'],
      false
    ),
    (
      'Aurora Cultural & Tech Fest',
      'Annual inter-college festival featuring indie music, robotics showcases, and evening maker booths.',
      'College festivals',
      'Student Cultural Council',
      'Open Air Amphitheatre',
      'Bengaluru',
      now() + interval '16 days',
      now() + interval '18 days',
      null,
      array['Festival Crew', 'Booth Volunteers'],
      true
    ),
    (
      'Student Founders & Builders Mixer',
      'Low-pressure evening networking for student builders, researchers, and designers looking for project collaborators.',
      'Networking events',
      'Founders Circle',
      'Innovation Terrace',
      'Mumbai',
      now() + interval '3 days',
      now() + interval '3 days 2 hours',
      null,
      array['Co-builder Coffee Group', 'Domain Match Circle'],
      false
    )
) as seed(
  title,
  description,
  category,
  organiser,
  venue,
  city,
  starts_at,
  ends_at,
  external_registration_url,
  available_group_types,
  is_featured
)
where not exists (select 1 from public.events limit 1);
