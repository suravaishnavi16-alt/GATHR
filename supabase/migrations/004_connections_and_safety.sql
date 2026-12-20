-- GATHR Module 4: Event-Scoped Connection Management, Safety & Realtime
-- Run this migration in your Supabase SQL Editor.

-- 1. Align connection_requests status check constraint to support 'rejected'
alter table public.connection_requests
  drop constraint if exists connection_requests_status_check;

alter table public.connection_requests
  add constraint connection_requests_status_check
  check (status in ('pending', 'accepted', 'rejected', 'declined', 'cancelled'));

-- Prevent self-requests at table level
alter table public.connection_requests
  drop constraint if exists connection_requests_no_self;

alter table public.connection_requests
  add constraint connection_requests_no_self
  check (sender_id <> receiver_id);

-- Prevent duplicate active (pending or accepted) requests in the same direction for an event
drop index if exists idx_unique_active_connection_request;
create unique index idx_unique_active_connection_request
  on public.connection_requests (event_id, sender_id, receiver_id)
  where status in ('pending', 'accepted');

-- 2. User reports table (safety & moderation)
create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid references public.events(id) on delete set null,
  reason text not null check (
    reason in (
      'Harassment or unwanted contact',
      'Spam or solicitation',
      'Impersonation or fake profile',
      'Inappropriate behaviour',
      'Other'
    )
  ),
  details text not null default '',
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_user_id)
);

alter table public.user_reports enable row level security;

drop policy if exists "Users can view own submitted reports" on public.user_reports;
create policy "Users can view own submitted reports"
  on public.user_reports
  for select
  to authenticated
  using (auth.uid() = reporter_id);

drop policy if exists "Users can submit reports" on public.user_reports;
create policy "Users can submit reports"
  on public.user_reports
  for insert
  to authenticated
  with check (auth.uid() = reporter_id and reporter_id <> reported_user_id);

-- 3. RLS updates on connection_requests for delete/update
drop policy if exists "Receivers and senders can update own connection requests" on public.connection_requests;
create policy "Receivers and senders can update own connection requests"
  on public.connection_requests
  for update
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id)
  with check (auth.uid() = sender_id or auth.uid() = receiver_id);

drop policy if exists "Participants can delete own connections" on public.connection_requests;
create policy "Participants can delete own connections"
  on public.connection_requests
  for delete
  to authenticated
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

