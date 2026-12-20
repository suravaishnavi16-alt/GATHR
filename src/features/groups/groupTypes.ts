export const GROUP_TYPES = [
  'Learning Circle',
  'Networking Circle',
  'Project Circle',
  'Competition Team',
  'Social Circle',
] as const

export type GroupType = (typeof GROUP_TYPES)[number]

export type GroupVisibility = 'public' | 'invite_only'
export type GroupStatus = 'open' | 'closed'

export type GroupMemberStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'left'
  | 'removed'
  | 'cancelled'

export type GroupMemberOrigin = 'owner' | 'request' | 'invite'
export type ArrivalStatus =
  | 'not_updated'
  | 'confirmed'
  | 'on_the_way'
  | 'arrived'
  | 'unable_to_attend'

export interface GroupOverviewItem {
  group_id: string
  event_id: string
  event_title: string
  name: string
  group_type: GroupType
  purpose: string
  description: string
  skills_needed: string[]
  max_members: number
  visibility: GroupVisibility
  status: GroupStatus
  created_by: string
  created_at: string
  accepted_count: number
  meetup_confirmed_count: number
  arrived_count: number
  vacancy_count: number
  my_status: GroupMemberStatus | null
  my_role: 'owner' | 'member' | null
  my_origin: GroupMemberOrigin | null
}

export interface GroupMemberSummary {
  member_id: string
  user_id: string
  display_name: string
  avatar_url: string | null
  organization: string | null
  role: 'owner' | 'member'
  status: GroupMemberStatus
  origin: GroupMemberOrigin
  meetup_confirmed: boolean
  arrival_status: ArrivalStatus
  arrival_updated_at: string | null
  joined_at: string
}
