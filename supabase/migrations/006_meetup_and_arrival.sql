-- GATHR Module 6: Meetup Plans, Self-Reported Arrival Coordination & Realtime
-- Run this migration in your Supabase SQL Editor.

-- 1. Upgrade meetup_plans table
alter table public.meetup_plans
  add column if not exists event_starts_at timestamptz,
  add column if not exists instructions text not null default '',
  add column if not exists external_map_url text,
  add column if not exists status text not null default 'proposed'
    check (status in ('draft', 'proposed', 'confirmed', 'changed', 'cancelled')),
  add column if not exists updated_at timestamptz not null default now();

-- Ensure unique meetup plan per group (1 active plan per group)
create unique index if not exists idx_meetup_plans_unique_group
  on public.meetup_plans (group_id)
  where group_id is not null;

drop trigger if exists set_meetup_plans_updated_at on public.meetup_plans;
create trigger set_meetup_plans_updated_at
  before update on public.meetup_plans
  for each row
  execute function public.handle_updated_at();

-- Tighten RLS on meetup_plans: only accepted members or group owner can view
drop policy if exists "Users can view meetup plans they created or belong to" on public.meetup_plans;
create policy "Authorised group members can view meetup plans"
  on public.meetup_plans
  for select
  to authenticated
  using (
    auth.uid() = created_by
    or exists (
      select 1 from public.group_members gm
      where gm.group_id = meetup_plans.group_id
        and gm.user_id = auth.uid()
        and gm.status = 'accepted'
    )
  );

-- 2. Upgrade group_members arrival_status & timestamp
alter table public.group_members
  drop constraint if exists group_members_arrival_status_check;

update public.group_members
set arrival_status = 'not_updated'
where arrival_status = 'not_started';

alter table public.group_members
  alter column arrival_status set default 'not_updated';

alter table public.group_members
  add constraint group_members_arrival_status_check
  check (arrival_status in ('not_updated', 'confirmed', 'on_the_way', 'arrived', 'unable_to_attend'));

alter table public.group_members
  add column if not exists arrival_updated_at timestamptz;

