import { supabase } from '../../lib/supabase'
import type { OnboardingFormValues, UserProfile } from './profileSchema'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  const client = requireSupabase()

  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Unable to load your profile.')
  }

  return data as UserProfile | null
}

export async function upsertUserProfile(
  userId: string,
  values: OnboardingFormValues,
): Promise<UserProfile> {
  const client = requireSupabase()

  const payload = {
    id: userId,
    display_name: values.displayName,
    avatar_url: values.avatarUrl ? values.avatarUrl : null,
    organization: values.organization ? values.organization : null,
    bio: values.bio,
    skills: values.skills,
    interests: values.interests,
    languages: values.languages,
    participation_interests: values.participationInterests,
    profile_visibility: values.profileVisibility,
    default_event_discoverable: values.defaultEventDiscoverable,
    accepts_connection_requests: values.acceptsConnectionRequests,
    accepts_group_requests: values.acceptsGroupRequests,
    onboarding_completed: true,
  }

  const { data, error } = await client
    .from('profiles')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single()

  if (error) {
    throw new Error(error.message || 'Unable to save your profile.')
  }

  return data as UserProfile
}
