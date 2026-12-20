-- GATHR Module 9/Integration: Event-Specific Interests, Group Skills Needed & Persistent Realtime Chat
-- Run this migration in your Supabase SQL Editor.

-- 1. Event-specific interests & attending reason on event_memberships (never overwrites profiles)
alter table public.event_memberships
  add column if not exists attending_reason text not null default '',
  add column if not exists event_interests text[] not null default '{}';

-- 2. Skills needed on groups
alter table public.groups
  add column if not exists skills_needed text[] not null default '{}';

-- Update create_event_group to accept group_skills_needed (keeping backward-compatible default)
create or replace function public.create_event_group(
  target_event_id uuid,
  group_name text,
  target_group_type text,
  group_purpose text,
  group_description text,
  group_capacity integer,
  group_visibility text,
  invited_user_ids uuid[] default '{}',
  group_skills_needed text[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_group_id uuid;
  v_invitee uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1 from public.event_memberships em
    where em.event_id = target_event_id and em.user_id = v_user_id
  ) then
    raise exception 'You must join this event before creating a group.';
  end if;

  if exists (
    select 1
    from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where g.event_id = target_event_id
      and gm.user_id = v_user_id
      and gm.status = 'accepted'
  ) then
    raise exception 'You are already an active member of a group for this event.';
  end if;

  if group_capacity < 2 or group_capacity > 5 then
    raise exception 'Group capacity must be between 2 and 5.';
  end if;

  insert into public.groups (
    event_id, name, group_type, purpose, description, max_members, visibility, status, created_by, skills_needed
  )
  values (
    target_event_id,
    trim(group_name),
    target_group_type,
    trim(group_purpose),
    trim(coalesce(group_description, '')),
    group_capacity,
    group_visibility,
    'open',
    v_user_id,
    coalesce(group_skills_needed, '{}')
  )
  returning id into v_group_id;

  insert into public.group_members (group_id, user_id, role, status, origin)
  values (v_group_id, v_user_id, 'owner', 'accepted', 'owner');

  if invited_user_ids is not null then
    foreach v_invitee in array invited_user_ids loop
      if v_invitee <> v_user_id
         and exists (
           select 1 from public.event_memberships em
           where em.event_id = target_event_id and em.user_id = v_invitee
         )
         and exists (
           select 1 from public.connection_requests cr
           where cr.event_id = target_event_id
             and cr.status = 'accepted'
             and ((cr.sender_id = v_user_id and cr.receiver_id = v_invitee)
               or (cr.sender_id = v_invitee and cr.receiver_id = v_user_id))
         )
      then
        insert into public.group_members (group_id, user_id, role, status, origin)
        values (v_group_id, v_invitee, 'member', 'pending', 'invite')
        on conflict (group_id, user_id) do nothing;

        insert into public.notifications (user_id, notification_type, title, body, related_event_id, related_group_id)
        values (
          v_invitee,
          'group_request',
          'Group invitation',
          'You were invited to join "' || trim(group_name) || '".',
          target_event_id,
          v_group_id
        );
      end if;
    end loop;
  end if;

  return v_group_id;
end;
$$;

grant execute on function public.create_event_group(uuid, text, text, text, text, integer, text, uuid[], text[]) to authenticated;

-- Update get_event_groups_overview to include skills_needed
drop function if exists public.get_event_groups_overview(uuid);
create or replace function public.get_event_groups_overview(target_event_id uuid default null)
returns table (
  group_id uuid,
  event_id uuid,
  event_title text,
  name text,
  group_type text,
  purpose text,
  description text,
  skills_needed text[],
  max_members integer,
  visibility text,
  status text,
  created_by uuid,
  created_at timestamptz,
  accepted_count bigint,
  meetup_confirmed_count bigint,
  arrived_count bigint,
  vacancy_count integer,
  my_status text,
  my_role text,
  my_origin text
)
language sql
security definer
set search_path = public
as $$
  select
    g.id as group_id,
    g.event_id,
    e.title as event_title,
    g.name,
    g.group_type,
    g.purpose,
    g.description,
    g.skills_needed,
    g.max_members,
    g.visibility,
    g.status,
    g.created_by,
    g.created_at,
    count(gm.id) filter (where gm.status = 'accepted') as accepted_count,
    count(gm.id) filter (where gm.status = 'accepted' and gm.meetup_confirmed = true) as meetup_confirmed_count,
    count(gm.id) filter (where gm.status = 'accepted' and gm.arrival_status = 'arrived') as arrived_count,
    greatest(0, g.max_members - count(gm.id) filter (where gm.status = 'accepted')::integer) as vacancy_count,
    self_gm.status as my_status,
    self_gm.role as my_role,
    self_gm.origin as my_origin
  from public.groups g
  join public.events e on e.id = g.event_id
  left join public.group_members gm on gm.group_id = g.id
  left join public.group_members self_gm on self_gm.group_id = g.id and self_gm.user_id = auth.uid()
  where (target_event_id is null or g.event_id = target_event_id)
    and exists (
      select 1 from public.event_memberships em
      where em.event_id = g.event_id and em.user_id = auth.uid()
    )
    and (
      g.visibility = 'public'
      or g.created_by = auth.uid()
      or self_gm.id is not null
    )
  group by g.id, e.title, self_gm.status, self_gm.role, self_gm.origin
  order by g.created_at desc;
$$;

grant execute on function public.get_event_groups_overview(uuid) to authenticated;

-- 3. Allow 'new_message' notification type
alter table public.notifications
  drop constraint if exists notifications_notification_type_check;

alter table public.notifications
  add constraint notifications_notification_type_check check (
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
      'new_message',
      'system'
    )
  );

