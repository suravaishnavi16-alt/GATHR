import { z } from 'zod'

export const PROFILE_VISIBILITY_OPTIONS = [
  'private',
  'connections_only',
  'event_opt_in',
] as const

export type ProfileVisibility = (typeof PROFILE_VISIBILITY_OPTIONS)[number]

export interface UserProfile {
  id: string
  display_name: string
  avatar_url: string | null
  organization: string | null
  bio: string
  skills: string[]
  interests: string[]
  languages: string[]
  participation_interests: string[]
  profile_visibility: ProfileVisibility
  default_event_discoverable: boolean
  accepts_connection_requests: boolean
  accepts_group_requests: boolean
  default_experience_visibility?: 'private' | 'event_participants' | 'accepted_connections' | 'public'
  achievement_visibility?: ProfileVisibility
  notify_connections?: boolean
  notify_groups?: boolean
  notify_meetups?: boolean
  notify_experiences?: boolean
  onboarding_completed: boolean
  created_at: string
  updated_at: string
}

export const onboardingSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters')
    .max(50, 'Display name must be 50 characters or fewer'),
  avatarUrl: z
    .string()
    .trim()
    .url('Please enter a valid image URL')
    .optional()
    .or(z.literal('')),
  organization: z
    .string()
    .trim()
    .max(100, 'College or organisation must be 100 characters or fewer')
    .optional()
    .or(z.literal('')),
  bio: z
    .string()
    .trim()
    .min(10, 'Tell others a little about yourself (at least 10 characters)')
    .max(400, 'Bio must be 400 characters or fewer'),
  skills: z.array(z.string().trim().min(1)).max(15, 'Up to 15 skills'),
  interests: z.array(z.string().trim().min(1)).min(1, 'Add at least 1 interest').max(15),
  languages: z.array(z.string().trim().min(1)).min(1, 'Add at least 1 language').max(10),
  participationInterests: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least 1 participation interest'),
  profileVisibility: z.enum(PROFILE_VISIBILITY_OPTIONS),
  defaultEventDiscoverable: z.boolean(),
  acceptsConnectionRequests: z.boolean(),
  acceptsGroupRequests: z.boolean(),
})

export type OnboardingFormValues = z.infer<typeof onboardingSchema>
