import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ShieldCheck } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { cn } from '../../utils/cn'
import { meetupPlanSchema, type MeetupPlanFormValues } from './meetupSchemas'
import { MEETUP_STATUSES, type MeetupPlan } from './meetupTypes'

interface MeetupPlanDialogProps {
  open: boolean
  onClose: () => void
  existingPlan: MeetupPlan | null
  onSave: (values: MeetupPlanFormValues) => Promise<void>
}

function toLocalDateInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function toLocalTimeInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function MeetupPlanDialog({
  open,
  onClose,
  existingPlan,
  onSave,
}: MeetupPlanDialogProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MeetupPlanFormValues>({
    resolver: zodResolver(meetupPlanSchema),
    values: {
      title: existingPlan?.title ?? 'Pre-event Group Meetup',
      meetingLocation: existingPlan?.meeting_point ?? '',
      meetingDate: toLocalDateInput(existingPlan?.scheduled_at),
      meetingTime: toLocalTimeInput(existingPlan?.scheduled_at),
      eventStartTime: toLocalTimeInput(existingPlan?.event_starts_at),
      instructions: existingPlan?.instructions ?? '',
      externalMapUrl: existingPlan?.external_map_url ?? '',
      status: existingPlan?.status ?? 'proposed',
    },
  })

  const submitForm = async (values: MeetupPlanFormValues) => {
    await onSave(values)
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={existingPlan ? 'Update Meetup Plan' : 'Create Meetup Plan'}
      description="Times are converted from your local timezone and stored in UTC."
      className="max-w-xl max-h-[90vh] overflow-y-auto"
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-[#C3073F]/35 bg-[#6F2232]/20 p-3 text-xs text-[var(--gathr-text-secondary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B93]" />
          <span>
            Safety reminder: Choose a well-lit, public event venue entrance or registration desk as
            your meeting point.
          </span>
        </div>

        <Input
          label="Meetup title"
          placeholder="e.g. Main Auditorium Lobby Check-In"
          error={errors.title?.message}
          {...register('title')}
        />

        <Input
          label="Meeting location"
          placeholder="e.g. Himalaya Block Main Entrance, Gate 2"
          error={errors.meetingLocation?.message}
          {...register('meetingLocation')}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Meeting date"
            type="date"
            error={errors.meetingDate?.message}
            {...register('meetingDate')}
          />
          <Input
            label="Meeting time"
            type="time"
            error={errors.meetingTime?.message}
            {...register('meetingTime')}
          />
          <Input
            label="Event start time"
            type="time"
            error={errors.eventStartTime?.message}
            {...register('eventStartTime')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="External map link (optional)"
            type="url"
            placeholder="https://maps.google.com/..."
            error={errors.externalMapUrl?.message}
            {...register('externalMapUrl')}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="meetup-status" className="text-sm font-medium text-white">
              Plan status
            </label>
            <select
              id="meetup-status"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white capitalize focus:border-[#C3073F]"
              {...register('status')}
            >
              {MEETUP_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="meetup-instructions" className="text-sm font-medium text-white">
            Instructions (optional)
          </label>
          <textarea
            id="meetup-instructions"
            rows={3}
            placeholder="What to bring, how to spot the group, or backup spot..."
            className={cn(
              'w-full rounded-[var(--gathr-radius-md)] border bg-[#1F1F23] p-3 text-sm text-white placeholder:text-[var(--gathr-text-muted)]',
              errors.instructions ? 'border-[#C3073F]' : 'border-[var(--gathr-border-strong)]',
            )}
            {...register('instructions')}
          />
          {errors.instructions && (
            <p className="text-xs text-[#FF5C85]">{errors.instructions.message}</p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
            {existingPlan ? 'Save Plan Updates' : 'Publish Meetup Plan'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
