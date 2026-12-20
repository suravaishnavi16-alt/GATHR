import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FileCheck2, ShieldAlert, UploadCloud } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import type { EventItem } from '../events/eventTypes'
import { cn } from '../../utils/cn'
import { createAchievementSchema, type CreateAchievementFormValues } from './experienceSchemas'
import { ACHIEVEMENT_CATEGORIES } from './experienceTypes'
import { uploadAchievementEvidence, validateEvidenceFile } from './storageService'

interface CreateAchievementDialogProps {
  open: boolean
  onClose: () => void
  userId: string
  joinedEvents: EventItem[]
  onSave: (
    values: CreateAchievementFormValues,
    evidence: { storagePath: string; publicUrl: string } | null,
  ) => Promise<void>
}

function getDefaultDate(): string {
  return new Date().toISOString().slice(0, 10)
}

export function CreateAchievementDialog({
  open,
  onClose,
  userId,
  joinedEvents,
  onSave,
}: CreateAchievementDialogProps) {
  const [defaultDate] = useState(getDefaultDate)
  const [evidenceFile, setEvidenceFile] = useState<{
    name: string
    storagePath: string
    publicUrl: string
  } | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateAchievementFormValues>({
    resolver: zodResolver(createAchievementSchema),
    defaultValues: {
      eventId: joinedEvents[0]?.id ?? '',
      category: ACHIEVEMENT_CATEGORIES[0],
      title: '',
      description: '',
      achievedOn: defaultDate,
      submitForVerification: false,
    },
  })

  const handleEvidenceChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploadError(null)
    try {
      validateEvidenceFile(file)
      setUploading(true)
      const uploaded = await uploadAchievementEvidence(userId, file)
      setEvidenceFile({
        name: file.name,
        storagePath: uploaded.storagePath,
        publicUrl: uploaded.publicUrl,
      })
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload evidence file.')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const handleClose = () => {
    reset()
    setEvidenceFile(null)
    setUploadError(null)
    onClose()
  }

  const submitForm = async (values: CreateAchievementFormValues) => {
    await onSave(
      values,
      evidenceFile
        ? { storagePath: evidenceFile.storagePath, publicUrl: evidenceFile.publicUrl }
        : null,
    )
    reset()
    setEvidenceFile(null)
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Add Achievement"
      description="Record hackathon participation, awards, projects, or certificates."
      className="max-w-lg max-h-[90vh] overflow-y-auto"
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-[#C3073F]/35 bg-[#6F2232]/20 p-3 text-xs text-[var(--gathr-text-secondary)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B93]" />
          <span>
            Achievements start as <strong>Self-reported</strong> (or{' '}
            <strong>Submitted for verification</strong>). Uploading a certificate never marks an
            achievement as verified automatically.
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ach-category" className="text-sm font-medium text-white">
              Category
            </label>
            <select
              id="ach-category"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
              {...register('category')}
            >
              {ACHIEVEMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Date"
            type="date"
            error={errors.achievedOn?.message}
            {...register('achievedOn')}
          />
        </div>

        <Input
          label="Achievement title"
          placeholder="e.g. Best Civic Tech Prototype — Deccan HackSprint"
          error={errors.title?.message}
          {...register('title')}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ach-event" className="text-sm font-medium text-white">
            Event (optional)
          </label>
          <select
            id="ach-event"
            className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            {...register('eventId')}
          >
            <option value="">Not linked to a specific event</option>
            {joinedEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="ach-desc" className="text-sm font-medium text-white">
            Description (optional)
          </label>
          <textarea
            id="ach-desc"
            rows={2}
            placeholder="Describe your contribution, project, or recognition..."
            className={cn(
              'w-full rounded-[var(--gathr-radius-md)] border bg-[#1F1F23] p-3 text-sm text-white placeholder:text-[var(--gathr-text-muted)]',
              errors.description ? 'border-[#C3073F]' : 'border-[var(--gathr-border-strong)]',
            )}
            {...register('description')}
          />
        </div>

        {/* Optional Evidence Upload */}
        <div className="space-y-2 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
          <span className="block text-xs font-medium text-white">
            Evidence file (optional · PDF, PNG, JPEG, WebP ≤ 10 MB)
          </span>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-[var(--gathr-radius-md)] border border-dashed border-white/20 bg-white/5 px-4 py-2.5 text-xs text-[var(--gathr-text-secondary)] hover:border-[#C3073F]/60 hover:text-white">
            <UploadCloud className="h-4 w-4 text-[#FF6B93]" />
            <span>{uploading ? 'Uploading...' : 'Attach certificate or evidence'}</span>
            <input
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              disabled={uploading}
              onChange={(e) => void handleEvidenceChange(e)}
              className="sr-only"
            />
          </label>

          {evidenceFile && (
            <p className="flex items-center gap-1.5 text-xs text-emerald-300">
              <FileCheck2 className="h-3.5 w-3.5" />
              <span>Attached: {evidenceFile.name}</span>
            </p>
          )}
          {uploadError && <p className="text-xs text-[#FF5C85]">{uploadError}</p>}
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[var(--gathr-text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-[#C3073F]"
            {...register('submitForVerification')}
          />
          <span>
            Submit for organiser verification (status will remain &ldquo;Submitted for
            verification&rdquo; until an authorised organiser reviews it).
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={uploading}
            isLoading={isSubmitting}
          >
            Save Achievement
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
