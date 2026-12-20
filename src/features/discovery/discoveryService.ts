import { supabase } from '../../lib/supabase'
import type { ParticipationIntent } from '../events/eventTypes'
import type { UserProfile } from '../profile/profileSchema'
import type {
  DiscoverableAttendee,
  DiscoveryMode,
  RecommendedAttendee,
} from './discoveryTypes'
import {
  calculateConnectionCompatibility,
  calculateTeamCompatibility,
} from './matchingEngine'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

export interface DiscoverableQueryOptions {
  mode?: DiscoveryMode
  search?: string
  excludeDismissed?: boolean
  limit?: number
  offset?: number
}

export async function getDiscoverableAttendees(
  eventId: string,
  options: DiscoverableQueryOptions = {},
): Promise<DiscoverableAttendee[]> {
  const client = requireSupabase()

  const { data, error } = await client.rpc('get_discoverable_event_attendees', {
    target_event_id: eventId,
    discovery_mode: options.mode ?? 'connection',
    search_query: options.search?.trim() || null,
    exclude_dismissed: options.excludeDismissed ?? true,
    page_limit: options.limit ?? 20,
    page_offset: options.offset ?? 0,
  })

  if (error) {
    throw new Error(error.message || 'Unable to load discoverable attendees.')
  }

  return (data ?? []) as DiscoverableAttendee[]
}

export async function getRecommendedAttendees(
  eventId: string,
  currentUser: Pick<UserProfile, 'skills' | 'interests' | 'languages' | 'organization'>,
  currentIntent: ParticipationIntent | null,
  options: DiscoverableQueryOptions = {},
): Promise<RecommendedAttendee[]> {
  const mode: DiscoveryMode = options.mode ?? 'connection'
  const candidates = await getDiscoverableAttendees(eventId, {
    ...options,
    mode,
    excludeDismissed: options.excludeDismissed ?? true,
  })

  const scored = candidates.map((candidate) =>
    mode === 'team'
      ? calculateTeamCompatibility({ currentUser, currentIntent, candidate })
      : calculateConnectionCompatibility({ currentUser, currentIntent, candidate }),
  )

  return scored.sort((a, b) => b.score - a.score)
}

export async function getDiscoverableEventProfile(
  eventId: string,
  targetUserId: string,
): Promise<DiscoverableAttendee | null> {
  const client = requireSupabase()

  const { data, error } = await client.rpc('get_discoverable_event_profile', {
    target_event_id: eventId,
    target_user_id: targetUserId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to load attendee profile.')
  }

  const rows = (data ?? []) as DiscoverableAttendee[]
  return rows[0] ?? null
}

export async function dismissRecommendation(
  eventId: string,
  userId: string,
  dismissedUserId: string,
  mode: DiscoveryMode,
): Promise<void> {
  const client = requireSupabase()

  const { error } = await client.from('recommendation_dismissals').upsert(
    {
      user_id: userId,
      event_id: eventId,
      dismissed_user_id: dismissedUserId,
      mode,
    },
    { onConflict: 'user_id,event_id,dismissed_user_id,mode', ignoreDuplicates: true },
  )

  if (error) {
    throw new Error(error.message || 'Unable to dismiss recommendation.')
  }
}

export async function sendConnectionRequest(
  eventId: string,
  _senderId: string,
  receiverId: string,
  note?: string,
): Promise<void> {
  const client = requireSupabase()

  const { error } = await client.rpc('send_connection_request', {
    target_event_id: eventId,
    target_receiver_id: receiverId,
    request_note: note?.trim() || null,
  })

  if (error) {
    throw new Error(error.message || 'Unable to send connection request.')
  }
}
