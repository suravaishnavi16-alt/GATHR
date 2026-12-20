export const EXPERIENCE_VISIBILITIES = [
  'private',
  'event_participants',
  'accepted_connections',
  'public',
] as const

export type ExperienceVisibility = (typeof EXPERIENCE_VISIBILITIES)[number]

export const ACHIEVEMENT_CATEGORIES = [
  'Hackathon participation',
  'Competition results',
  'Certificates',
  'Awards',
  'Projects',
  'Recognitions',
] as const

export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number]

export const ACHIEVEMENT_VERIFICATION_STATUSES = [
  'self_reported',
  'submitted_for_verification',
  'verified_by_organiser',
  'rejected',
] as const

export type AchievementVerificationStatus = (typeof ACHIEVEMENT_VERIFICATION_STATUSES)[number]

export interface ExperienceMediaItem {
  id: string
  experience_id: string
  owner_id: string
  storage_path: string
  public_url: string
  media_type: 'image' | 'video'
  mime_type: string
  file_name: string
  file_size_bytes: number
  created_at: string
}

export interface EventExperience {
  id: string
  event_id: string
  event_title: string
  author_id: string
  author_name: string
  author_avatar_url: string | null
  author_organization: string | null
  content: string
  project_highlights: string
  what_learned: string
  collaborators_note: string
  visibility: ExperienceVisibility
  allow_public_policy: boolean
  created_at: string
  media: ExperienceMediaItem[]
}

export interface AchievementItem {
  id: string
  user_id: string
  event_id: string | null
  category: AchievementCategory
  title: string
  description: string
  achieved_on: string
  evidence_storage_path: string | null
  evidence_url: string | null
  verification_status: AchievementVerificationStatus
  created_at: string
  events?: { title: string } | null
}

export interface ExperienceFeedbackItem {
  id: string
  event_id: string
  reviewer_id: string
  reviewee_id: string
  cooperation: number
  communication: number
  reliability: number
  respect_for_commitments: number
  comment: string
  is_private_to_reviewee: boolean
  created_at: string
  events?: { title: string } | null
}

export interface EligibleFeedbackPeer {
  user_id: string
  display_name: string
  avatar_url: string | null
  organization: string | null
  already_reviewed: boolean
}
