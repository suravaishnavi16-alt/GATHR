export const MEETUP_STATUSES = [
  'draft',
  'proposed',
  'confirmed',
  'changed',
  'cancelled',
] as const

export type MeetupStatus = (typeof MEETUP_STATUSES)[number]

export const ARRIVAL_STATUSES = [
  'not_updated',
  'confirmed',
  'on_the_way',
  'arrived',
  'unable_to_attend',
] as const

export type MemberArrivalStatus = (typeof ARRIVAL_STATUSES)[number]

export interface MeetupPlan {
  id: string
  event_id: string
  group_id: string
  title: string
  meeting_point: string
  scheduled_at: string
  event_starts_at: string | null
  instructions: string
  external_map_url: string | null
  status: MeetupStatus
  created_by: string
  created_at: string
  updated_at: string
}