-- 4. Transactional RPC: send_connection_request
create or replace function public.send_connection_request(
  target_event_id uuid,
  target_receiver_id uuid,
  request_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_id uuid := auth.uid();
  v_request_id uuid;
begin
  if v_sender_id is null then
    raise exception 'Authentication required';
  end if;

  if v_sender_id = target_receiver_id then
    raise exception 'You cannot send a connection request to yourself.';
  end if;

  -- Check blocks in either direction
  if exists (
    select 1 from public.user_blocks ub
    where (ub.blocker_id = v_sender_id and ub.blocked_id = target_receiver_id)
       or (ub.blocker_id = target_receiver_id and ub.blocked_id = v_sender_id)
  ) then
    raise exception 'Unable to send connection request to this user.';
  end if;

  -- Verify sender is a member of the event
  if not exists (
    select 1 from public.event_memberships em
    where em.event_id = target_event_id and em.user_id = v_sender_id
  ) then
    raise exception 'You must join this event before sending connection requests.';
  end if;

  -- Verify receiver is eligible, discoverable, and accepts connection requests
  if not exists (
    select 1
    from public.event_memberships em
    join public.profiles p on p.id = em.user_id
    where em.event_id = target_event_id
      and em.user_id = target_receiver_id
      and em.is_discoverable = true
      and em.allow_connection_requests = true
      and p.accepts_connection_requests = true
      and p.profile_visibility <> 'private'
  ) then
    raise exception 'This attendee is not accepting connection requests for this event.';
  end if;

  -- Prevent duplicate pending/accepted requests in either direction for the same event
  if exists (
    select 1 from public.connection_requests cr
    where cr.event_id = target_event_id
      and cr.status in ('pending', 'accepted')
      and (
        (cr.sender_id = v_sender_id and cr.receiver_id = target_receiver_id)
        or (cr.sender_id = target_receiver_id and cr.receiver_id = v_sender_id)
      )
  ) then
    raise exception 'A connection or pending request already exists for this event.';
  end if;

  insert into public.connection_requests (event_id, sender_id, receiver_id, status, note)
  values (target_event_id, v_sender_id, target_receiver_id, 'pending', nullif(trim(request_note), ''))
  returning id into v_request_id;

  insert into public.notifications (user_id, title, body)
  values (
    target_receiver_id,
    'New connection request',
    'Someone from your event sent you a connection request.'
  );

  return v_request_id;
end;
$$;

grant execute on function public.send_connection_request(uuid, uuid, text) to authenticated;

-- 5. Transactional RPC: respond_to_connection_request (accept / reject / cancel)
create or replace function public.respond_to_connection_request(
  target_request_id uuid,
  next_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_req public.connection_requests%rowtype;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if next_status not in ('accepted', 'rejected', 'cancelled') then
    raise exception 'Invalid status transition.';
  end if;

  select * into v_req
  from public.connection_requests
  where id = target_request_id
  for update;

  if not found then
    raise exception 'Connection request not found.';
  end if;

  if v_req.status <> 'pending' then
    raise exception 'Only pending requests can be updated.';
  end if;

  if next_status in ('accepted', 'rejected') and v_req.receiver_id <> v_user_id then
    raise exception 'Only the receiver can accept or reject this request.';
  end if;

  if next_status = 'cancelled' and v_req.sender_id <> v_user_id then
    raise exception 'Only the sender can cancel this request.';
  end if;

  update public.connection_requests
  set status = next_status
  where id = target_request_id;

  if next_status = 'accepted' then
    insert into public.notifications (user_id, title, body)
    values (
      v_req.sender_id,
      'Connection accepted',
      'Your event connection request was accepted.'
    );
  end if;
end;
$$;

grant execute on function public.respond_to_connection_request(uuid, text) to authenticated;

-- 6. Transactional RPC: remove_connection
create or replace function public.remove_connection(target_request_id uuid)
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

  delete from public.connection_requests
  where id = target_request_id
    and status = 'accepted'
    and (sender_id = v_user_id or receiver_id = v_user_id);

  if not found then
    raise exception 'Accepted connection not found.';
  end if;
end;
$$;

grant execute on function public.remove_connection(uuid) to authenticated;

-- 7. Transactional RPC: block_user (blocks + removes/cancels any requests or connections)
create or replace function public.block_user(target_user_id uuid)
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

  if v_user_id = target_user_id then
    raise exception 'You cannot block yourself.';
  end if;

  insert into public.user_blocks (blocker_id, blocked_id)
  values (v_user_id, target_user_id)
  on conflict (blocker_id, blocked_id) do nothing;

  delete from public.connection_requests
  where (sender_id = v_user_id and receiver_id = target_user_id)
     or (sender_id = target_user_id and receiver_id = v_user_id);
end;
$$;

grant execute on function public.block_user(uuid) to authenticated;

-- 8. Safe RPC: get_user_connections_overview (returns safe peer summary + event context, excluding blocked users)
create or replace function public.get_user_connections_overview()
returns table (
  request_id uuid,
  event_id uuid,
  event_title text,
  sender_id uuid,
  receiver_id uuid,
  status text,
  note text,
  created_at timestamptz,
  peer_id uuid,
  peer_display_name text,
  peer_avatar_url text,
  peer_organization text,
  peer_interests text[],
  peer_participation_intent text,
  self_participation_intent text
)
language sql
security definer
set search_path = public
as $$
  select
    cr.id as request_id,
    cr.event_id,
    e.title as event_title,
    cr.sender_id,
    cr.receiver_id,
    cr.status,
    cr.note,
    cr.created_at,
    peer.id as peer_id,
    peer.display_name as peer_display_name,
    peer.avatar_url as peer_avatar_url,
    peer.organization as peer_organization,
    peer.interests as peer_interests,
    peer_em.participation_intent as peer_participation_intent,
    self_em.participation_intent as self_participation_intent
  from public.connection_requests cr
  join public.events e on e.id = cr.event_id
  join public.profiles peer on peer.id = case
    when cr.sender_id = auth.uid() then cr.receiver_id
    else cr.sender_id
  end
  left join public.event_memberships peer_em
    on peer_em.event_id = cr.event_id and peer_em.user_id = peer.id
  left join public.event_memberships self_em
    on self_em.event_id = cr.event_id and self_em.user_id = auth.uid()
  where (cr.sender_id = auth.uid() or cr.receiver_id = auth.uid())
    and not exists (
      select 1 from public.user_blocks ub
      where (ub.blocker_id = auth.uid() and ub.blocked_id = peer.id)
         or (ub.blocker_id = peer.id and ub.blocked_id = auth.uid())
    )
  order by cr.created_at desc;
$$;

grant execute on function public.get_user_connections_overview() to authenticated;

-- 9. Enable Supabase Realtime on connection_requests and notifications
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'connection_requests'
  ) then
    alter publication supabase_realtime add table public.connection_requests;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
