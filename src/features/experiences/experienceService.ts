import { supabase } from '../../lib/supabase'
import type {
  CreateAchievementFormValues,
  CreateExperienceFormValues,
  FeedbackFormValues,
} from './experienceSchemas'
import type {
  AchievementItem,
  EligibleFeedbackPeer,
  EventExperience,
  ExperienceFeedbackItem,
  ExperienceMediaItem,
} from './experienceTypes'
import { deleteStorageObject, type UploadedMediaFile } from './storageService'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

export async function getVisibleExperiences(eventId?: string): Promise<EventExperience[]> {
  const client = requireSupabase()

  const { data, error } = await client.rpc('get_visible_experiences', {
    target_event_id: eventId ?? null,
  })

  if (error) {
    throw new Error(error.message || 'Unable to load experiences.')
  }

  const rows = (data ?? []) as Array<Omit<EventExperience, 'media'>>
  if (rows.length === 0) return []

  const expIds = rows.map((r) => r.id)
  const { data: mediaData } = await client
    .from('experience_media')
    .select('*')
    .in('experience_id', expIds)
    .order('created_at', { ascending: true })

  const mediaByExp = new Map<string, ExperienceMediaItem[]>()
  for (const item of (mediaData ?? []) as ExperienceMediaItem[]) {
    const list = mediaByExp.get(item.experience_id) ?? []
    list.push(item)
    mediaByExp.set(item.experience_id, list)
  }

  return rows.map((row) => ({
    ...row,
    media: mediaByExp.get(row.id) ?? [],
  }))
}

export async function createEventExperience(
  authorId: string,
  values: CreateExperienceFormValues,
  uploadedFiles: UploadedMediaFile[],
): Promise<string> {
  const client = requireSupabase()

  const effectiveAllowPublic = values.visibility === 'public' && values.allowPublicPolicy

  const { data, error } = await client
    .from('event_experiences')
    .insert({
      event_id: values.eventId,
      author_id: authorId,
      content: values.content,
      project_highlights: values.projectHighlights ?? '',
      what_learned: values.whatLearned ?? '',
      collaborators_note: values.collaboratorsNote ?? '',
      visibility: values.visibility,
      allow_public_policy: effectiveAllowPublic,
    })
    .select('id')
    .single()

  if (error) {
    throw new Error(error.message || 'Unable to publish experience.')
  }

  const experienceId = (data as { id: string }).id

  if (uploadedFiles.length > 0) {
    const mediaRows = uploadedFiles.map((file) => ({
      experience_id: experienceId,
      owner_id: authorId,
      storage_path: file.storagePath,
      public_url: file.publicUrl,
      media_type: file.mediaType,
      mime_type: file.mimeType,
      file_name: file.fileName,
      file_size_bytes: file.fileSizeBytes,
    }))

    const { error: mediaError } = await client.from('experience_media').insert(mediaRows)
    if (mediaError) {
      throw new Error(mediaError.message || 'Experience saved, but media metadata failed.')
    }
  }

  return experienceId
}

export async function deleteEventExperience(experience: EventExperience): Promise<void> {
  const client = requireSupabase()

  for (const media of experience.media) {
    await deleteStorageObject(media.storage_path)
  }

  const { error } = await client
    .from('event_experiences')
    .delete()
    .eq('id', experience.id)

  if (error) {
    throw new Error(error.message || 'Unable to delete experience.')
  }
}

export async function getUserAchievements(userId: string): Promise<AchievementItem[]> {
  const client = requireSupabase()

  const { data, error } = await client
    .from('achievements')
    .select('*, events(title)')
    .eq('user_id', userId)
    .order('achieved_on', { ascending: false })

  if (error) {
    throw new Error(error.message || 'Unable to load achievements.')
  }

  return (data ?? []) as unknown as AchievementItem[]
}

export async function createAchievement(
  userId: string,
  values: CreateAchievementFormValues,
  evidence?: { storagePath: string; publicUrl: string } | null,
): Promise<void> {
  const client = requireSupabase()

  // Never automatically mark an achievement as verified
  const verificationStatus = values.submitForVerification
    ? 'submitted_for_verification'
    : 'self_reported'

  const { error } = await client.from('achievements').insert({
    user_id: userId,
    event_id: values.eventId ? values.eventId : null,
    category: values.category,
    title: values.title,
    description: values.description ?? '',
    achieved_on: values.achievedOn,
    evidence_storage_path: evidence?.storagePath ?? null,
    evidence_url: evidence?.publicUrl ?? null,
    verification_status: verificationStatus,
  })

  if (error) {
    throw new Error(error.message || 'Unable to add achievement.')
  }
}

export async function deleteAchievement(achievement: AchievementItem): Promise<void> {
  const client = requireSupabase()

  if (achievement.evidence_storage_path) {
    await deleteStorageObject(achievement.evidence_storage_path)
  }

  const { error } = await client.from('achievements').delete().eq('id', achievement.id)
  if (error) {
    throw new Error(error.message || 'Unable to delete achievement.')
  }
}

export async function getEligibleFeedbackPeers(
  eventId: string,
): Promise<EligibleFeedbackPeer[]> {
  const client = requireSupabase()

  const { data, error } = await client.rpc('get_eligible_feedback_peers', {
    target_event_id: eventId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to load eligible peers.')
  }

  return (data ?? []) as EligibleFeedbackPeer[]
}

export async function getReceivedFeedback(userId: string): Promise<ExperienceFeedbackItem[]> {
  const client = requireSupabase()

  const { data, error } = await client
    .from('experience_feedback')
    .select('*, events(title)')
    .eq('reviewee_id', userId)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message || 'Unable to load feedback.')
  }

  return (data ?? []) as unknown as ExperienceFeedbackItem[]
}

export async function submitExperienceFeedback(values: FeedbackFormValues): Promise<void> {
  const client = requireSupabase()

  const { error } = await client.rpc('submit_experience_feedback', {
    target_event_id: values.eventId,
    target_reviewee_id: values.revieweeId,
    score_cooperation: values.cooperation,
    score_communication: values.communication,
    score_reliability: values.reliability,
    score_respect: values.respectForCommitments,
    feedback_comment: values.comment ?? '',
    private_only: values.privateOnly,
  })

  if (error) {
    if (error.code === '23505') {
      throw new Error('You have already submitted feedback for this attendee at this event.')
    }
    throw new Error(error.message || 'Unable to submit feedback.')
  }
}

export async function reportContent(
  reporterId: string,
  targetType: 'experience' | 'feedback',
  targetId: string,
  reason: string,
  details: string,
): Promise<void> {
  const client = requireSupabase()

  const { error } = await client.from('content_reports').insert({
    reporter_id: reporterId,
    target_type: targetType,
    target_id: targetId,
    reason,
    details: details.trim(),
  })

  if (error) {
    if (error.code === '23505') {
      throw new Error('You have already reported this item.')
    }
    throw new Error(error.message || 'Unable to submit report.')
  }
}
