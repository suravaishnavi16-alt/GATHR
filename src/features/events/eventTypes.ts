export const EVENT_CATEGORIES = [
  'Hackathons',
  'Workshops',
  'Conferences',
  'Competitions',
  'Seminars',
  'College festivals',
  'Networking events',
] as const

export type EventCategory = (typeof EVENT_CATEGORIES)[number]

export const PARTICIPATION_INTENTS = [
  'Learning',
  'Networking',
  'Finding project collaborators',
  'Competition/team participation',
  'Social attendance',
  'Independent attendance',
] as const

export type ParticipationIntent = (typeof PARTICIPATION_INTENTS)[number]

export type DateFilterOption = 'all' | 'today' | 'this_week' | 'this_month'

export interface EventItem {
  id: string
  title: string
  description: string
  category: EventCategory
  organiser: string
  venue: string
  city: string
  starts_at: string
  ends_at: string | null
  image_url: string | null
  external_registration_url: string | null
  available_group_types: string[]
  is_featured: boolean
  created_at: string
}

export interface EventStats {
  event_id: string
  participant_count: number
  discoverable_count: number
}

export interface EventWithStats extends EventItem {
  participant_count: number | null
  discoverable_count: number | null
}

export interface EventMembership {
  id: string
  event_id: string
  user_id: string
  participation_intent: ParticipationIntent | null
  attending_reason: string
  event_interests: string[]
  is_discoverable: boolean
  allow_connection_requests: boolean
  allow_group_requests: boolean
  created_at: string
  updated_at: string
}

export interface EventFilters {
  search?: string
  category?: EventCategory | 'all'
  dateRange?: DateFilterOption
  location?: string
  limit?: number
  offset?: number
}