-- 4. Persistent Direct Chat Tables (unlocked only after accepted connection)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  unique (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (length(trim(content)) > 0 and length(content) <= 2000),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_created
  on public.messages (conversation_id, created_at asc);

create index if not exists idx_conversation_members_user
  on public.conversation_members (user_id, conversation_id);

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Members can view own conversations" on public.conversations;
create policy "Members can view own conversations"
  on public.conversations
  for select
  to authenticated
  using (
    exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = conversations.id
        and cm.user_id = auth.uid()
    )
  );

drop policy if exists "Members can view conversation memberships" on public.conversation_members;
create policy "Members can view conversation memberships"
  on public.conversation_members
  for select
  to authenticated
  using (
    exists (
      select 1 from public.conversation_members self_cm
      where self_cm.conversation_id = conversation_members.conversation_id
        and self_cm.user_id = auth.uid()
    )
  );

drop policy if exists "Members can update own read cursor" on public.conversation_members;
create policy "Members can update own read cursor"
  on public.conversation_members
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Members can read conversation messages" on public.messages;
create policy "Members can read conversation messages"
  on public.messages
  for select
  to authenticated
  using (
    exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = messages.conversation_id
        and cm.user_id = auth.uid()
    )
  );

-- 5. Transactional RPC: get_or_create_direct_conversation (requires accepted connection & no block)
create or replace function public.get_or_create_direct_conversation(
  target_event_id uuid,
  target_peer_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_conv_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if v_user_id = target_peer_id then
    raise exception 'Cannot start a conversation with yourself.';
  end if;

  -- Check blocks
  if exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = v_user_id and ub.blocked_id = target_peer_id)
       or (ub.blocker_id = target_peer_id and ub.blocked_id = v_user_id)
  ) then
    raise exception 'Cannot message a blocked user.';
  end if;

  -- Verify accepted connection in this event
  if not exists (
    select 1 from public.connection_requests cr
    where cr.event_id = target_event_id
      and cr.status = 'accepted'
      and ((cr.sender_id = v_user_id and cr.receiver_id = target_peer_id)
        or (cr.sender_id = target_peer_id and cr.receiver_id = v_user_id))
  ) then
    raise exception 'Direct chat is only available after an accepted event connection.';
  end if;

  -- Reuse existing conversation if present
  select c.id into v_conv_id
  from public.conversations c
  join public.conversation_members cm1 on cm1.conversation_id = c.id and cm1.user_id = v_user_id
  join public.conversation_members cm2 on cm2.conversation_id = c.id and cm2.user_id = target_peer_id
  where c.event_id = target_event_id
  limit 1;

  if v_conv_id is not null then
    return v_conv_id;
  end if;

  insert into public.conversations (event_id)
  values (target_event_id)
  returning id into v_conv_id;

  insert into public.conversation_members (conversation_id, user_id)
  values (v_conv_id, v_user_id), (v_conv_id, target_peer_id);

  return v_conv_id;
end;
$$;

grant execute on function public.get_or_create_direct_conversation(uuid, uuid) to authenticated;

