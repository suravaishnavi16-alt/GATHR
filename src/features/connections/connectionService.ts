import { supabase } from '../../lib/supabase'
import type { ReportUserFormValues } from './connectionSchemas'
import type { ConnectionOverviewItem } from './connectionTypes'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

export async function getConnectionsOverview(): Promise<ConnectionOverviewItem[]> {
  const client = requireSupabase()

  const { data, error } = await client.rpc('get_user_connections_overview')

  if (error) {
    throw new Error(error.message || 'Unable to load connections.')
  }

  return (data ?? []) as ConnectionOverviewItem[]
}

export async function sendConnectionRequest(
  eventId: string,
  receiverId: string,
  note?: string,
): Promise<string> {
  const client = requireSupabase()

  const { data, error } = await client.rpc('send_connection_request', {
    target_event_id: eventId,
    target_receiver_id: receiverId,
    request_note: note?.trim() || null,
  })

  if (error) {
    throw new Error(error.message || 'Unable to send connection request.')
  }

  return data as string
}

export async function acceptConnectionRequest(requestId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('respond_to_connection_request', {
    target_request_id: requestId,
    next_status: 'accepted',
  })
  if (error) {
    throw new Error(error.message || 'Unable to accept connection request.')
  }
}

export async function rejectConnectionRequest(requestId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('respond_to_connection_request', {
    target_request_id: requestId,
    next_status: 'rejected',
  })
  if (error) {
    throw new Error(error.message || 'Unable to reject connection request.')
  }
}

export async function cancelConnectionRequest(requestId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('respond_to_connection_request', {
    target_request_id: requestId,
    next_status: 'cancelled',
  })
  if (error) {
    throw new Error(error.message || 'Unable to cancel connection request.')
  }
}

export async function removeConnection(requestId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('remove_connection', {
    target_request_id: requestId,
  })
  if (error) {
    throw new Error(error.message || 'Unable to remove connection.')
  }
}

export async function blockUser(targetUserId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('block_user', {
    target_user_id: targetUserId,
  })
  if (error) {
    throw new Error(error.message || 'Unable to block user.')
  }
}

export async function reportUser(
  reporterId: string,
  reportedUserId: string,
  eventId: string | null,
  payload: ReportUserFormValues,
): Promise<void> {
  const client = requireSupabase()

  const { error } = await client.from('user_reports').insert({
    reporter_id: reporterId,
    reported_user_id: reportedUserId,
    event_id: eventId,
    reason: payload.reason,
    details: payload.details,
  })

  if (error) {
    throw new Error(error.message || 'Unable to submit report.')
  }
}
