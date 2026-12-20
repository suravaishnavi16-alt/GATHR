import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import type { EventItem } from '../events/eventTypes'
import { cn } from '../../utils/cn'
import { createExperienceSchema, type CreateExperienceFormValues } from './experienceSchemas'
import { uploadExperienceMedia, type UploadedMediaFile, validateExperienceMediaFile } from './storageService'

interface CreateExperienceDialogProps {
  open: boolean
  onClose: () => void
  userId: string
  joinedEvents: EventItem[]
  onPublish: (values: CreateExperienceFormValues, media: UploadedMediaFile[]) => Promise<void>
}

export function CreateExperienceDialog({
  open,
  onClose,
  userId,
  joinedEvents,
  onPublish,
}: CreateExperienceDialogProps) {
  const [uploadedMedia, setUploadedMedia] = useState<UploadedMediaFile[]>([])
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const {
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateExperienceFormValues>({
    resolver: zodResolver(createExperienceSchema),
    defaultValues: {
      eventId: joinedEvents[0]?.id ?? '',
      content: '',
      projectHighlights: '',
      whatLearned: '',
      collaboratorsNote: '',
      visibility: 'event_participants',
      allowPublicPolicy: false,
    },
  })

  const selectedVisibility = watch('visibility')

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    if (files.length === 0) return

    setUploadError(null)
    for (const file of files) {
      try {
        validateExperienceMediaFile(file)
        setUploadProgress(10)
        const uploaded = await uploadExperienceMedia(userId, file, setUploadProgress)
        setUploadedMedia((prev) => [...prev, uploaded])
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'File upload failed.')
      } finally {
        setUploadProgress(null)
      }
    }
    event.target.value = ''
  }

  const removeUploadedItem = (storagePath: string) => {
    setUploadedMedia((prev) => prev.filter((item) => item.storagePath !== storagePath))
  }

  const handleClose = () => {
    reset()
    setUploadedMedia([])
    setUploadError(null)
    onClose()
  }

  const submitForm = async (values: CreateExperienceFormValues) => {
    await onPublish(values, uploadedMedia)
    reset()
    setUploadedMedia([])
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Publish Event Experience"
      description="Share reflections, project highlights, and media scoped to an event you participated in."
      className="max-w-xl max-h-[90vh] overflow-y-auto"
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="exp-event" className="text-sm font-medium text-white">
            Event
          </label>
          <select
            id="exp-event"
            className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            {...register('eventId')}
          >
            {joinedEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          {errors.eventId && <p className="text-xs text-[#FF5C85]">{errors.eventId.message}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="exp-content" className="text-sm font-medium text-white">
            Your experience
          </label>
          <textarea
            id="exp-content"
            rows={3}
            placeholder="What happened, what stood out, and how did the session go?"
            className={cn(
              'w-full rounded-[var(--gathr-radius-md)] border bg-[#1F1F23] p-3 text-sm text-white placeholder:text-[var(--gathr-text-muted)]',
              errors.content ? 'border-[#C3073F]' : 'border-[var(--gathr-border-strong)]',
            )}
            {...register('content')}
          />
          {errors.content && <p className="text-xs text-[#FF5C85]">{errors.content.message}</p>}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Project highlights (optional)"
            placeholder="e.g. Built live transit map"
            error={errors.projectHighlights?.message}
            {...register('projectHighlights')}
          />
          <Input
            label="What I learned (optional)"
            placeholder="e.g. Transactional Postgres RPCs"
            error={errors.whatLearned?.message}
            {...register('whatLearned')}
          />
        </div>

        <Input
          label="Collaborators or group (optional)"
          placeholder="e.g. CivicTech Builders circle"
          error={errors.collaboratorsNote?.message}
          {...register('collaboratorsNote')}
        />

        {/* Media Upload */}
        <div className="space-y-2 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-medium text-white">
              <ImagePlus className="h-4 w-4 text-[#FF6B93]" />
              Photos &amp; Short Videos
            </span>
            <span className="text-[11px] text-[var(--gathr-text-muted)]">
              Images ≤ 10 MB · Videos ≤ 25 MB
            </span>
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-[var(--gathr-radius-md)] border border-dashed border-white/20 bg-white/5 px-4 py-3 text-xs text-[var(--gathr-text-secondary)] hover:border-[#C3073F]/60 hover:text-white">
            <UploadCloud className="h-4 w-4 text-[#FF6B93]" />
            <span>Choose image or short video</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
              multiple
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>

          {uploadProgress !== null && (
            <div className="space-y-1">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#C3073F] transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-[11px] text-[var(--gathr-text-muted)]">
                Uploading... {uploadProgress}%
              </p>
            </div>
          )}

          {uploadError && <p className="text-xs text-[#FF5C85]">{uploadError}</p>}

          {uploadedMedia.length > 0 && (
            <div className="space-y-1.5 pt-1">
              {uploadedMedia.map((item) => (
                <div
                  key={item.storagePath}
                  className="flex items-center justify-between rounded bg-black/30 px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate text-white">{item.fileName}</span>
                  <button
                    type="button"
                    onClick={() => removeUploadedItem(item.storagePath)}
                    aria-label={`Remove ${item.fileName}`}
                    className="text-[var(--gathr-text-muted)] hover:text-[#FF6B93] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Visibility */}
        <div className="space-y-2">
          <label htmlFor="exp-visibility" className="text-sm font-medium text-white">
            Visibility
          </label>
          <select
            id="exp-visibility"
            className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            {...register('visibility')}
          >
            <option value="private">Private (only me)</option>
            <option value="event_participants">Event participants</option>
            <option value="accepted_connections">Accepted event connections</option>
            <option value="public">Public (requires explicit confirmation)</option>
          </select>

          {selectedVisibility === 'public' && (
            <label className="flex items-start gap-2.5 rounded border border-[#C3073F]/35 bg-[#6F2232]/20 p-3 text-xs text-[var(--gathr-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-[#C3073F]"
                {...register('allowPublicPolicy')}
              />
              <span>
                I explicitly confirm this experience may be shown publicly under GATHR&apos;s
                community policy.
              </span>
            </label>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
            Publish Experience
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
