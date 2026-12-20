import { supabase } from '../../lib/supabase'

const BUCKET_NAME = 'gathr-media'

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm'])
const ALLOWED_EVIDENCE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
])

const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_VIDEO_BYTES = 25 * 1024 * 1024 // 25 MB
const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024 // 10 MB

export interface UploadedMediaFile {
  storagePath: string
  publicUrl: string
  mediaType: 'image' | 'video'
  mimeType: string
  fileName: string
  fileSizeBytes: number
}

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }
  return supabase
}

export function validateExperienceMediaFile(file: File): 'image' | 'video' {
  if (ALLOWED_IMAGE_TYPES.has(file.type)) {
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error(`Image "${file.name}" exceeds the 10 MB limit.`)
    }
    return 'image'
  }

  if (ALLOWED_VIDEO_TYPES.has(file.type)) {
    if (file.size > MAX_VIDEO_BYTES) {
      throw new Error(`Video "${file.name}" exceeds the 25 MB limit.`)
    }
    return 'video'
  }

  throw new Error(
    `Unsupported file type for "${file.name}". Allowed: JPEG, PNG, WebP, GIF, MP4, WebM.`,
  )
}

export function validateEvidenceFile(file: File): void {
  if (!ALLOWED_EVIDENCE_TYPES.has(file.type)) {
    throw new Error('Evidence must be a PDF, JPEG, PNG, or WebP file.')
  }
  if (file.size > MAX_EVIDENCE_BYTES) {
    throw new Error('Evidence file exceeds the 10 MB limit.')
  }
}

export async function uploadExperienceMedia(
  userId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<UploadedMediaFile> {
  const client = requireSupabase()
  const mediaType = validateExperienceMediaFile(file)
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storagePath = `${userId}/experiences/${Date.now()}-${safeName}`

  onProgress?.(20)

  const { error } = await client.storage.from(BUCKET_NAME).upload(storagePath, file, {
    contentType: file.type,
    upsert: false,
  })

  if (error) {
    throw new Error(error.message || `Failed to upload ${file.name}.`)
  }

  onProgress?.(90)

  const { data: urlData } = client.storage.from(BUCKET_NAME).getPublicUrl(storagePath)
  onProgress?.(100)

  return {
    storagePath,
    publicUrl: urlData.publicUrl,
    mediaType,
    mimeType: file.type,
    fileName: file.name,
    fileSizeBytes: file.size,
  }
}

export async function uploadAchievementEvidence(
  userId: string,
  file: File,
): Promise<{ storagePath: string; publicUrl: string }> {
  const client = requireSupabase()
  validateEvidenceFile(file)

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storagePath = `${userId}/achievements/${Date.now()}-${safeName}`

  const { error } = await client.storage.from(BUCKET_NAME).upload(storagePath, file, {
    contentType: file.type,
    upsert: false,
  })

  if (error) {
    throw new Error(error.message || 'Failed to upload evidence file.')
  }

  const { data: urlData } = client.storage.from(BUCKET_NAME).getPublicUrl(storagePath)
  return {
    storagePath,
    publicUrl: urlData.publicUrl,
  }
}

export async function deleteStorageObject(storagePath: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.storage.from(BUCKET_NAME).remove([storagePath])
  if (error) {
    console.error('Failed to remove storage object:', error.message)
  }
}
