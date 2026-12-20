import type { ParticipationIntent } from '../events/eventTypes'

export type DiscoveryMode = 'connection' | 'team'

export interface DiscoverableAttendee {
  user_id: string
  display_name: string
  avatar_url: string | null
  organization: string | null
  bio: string
  skills: string[]
  interests: string[]
  languages: string[]
  participation_intent: ParticipationIntent | null
  allow_connection_requests: boolean
  allow_group_requests: boolean
}

export interface ScoringBreakdown {
  purposeCompatibility: number
  interestCompatibility: number
  skillCompatibility: number
  languageCompatibility: number
  totalScore: number
}

export interface RecommendedAttendee {
  attendee: DiscoverableAttendee
  mode: DiscoveryMode
  score: number
  breakdown: ScoringBreakdown
  explanations: string[]
  sharedInterests: string[]
  highlightedSkills: string[]
  sharedPurpose: string | null
}
