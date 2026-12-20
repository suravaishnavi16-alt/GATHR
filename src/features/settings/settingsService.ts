import { z } from 'zod'
import { supabase } from '../../lib/supabase'
import { EXPERIENCE_VISIBILITIES } from '../experiences/experienceTypes'
import { PROFILE_VISIBILITY_OPTIONS } from '../profile/profileSchema'

export const privacySettingsSchema = z.object({
  profileVisibility: z.enum(PROFILE_VISIBILITY_OPTIONS),
  defaultEventDiscoverable: z.boolean(),
  acceptsConnectionRequests: z.boolean(),
  acceptsGroupRequests: z.boolean(),
  defaultExperienceVisibility: z.enum(EXPERIENCE_VISIBILITIES),
  achievementVisibility: z.enum(PROFILE_VISIBILITY_OPTIONS),
  notifyConnections: z.boolean(),
  notifyGroups: z.boolean(),
  notifyMeetups: z.boolean(),
  notifyExperiences: z.boolean(),
})

export const changePasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type PrivacySettingsFormValues = z.infer<typeof privacySettingsSchema>
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>

export interface BlockedUserItem {
  block_id: string
  blocked_user_id: string
  display_name: string
  organization: string | null
  created_at: string
}

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }
  return supabase
}

export async function updatePrivacyAndNotificationSettings(
  userId: string,
  values: PrivacySettingsFormValues,
) {
  const client = requireSupabase()

  const { data, error } = await client
    .from('profiles')
    .update({
      profile_visibility: values.profileVisibility,
      default_event_discoverable: values.defaultEventDiscoverable,
      accepts_connection_requests: values.acceptsConnectionRequests,
      accepts_group_requests: values.acceptsGroupRequests,
      default_experience_visibility: values.defaultExperienceVisibility,
      achievement_visibility: values.achievementVisibility,
      notify_connections: values.notifyConnections,
      notify_groups: values.notifyGroups,
      notify_meetups: values.notifyMeetups,
      notify_experiences: values.notifyExperiences,
    })
    .eq('id', userId)
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message || 'Unable to save privacy settings.')
  }

  return data
}

export async function getBlockedUsers(): Promise<BlockedUserItem[]> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_blocked_users')
  if (error) {
    throw new Error(error.message || 'Unable to load blocked users.')
  }
  return (data ?? []) as BlockedUserItem[]
}

export async function unblockUser(targetUserId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('unblock_user', {
    target_user_id: targetUserId,
  })
  if (error) {
    throw new Error(error.message || 'Unable to unblock user.')
  }
}

export async function updateJoinedEventDiscoverability(
  eventId: string,
  userId: string,
  isDiscoverable: boolean,
): Promise<void> {
  const client = requireSupabase()
  const { error } = await client
    .from('event_memberships')
    .update({ is_discoverable: isDiscoverable })
    .eq('event_id', eventId)
    .eq('user_id', userId)

  if (error) {
    throw new Error(error.message || 'Unable to update event discoverability.')
  }
}

export async function requestAccountDeletion(reason: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('request_account_deletion', {
    deletion_reason: reason.trim(),
  })
  if (error) {
    throw new Error(error.message || 'Unable to submit account deletion request.')
  }
}
