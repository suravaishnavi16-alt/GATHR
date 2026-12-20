-- GATHR Module 5: Purpose-Based Group Formation & Transactional Readiness
-- Run this migration in your Supabase SQL Editor.

-- 1. Upgrade groups table
alter table public.groups
  add column if not exists description text not null default '',
  add column if not exists visibility text not null default 'public' check (visibility in ('public', 'invite_only')),
  add column if not exists status text not null default 'open' check (status in ('open', 'closed')),
  add column if not exists updated_at timestamptz not null default now();

-- Enforce supported group types & initial max capacity of 5
alter table public.groups
  drop constraint if exists groups_group_type_check;

alter table public.groups
  add constraint groups_group_type_check check (
    group_type in (
      'Learning Circle',
      'Networking Circle',
      'Project Circle',
      'Competition Team',
      'Social Circle'
    )
  );

alter table public.groups
  drop constraint if exists groups_max_members_check;

alter table public.groups
  add constraint groups_max_members_check check (max_members >= 2 and max_members <= 5);

drop trigger if exists set_groups_updated_at on public.groups;
create trigger set_groups_updated_at
  before update on public.groups
  for each row
  execute function public.handle_updated_at();

-- 2. Upgrade group_members table to track full member lifecycle & readiness
alter table public.group_members
  add column if not exists status text not null default 'accepted' check (
    status in ('pending', 'accepted', 'rejected', 'left', 'removed', 'cancelled')
  ),
  add column if not exists origin text not null default 'request' check (origin in ('owner', 'request', 'invite')),
  add column if not exists meetup_confirmed boolean not null default false,
  add column if not exists arrival_status text not null default 'not_started' check (
    arrival_status in ('not_started', 'on_the_way', 'arrived')
  ),
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists set_group_members_updated_at on public.group_members;
create trigger set_group_members_updated_at
  before update on public.group_members
  for each row
  execute function public.handle_updated_at();

-- Allow group members to view co-members in groups they belong to or own
drop policy if exists "Users can view own group memberships" on public.group_members;
create policy "Users can view group memberships for accessible groups"
  on public.group_members
  for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.groups g
      where g.id = group_members.group_id and g.created_by = auth.uid()
    )
    or exists (
      select 1 from public.group_members self_gm
      where self_gm.group_id = group_members.group_id
        and self_gm.user_id = auth.uid()
        and self_gm.status = 'accepted'
    )
  );

-- 3. Transactional RPC: create_event_group
create or replace function public.create_event_group(
  target_event_id uuid,
  group_name text,
  target_group_type text,
  group_purpose text,
  group_description text,
  group_capacity integer,
  group_visibility text,
  invited_user_ids uuid[] default '{}'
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

  -- Must have joined the event
  if not exists (
    select 1 from public.event_memberships em
    where em.event_id = target_event_id and em.user_id = v_user_id
  ) then
    raise exception 'You must join this event before creating a group.';
  end if;

  -- Cannot belong to multiple active groups for the same event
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
    event_id, name, group_type, purpose, description, max_members, visibility, status, created_by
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
    v_user_id
  )
  returning id into v_group_id;

  -- Creator becomes accepted owner
  insert into public.group_members (group_id, user_id, role, status, origin)
  values (v_group_id, v_user_id, 'owner', 'accepted', 'owner');

  -- Invite optional existing event connections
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

        insert into public.notifications (user_id, title, body)
        values (
          v_invitee,
          'Group invitation',
          'You were invited to join "' || trim(group_name) || '".'
        );
      end if;
    end loop;
  end if;

  return v_group_id;
end;
$$;

grant execute on function public.create_event_group(uuid, text, text, text, text, integer, text, uuid[]) to authenticated;

