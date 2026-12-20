import { supabase } from '../../lib/supabase'
import type { EventItem } from '../events/eventTypes'

export interface DashboardConnectionRequest {
  id: string
  event_id: string
  sender_id: string
  receiver_id: string
  status: string
  created_at: string
}

export interface DashboardGroupRequest {
  id: string
  group_id: string
  status: string
  created_at: string
  groups: { name: string; group_type: string } | null
}

export interface DashboardGroupMembership {
  id: string
  group_id: string
  role: string
  groups: { id: string; name: string; group_type: string; event_id: string } | null
}

export interface DashboardMeetupPlan {
  id: string
  event_id: string
  title: string
  meeting_point: string
  scheduled_at: string
}

export interface DashboardNotification {
  id: string
  title: string
  body: string
  is_read: boolean
  created_at: string
}

export interface DashboardData {
  upcomingEvents: EventItem[]
  joinedEvents: Array<{ membershipId: string; isDiscoverable: boolean; event: EventItem }>
  pendingConnectionRequests: DashboardConnectionRequest[]
  pendingGroupRequests: DashboardGroupRequest[]
  activeGroups: DashboardGroupMembership[]
  upcomingMeetupPlans: DashboardMeetupPlan[]
  recentNotifications: DashboardNotification[]
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

export async function getDashboardData(userId: string): Promise<DashboardData> {
  const client = requireSupabase()
  const nowIso = new Date().toISOString()

  const [
    upcomingEventsRes,
    joinedEventsRes,
    connectionReqRes,
    groupReqRes,
    activeGroupsRes,
    meetupPlansRes,
    notificationsRes,
  ] = await Promise.all([
    client
      .from('events')
      .select('*')
      .gte('starts_at', nowIso)
      .order('starts_at', { ascending: true })
      .limit(4),
    client
      .from('event_memberships')
      .select('id, is_discoverable, events(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(6),
    client
      .from('connection_requests')
      .select('id, event_id, sender_id, receiver_id, status, created_at')
      .eq('receiver_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5),
    client
      .from('group_requests')
      .select('id, group_id, status, created_at, groups(name, group_type)')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5),
    client
      .from('group_members')
      .select('id, group_id, role, groups(id, name, group_type, event_id)')
      .eq('user_id', userId)
      .order('joined_at', { ascending: false })
      .limit(6),
    client
      .from('meetup_plans')
      .select('id, event_id, title, meeting_point, scheduled_at')
      .gte('scheduled_at', nowIso)
      .order('scheduled_at', { ascending: true })
      .limit(5),
    client
      .from('notifications')
      .select('id, title, body, is_read, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  if (upcomingEventsRes.error) {
    throw new Error(upcomingEventsRes.error.message || 'Unable to load dashboard events.')
  }

  const rawJoined = (joinedEventsRes.data ?? []) as unknown as Array<{
    id: string
    is_discoverable: boolean
    events: EventItem | null
  }>

  const joinedEvents = rawJoined
    .filter((row): row is { id: string; is_discoverable: boolean; events: EventItem } =>
      Boolean(row.events),
    )
    .map((row) => ({
      membershipId: row.id,
      isDiscoverable: row.is_discoverable,
      event: row.events,
    }))

  return {
    upcomingEvents: (upcomingEventsRes.data ?? []) as EventItem[],
    joinedEvents,
    pendingConnectionRequests: (connectionReqRes.data ?? []) as DashboardConnectionRequest[],
    pendingGroupRequests: (groupReqRes.data ?? []) as unknown as DashboardGroupRequest[],
    activeGroups: (activeGroupsRes.data ?? []) as unknown as DashboardGroupMembership[],
    upcomingMeetupPlans: (meetupPlansRes.data ?? []) as DashboardMeetupPlan[],
    recentNotifications: (notificationsRes.data ?? []) as DashboardNotification[],
  }
}
