import { supabase } from '../../lib/supabase'
import type { EventIntentFormValues } from './eventSchemas'
import type {
  DateFilterOption,
  EventFilters,
  EventItem,
  EventMembership,
  EventStats,
  EventWithStats,
} from './eventTypes'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

function getDateBounds(dateRange: DateFilterOption): { start: Date; end: Date } | null {
  if (dateRange === 'all') return null
  const now = new Date()
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)

  const end = new Date(start)
  if (dateRange === 'today') {
    end.setHours(23, 59, 59, 999)
  } else if (dateRange === 'this_week') {
    end.setDate(end.getDate() + 7)
  } else if (dateRange === 'this_month') {
    end.setMonth(end.getMonth() + 1)
  }
  return { start, end }
}

async function fetchStatsMap(targetEventId?: string): Promise<Map<string, EventStats>> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_event_stats', {
    target_event_id: targetEventId ?? null,
  })

  if (error || !Array.isArray(data)) {
    return new Map()
  }

  const map = new Map<string, EventStats>()
  for (const row of data as Array<{
    event_id: string
    participant_count: number | string
    discoverable_count: number | string
  }>) {
    map.set(row.event_id, {
      event_id: row.event_id,
      participant_count: Number(row.participant_count ?? 0),
      discoverable_count: Number(row.discoverable_count ?? 0),
    })
  }
  return map
}

export async function getEvents(filters?: EventFilters): Promise<EventWithStats[]> {
  const client = requireSupabase()

  let query = client.from('events').select('*').order('starts_at', { ascending: true })

  if (filters?.category && filters.category !== 'all') {
    query = query.eq('category', filters.category)
  }

  if (filters?.location && filters.location !== 'all') {
    query = query.ilike('city', `%${filters.location}%`)
  }

  const bounds = filters?.dateRange ? getDateBounds(filters.dateRange) : null
  if (bounds) {
    query = query
      .gte('starts_at', bounds.start.toISOString())
      .lte('starts_at', bounds.end.toISOString())
  }

  if (filters?.search && filters.search.trim().length > 0) {
    const term = filters.search.trim()
    query = query.or(
      `title.ilike.%${term}%,organiser.ilike.%${term}%,venue.ilike.%${term}%,description.ilike.%${term}%`,
    )
  }

  const limit = Math.max(1, Math.min(filters?.limit ?? 24, 50))
  const offset = Math.max(0, filters?.offset ?? 0)
  query = query.range(offset, offset + limit - 1)

  const { data, error } = await query

  if (error) {
    throw new Error(error.message || 'Unable to load events.')
  }

  const events = (data ?? []) as EventItem[]
  const statsMap = await fetchStatsMap()

  return events.map((event) => {
    const stats = statsMap.get(event.id)
    return {
      ...event,
      participant_count: stats ? stats.participant_count : null,
      discoverable_count: stats ? stats.discoverable_count : null,
    }
  })
}

export async function getEventById(eventId: string): Promise<EventWithStats | null> {
  const client = requireSupabase()

  const { data, error } = await client
    .from('events')
    .select('*')
    .eq('id', eventId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Unable to load event details.')
  }

  if (!data) return null

  const event = data as EventItem
  const statsMap = await fetchStatsMap(event.id)
  const stats = statsMap.get(event.id)

  return {
    ...event,
    participant_count: stats ? stats.participant_count : null,
    discoverable_count: stats ? stats.discoverable_count : null,
  }
}

export async function getEventMembership(
  eventId: string,
  userId: string,
): Promise<EventMembership | null> {
  const client = requireSupabase()

  const { data, error } = await client
    .from('event_memberships')
    .select('*')
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Unable to check event membership.')
  }

  return data as EventMembership | null
}

/**
 * Joins an event with privacy-first defaults:
 * is_discoverable, allow_connection_requests, and allow_group_requests all start as false.
 */
export async function joinEvent(eventId: string, userId: string): Promise<EventMembership> {
  const client = requireSupabase()

  const { data, error } = await client
    .from('event_memberships')
    .upsert(
      {
        event_id: eventId,
        user_id: userId,
        is_discoverable: false,
        allow_connection_requests: false,
        allow_group_requests: false,
      },
      { onConflict: 'event_id,user_id', ignoreDuplicates: true },
    )
    .select('*')
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Unable to join event.')
  }

  if (data) {
    return data as EventMembership
  }

  const existing = await getEventMembership(eventId, userId)
  if (!existing) {
    throw new Error('Joined event, but could not load membership record.')
  }
  return existing
}

export async function leaveEvent(eventId: string, userId: string): Promise<void> {
  const client = requireSupabase()

  const { error } = await client
    .from('event_memberships')
    .delete()
    .eq('event_id', eventId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(error.message || 'Unable to leave event.')
  }
}

export async function updateEventIntent(
  eventId: string,
  userId: string,
  payload: EventIntentFormValues,
): Promise<EventMembership> {
  const client = requireSupabase()

  const { data, error } = await client
    .from('event_memberships')
    .update({
      participation_intent: payload.participationIntent,
      attending_reason: payload.attendingReason?.trim() ?? '',
      event_interests: payload.eventInterests ?? [],
      is_discoverable: payload.isDiscoverable,
      allow_connection_requests: payload.allowConnectionRequests,
      allow_group_requests: payload.allowGroupRequests,
    })
    .eq('event_id', eventId)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message || 'Unable to update event preferences.')
  }

  return data as EventMembership
}