-- 4. Transactional RPC: request_to_join_group
create or replace function public.request_to_join_group(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_group public.groups%rowtype;
  v_accepted_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_group
  from public.groups
  where id = target_group_id
  for update;

  if not found then
    raise exception 'Group not found.';
  end if;

  if v_group.status <> 'open' then
    raise exception 'This group is closed.';
  end if;

  if v_group.visibility <> 'public' then
    raise exception 'This group is invite-only.';
  end if;

  -- Must belong to the same event
  if not exists (
    select 1 from public.event_memberships em
    where em.event_id = v_group.event_id and em.user_id = v_user_id
  ) then
    raise exception 'You must join this event before requesting to join a group.';
  end if;

  -- Cannot already be in another active group for the same event
  if exists (
    select 1
    from public.group_members gm
    join public.groups g on g.id = gm.group_id
    where g.event_id = v_group.event_id
      and gm.user_id = v_user_id
      and gm.status = 'accepted'
  ) then
    raise exception 'You are already an active member of a group for this event.';
  end if;

  -- Check capacity (only accepted members count)
  select count(*) into v_accepted_count
  from public.group_members
  where group_id = target_group_id and status = 'accepted';

  if v_accepted_count >= v_group.max_members then
    raise exception 'This group is already at full capacity.';
  end if;

  -- Upsert membership request (handles re-requesting after left/cancelled/rejected)
  insert into public.group_members (group_id, user_id, role, status, origin)
  values (target_group_id, v_user_id, 'member', 'pending', 'request')
  on conflict (group_id, user_id) do update
    set status = case
          when public.group_members.status in ('pending', 'accepted') then public.group_members.status
          else 'pending'
        end,
        origin = 'request';

  insert into public.notifications (user_id, title, body)
  values (
    v_group.created_by,
    'New group join request',
    'Someone requested to join "' || v_group.name || '".'
  );
end;
$$;

grant execute on function public.request_to_join_group(uuid) to authenticated;

-- 5. Transactional RPC: review_group_member_request (owner accepts or rejects)
create or replace function public.review_group_member_request(
  target_group_id uuid,
  target_user_id uuid,
  decision text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid := auth.uid();
  v_group public.groups%rowtype;
  v_accepted_count integer;
begin
  if v_owner_id is null then
    raise exception 'Authentication required';
  end if;

  if decision not in ('accepted', 'rejected') then
    raise exception 'Invalid decision.';
  end if;

  select * into v_group
  from public.groups
  where id = target_group_id
  for update;

  if not found then
    raise exception 'Group not found.';
  end if;

  if v_group.created_by <> v_owner_id then
    raise exception 'Only the group owner can review requests.';
  end if;

  if decision = 'accepted' then
    if v_group.status <> 'open' then
      raise exception 'Cannot accept members into a closed group.';
    end if;

    -- Lock & re-check capacity
    select count(*) into v_accepted_count
    from public.group_members
    where group_id = target_group_id and status = 'accepted';

    if v_accepted_count >= v_group.max_members then
      raise exception 'Group has reached maximum capacity.';
    end if;

    -- Ensure target user is not in another active group for this event
    if exists (
      select 1
      from public.group_members gm
      join public.groups g on g.id = gm.group_id
      where g.event_id = v_group.event_id
        and gm.user_id = target_user_id
        and gm.status = 'accepted'
        and gm.group_id <> target_group_id
    ) then
      raise exception 'This attendee has already joined another active group for this event.';
    end if;
  end if;

  update public.group_members
  set status = decision
  where group_id = target_group_id
    and user_id = target_user_id
    and status = 'pending';

  if not found then
    raise exception 'Pending request not found.';
  end if;

  if decision = 'accepted' then
    insert into public.notifications (user_id, title, body)
    values (
      target_user_id,
      'Group request accepted',
      'You are now a member of "' || v_group.name || '".'
    );
  end if;
end;
$$;

grant execute on function public.review_group_member_request(uuid, uuid, text) to authenticated;

-- 6. Transactional RPC: respond_to_group_invite (invitee accepts or rejects an owner invite)
create or replace function public.respond_to_group_invite(
  target_group_id uuid,
  decision text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_group public.groups%rowtype;
  v_accepted_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if decision not in ('accepted', 'rejected') then
    raise exception 'Invalid decision.';
  end if;

  select * into v_group
  from public.groups
  where id = target_group_id
  for update;

  if not found then
    raise exception 'Group not found.';
  end if;

  if decision = 'accepted' then
    if v_group.status <> 'open' then
      raise exception 'This group is closed.';
    end if;

    select count(*) into v_accepted_count
    from public.group_members
    where group_id = target_group_id and status = 'accepted';

    if v_accepted_count >= v_group.max_members then
      raise exception 'This group has reached maximum capacity.';
    end if;

    if exists (
      select 1
      from public.group_members gm
      join public.groups g on g.id = gm.group_id
      where g.event_id = v_group.event_id
        and gm.user_id = v_user_id
        and gm.status = 'accepted'
        and gm.group_id <> target_group_id
    ) then
      raise exception 'You are already an active member of another group for this event.';
    end if;
  end if;

  update public.group_members
  set status = decision
  where group_id = target_group_id
    and user_id = v_user_id
    and status = 'pending'
    and origin = 'invite';

  if not found then
    raise exception 'Pending invitation not found.';
  end if;
end;
$$;

grant execute on function public.respond_to_group_invite(uuid, text) to authenticated;

-- 7. Cancel pending request / Leave group / Remove member / Invite member / Update group
create or replace function public.cancel_group_request(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.group_members
  set status = 'cancelled'
  where group_id = target_group_id
    and user_id = auth.uid()
    and status = 'pending'
    and origin = 'request';

  if not found then
    raise exception 'Pending request not found.';
  end if;
end;
$$;

grant execute on function public.cancel_group_request(uuid) to authenticated;

create or replace function public.leave_group(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
begin
  select role into v_role
  from public.group_members
  where group_id = target_group_id and user_id = v_user_id and status = 'accepted';

  if not found then
    raise exception 'Active membership not found.';
  end if;

  if v_role = 'owner' then
    raise exception 'Group owners cannot leave their own group. Close the group instead.';
  end if;

  update public.group_members
  set status = 'left', meetup_confirmed = false, arrival_status = 'not_started'
  where group_id = target_group_id and user_id = v_user_id;
end;
$$;

grant execute on function public.leave_group(uuid) to authenticated;

create or replace function public.remove_group_member(
  target_group_id uuid,
  target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.groups
    where id = target_group_id and created_by = auth.uid()
  ) then
    raise exception 'Only the group owner can remove members.';
  end if;

  if target_user_id = auth.uid() then
    raise exception 'Owners cannot remove themselves.';
  end if;

  update public.group_members
  set status = 'removed', meetup_confirmed = false, arrival_status = 'not_started'
  where group_id = target_group_id
    and user_id = target_user_id
    and status = 'accepted';

  if not found then
    raise exception 'Active member not found.';
  end if;
end;
$$;

grant execute on function public.remove_group_member(uuid, uuid) to authenticated;

create or replace function public.invite_to_group(
  target_group_id uuid,
  target_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid := auth.uid();
  v_group public.groups%rowtype;
begin
  select * into v_group
  from public.groups
  where id = target_group_id
  for update;

  if not found or v_group.created_by <> v_owner_id then
    raise exception 'Only the group owner can invite members.';
  end if;

  if v_group.status <> 'open' then
    raise exception 'Cannot invite members to a closed group.';
  end if;

  if not exists (
    select 1 from public.event_memberships em
    where em.event_id = v_group.event_id and em.user_id = target_user_id
  ) then
    raise exception 'This user has not joined the event.';
  end if;

  insert into public.group_members (group_id, user_id, role, status, origin)
  values (target_group_id, target_user_id, 'member', 'pending', 'invite')
  on conflict (group_id, user_id) do update
    set status = case
          when public.group_members.status in ('pending', 'accepted') then public.group_members.status
          else 'pending'
        end,
        origin = 'invite';

  insert into public.notifications (user_id, title, body)
  values (
    target_user_id,
    'Group invitation',
    'You were invited to join "' || v_group.name || '".'
  );
end;
$$;

grant execute on function public.invite_to_group(uuid, uuid) to authenticated;

create or replace function public.update_group_settings(
  target_group_id uuid,
  next_name text,
  next_purpose text,
  next_description text,
  next_visibility text,
  next_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.groups
  set
    name = trim(next_name),
    purpose = trim(next_purpose),
    description = trim(coalesce(next_description, '')),
    visibility = next_visibility,
    status = next_status
  where id = target_group_id and created_by = auth.uid();

  if not found then
    raise exception 'Group not found or you are not the owner.';
  end if;
end;
$$;

grant execute on function public.update_group_settings(uuid, text, text, text, text, text) to authenticated;

-- 8. Safe query RPCs for Groups Discovery & Detail + Readiness
create or replace function public.get_event_groups_overview(target_event_id uuid default null)
returns table (
  group_id uuid,
  event_id uuid,
  event_title text,
  name text,
  group_type text,
  purpose text,
  description text,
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
    -- User must belong to the event to browse its groups
    and exists (
      select 1 from public.event_memberships em
      where em.event_id = g.event_id and em.user_id = auth.uid()
    )
    -- Show public groups, or invite-only groups where user is owner/member/invited
    and (
      g.visibility = 'public'
      or g.created_by = auth.uid()
      or self_gm.id is not null
    )
  group by g.id, e.title, self_gm.status, self_gm.role, self_gm.origin
  order by g.created_at desc;
$$;

grant execute on function public.get_event_groups_overview(uuid) to authenticated;

create or replace function public.get_group_members_summary(target_group_id uuid)
returns table (
  member_id uuid,
  user_id uuid,
  display_name text,
  avatar_url text,
  organization text,
  role text,
  status text,
  origin text,
  meetup_confirmed boolean,
  arrival_status text,
  joined_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    gm.id as member_id,
    gm.user_id,
    p.display_name,
    p.avatar_url,
    p.organization,
    gm.role,
    gm.status,
    gm.origin,
    gm.meetup_confirmed,
    gm.arrival_status,
    gm.joined_at
  from public.group_members gm
  join public.profiles p on p.id = gm.user_id
  join public.groups g on g.id = gm.group_id
  where gm.group_id = target_group_id
    -- Only event members can view accepted member summaries; owners see pending too
    and exists (
      select 1 from public.event_memberships em
      where em.event_id = g.event_id and em.user_id = auth.uid()
    )
    and (
      gm.status = 'accepted'
      or g.created_by = auth.uid()
      or gm.user_id = auth.uid()
    )
  order by
    case when gm.role = 'owner' then 0 else 1 end,
    gm.joined_at asc;
$$;

grant execute on function public.get_group_members_summary(uuid) to authenticated;