-- Keep leave_group & remove_group_member aligned with 'not_updated'
create or replace function public.leave_group(target_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_role text;
  v_group_name text;
  v_owner_id uuid;
begin
  select gm.role, g.name, g.created_by
  into v_role, v_group_name, v_owner_id
  from public.group_members gm
  join public.groups g on g.id = gm.group_id
  where gm.group_id = target_group_id and gm.user_id = v_user_id and gm.status = 'accepted';

  if not found then
    raise exception 'Active membership not found.';
  end if;

  if v_role = 'owner' then
    raise exception 'Group owners cannot leave their own group. Close the group instead.';
  end if;

  update public.group_members
  set status = 'left',
      meetup_confirmed = false,
      arrival_status = 'not_updated',
      arrival_updated_at = now()
  where group_id = target_group_id and user_id = v_user_id;

  insert into public.notifications (user_id, title, body)
  values (
    v_owner_id,
    'Member left group',
    'A member left "' || v_group_name || '". Readiness has been updated.'
  );
end;
$$;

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
  set status = 'removed',
      meetup_confirmed = false,
      arrival_status = 'not_updated',
      arrival_updated_at = now()
  where group_id = target_group_id
    and user_id = target_user_id
    and status = 'accepted';

  if not found then
    raise exception 'Active member not found.';
  end if;
end;
$$;

-- 3. Update get_group_members_summary to return arrival_updated_at
drop function if exists public.get_group_members_summary(uuid);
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
  arrival_updated_at timestamptz,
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
    gm.arrival_updated_at,
    gm.joined_at
  from public.group_members gm
  join public.profiles p on p.id = gm.user_id
  join public.groups g on g.id = gm.group_id
  where gm.group_id = target_group_id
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

-- 4. RPC: get_group_meetup_plan (authorised accepted members or owner only)
create or replace function public.get_group_meetup_plan(target_group_id uuid)
returns table (
  id uuid,
  event_id uuid,
  group_id uuid,
  title text,
  meeting_point text,
  scheduled_at timestamptz,
  event_starts_at timestamptz,
  instructions text,
  external_map_url text,
  status text,
  created_by uuid,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    mp.id,
    mp.event_id,
    mp.group_id,
    mp.title,
    mp.meeting_point,
    mp.scheduled_at,
    coalesce(mp.event_starts_at, e.starts_at) as event_starts_at,
    mp.instructions,
    mp.external_map_url,
    mp.status,
    mp.created_by,
    mp.created_at,
    mp.updated_at
  from public.meetup_plans mp
  join public.groups g on g.id = mp.group_id
  join public.events e on e.id = mp.event_id
  where mp.group_id = target_group_id
    and (
      g.created_by = auth.uid()
      or exists (
        select 1 from public.group_members gm
        where gm.group_id = target_group_id
          and gm.user_id = auth.uid()
          and gm.status = 'accepted'
      )
    );
$$;

grant execute on function public.get_group_meetup_plan(uuid) to authenticated;

-- 5. Transactional RPC: upsert_meetup_plan (owner only, with selective notifications)
create or replace function public.upsert_meetup_plan(
  target_group_id uuid,
  plan_title text,
  meeting_location text,
  scheduled_at_utc timestamptz,
  event_starts_at_utc timestamptz,
  plan_instructions text,
  map_url text,
  next_status text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid := auth.uid();
  v_group public.groups%rowtype;
  v_existing public.meetup_plans%rowtype;
  v_plan_id uuid;
  v_notif_title text;
  v_notif_body text;
  v_member_id uuid;
begin
  if v_owner_id is null then
    raise exception 'Authentication required';
  end if;

  if next_status not in ('draft', 'proposed', 'confirmed', 'changed', 'cancelled') then
    raise exception 'Invalid meetup status.';
  end if;

  select * into v_group
  from public.groups
  where id = target_group_id
  for update;

  if not found or v_group.created_by <> v_owner_id then
    raise exception 'Only the group owner can create or modify the meetup plan.';
  end if;

  select * into v_existing
  from public.meetup_plans
  where group_id = target_group_id
  for update;

  if not found then
    insert into public.meetup_plans (
      event_id,
      group_id,
      title,
      meeting_point,
      scheduled_at,
      event_starts_at,
      instructions,
      external_map_url,
      status,
      created_by
    )
    values (
      v_group.event_id,
      target_group_id,
      trim(plan_title),
      trim(meeting_location),
      scheduled_at_utc,
      event_starts_at_utc,
      trim(coalesce(plan_instructions, '')),
      nullif(trim(coalesce(map_url, '')), ''),
      next_status,
      v_owner_id
    )
    returning id into v_plan_id;

    if next_status <> 'draft' then
      v_notif_title := 'New meetup plan';
      v_notif_body := 'A meetup plan was created for "' || v_group.name || '" at ' || trim(meeting_location) || '.';
    end if;
  else
    update public.meetup_plans
    set
      title = trim(plan_title),
      meeting_point = trim(meeting_location),
      scheduled_at = scheduled_at_utc,
      event_starts_at = event_starts_at_utc,
      instructions = trim(coalesce(plan_instructions, '')),
      external_map_url = nullif(trim(coalesce(map_url, '')), ''),
      status = next_status
    where id = v_existing.id
    returning id into v_plan_id;

    if next_status = 'cancelled' and v_existing.status <> 'cancelled' then
      v_notif_title := 'Meetup cancelled';
      v_notif_body := 'The meetup plan for "' || v_group.name || '" has been cancelled.';
    elsif (v_existing.scheduled_at <> scheduled_at_utc or v_existing.meeting_point <> trim(meeting_location) or next_status = 'changed')
          and next_status <> 'draft' then
      v_notif_title := 'Meetup plan updated';
      v_notif_body := 'Meetup details changed for "' || v_group.name || '": ' || trim(meeting_location) || '.';
    end if;
  end if;

  if v_notif_title is not null then
    for v_member_id in
      select user_id from public.group_members
      where group_id = target_group_id
        and status = 'accepted'
        and user_id <> v_owner_id
    loop
      insert into public.notifications (user_id, title, body)
      values (v_member_id, v_notif_title, v_notif_body);
    end loop;
  end if;

  return v_plan_id;
end;
$$;

grant execute on function public.upsert_meetup_plan(uuid, text, text, timestamptz, timestamptz, text, text, text) to authenticated;

-- 6. Transactional RPC: update_member_arrival_status (accepted member only)
create or replace function public.update_member_arrival_status(
  target_group_id uuid,
  next_arrival_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_group public.groups%rowtype;
  v_display_name text;
  v_confirmed boolean;
  v_peer_id uuid;
  v_notif_title text;
  v_notif_body text;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if next_arrival_status not in ('not_updated', 'confirmed', 'on_the_way', 'arrived', 'unable_to_attend') then
    raise exception 'Invalid arrival status.';
  end if;

  select * into v_group
  from public.groups
  where id = target_group_id;

  if not found then
    raise exception 'Group not found.';
  end if;

  v_confirmed := next_arrival_status in ('confirmed', 'on_the_way', 'arrived');

  update public.group_members
  set
    arrival_status = next_arrival_status,
    meetup_confirmed = v_confirmed,
    arrival_updated_at = now()
  where group_id = target_group_id
    and user_id = v_user_id
    and status = 'accepted';

  if not found then
    raise exception 'Only accepted group members can update arrival status.';
  end if;

  if next_arrival_status in ('on_the_way', 'arrived', 'unable_to_attend') then
    select display_name into v_display_name
    from public.profiles
    where id = v_user_id;

    v_notif_title := case next_arrival_status
      when 'on_the_way' then 'Member on the way'
      when 'arrived' then 'Member arrived'
      else 'Member unable to attend'
    end;

    v_notif_body := coalesce(v_display_name, 'A member') || ' updated status to ' || replace(next_arrival_status, '_', ' ') || ' for "' || v_group.name || '".';

    for v_peer_id in
      select user_id from public.group_members
      where group_id = target_group_id
        and status = 'accepted'
        and user_id <> v_user_id
    loop
      insert into public.notifications (user_id, title, body)
      values (v_peer_id, v_notif_title, v_notif_body);
    end loop;
  end if;
end;
$$;

grant execute on function public.update_member_arrival_status(uuid, text) to authenticated;

-- 7. Enable Supabase Realtime on meetup_plans and group_members
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'meetup_plans'
  ) then
    alter publication supabase_realtime add table public.meetup_plans;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'group_members'
  ) then
    alter publication supabase_realtime add table public.group_members;
  end if;
end $$;