-- 6. Transactional RPC: send_direct_message (enforces membership, accepted connection, no blocks, notifies recipient)
create or replace function public.send_direct_message(
  target_conversation_id uuid,
  message_content text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_id uuid := auth.uid();
  v_peer_id uuid;
  v_event_id uuid;
  v_msg_id uuid;
  v_sender_name text;
begin
  if v_sender_id is null then
    raise exception 'Authentication required';
  end if;

  if trim(coalesce(message_content, '')) = '' then
    raise exception 'Message cannot be empty.';
  end if;

  -- Verify sender membership and fetch event + peer
  select c.event_id, peer_cm.user_id
  into v_event_id, v_peer_id
  from public.conversations c
  join public.conversation_members self_cm
    on self_cm.conversation_id = c.id and self_cm.user_id = v_sender_id
  join public.conversation_members peer_cm
    on peer_cm.conversation_id = c.id and peer_cm.user_id <> v_sender_id
  where c.id = target_conversation_id
  limit 1;

  if v_peer_id is null then
    raise exception 'You are not authorised to send messages in this conversation.';
  end if;

  -- Block check
  if exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = v_sender_id and ub.blocked_id = v_peer_id)
       or (ub.blocker_id = v_peer_id and ub.blocked_id = v_sender_id)
  ) then
    raise exception 'Cannot message a blocked user.';
  end if;

  -- Connection must still be accepted
  if not exists (
    select 1 from public.connection_requests cr
    where cr.event_id = v_event_id
      and cr.status = 'accepted'
      and ((cr.sender_id = v_sender_id and cr.receiver_id = v_peer_id)
        or (cr.sender_id = v_peer_id and cr.receiver_id = v_sender_id))
  ) then
    raise exception 'Connection is no longer active.';
  end if;

  insert into public.messages (conversation_id, sender_id, content)
  values (target_conversation_id, v_sender_id, trim(message_content))
  returning id into v_msg_id;

  update public.conversations
  set updated_at = now()
  where id = target_conversation_id;

  update public.conversation_members
  set last_read_at = now()
  where conversation_id = target_conversation_id and user_id = v_sender_id;

  select display_name into v_sender_name
  from public.profiles
  where id = v_sender_id;

  insert into public.notifications (user_id, notification_type, title, body, related_event_id)
  values (
    v_peer_id,
    'new_message',
    'New message from ' || coalesce(v_sender_name, 'a connection'),
    left(trim(message_content), 120),
    v_event_id
  );

  return v_msg_id;
end;
$$;

grant execute on function public.send_direct_message(uuid, text) to authenticated;

-- 7. RPC: get_user_conversations (with peer info, last message, and unread count)
create or replace function public.get_user_conversations()
returns table (
  conversation_id uuid,
  event_id uuid,
  event_title text,
  peer_id uuid,
  peer_display_name text,
  peer_avatar_url text,
  peer_organization text,
  last_message_content text,
  last_message_at timestamptz,
  unread_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    c.id as conversation_id,
    c.event_id,
    e.title as event_title,
    peer.id as peer_id,
    coalesce(peer.display_name, 'GATHR Member') as peer_display_name,
    peer.avatar_url as peer_avatar_url,
    peer.organization as peer_organization,
    last_msg.content as last_message_content,
    coalesce(last_msg.created_at, c.updated_at) as last_message_at,
    (
      select count(*)
      from public.messages m
      where m.conversation_id = c.id
        and m.sender_id <> auth.uid()
        and m.created_at > self_cm.last_read_at
    ) as unread_count
  from public.conversations c
  join public.events e on e.id = c.event_id
  join public.conversation_members self_cm
    on self_cm.conversation_id = c.id and self_cm.user_id = auth.uid()
  join public.conversation_members peer_cm
    on peer_cm.conversation_id = c.id and peer_cm.user_id <> auth.uid()
  join public.profiles peer on peer.id = peer_cm.user_id
  left join lateral (
    select m.content, m.created_at
    from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) last_msg on true
  where not exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = auth.uid() and ub.blocked_id = peer.id)
       or (ub.blocker_id = peer.id and ub.blocked_id = auth.uid())
  )
  order by coalesce(last_msg.created_at, c.updated_at) desc;
$$;

grant execute on function public.get_user_conversations() to authenticated;

-- 8. Enable Supabase Realtime on messages and conversations
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
  ) then
    alter publication supabase_realtime add table public.conversations;
  end if;
end $$;
