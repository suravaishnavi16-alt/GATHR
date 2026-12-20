import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import type { EventItem } from '../events/eventTypes'
import { cn } from '../../utils/cn'
import { feedbackSchema, type FeedbackFormValues } from './experienceSchemas'
import { getEligibleFeedbackPeers } from './experienceService'

interface MutualFeedbackDialogProps {
  open: boolean
  onClose: () => void
  joinedEvents: EventItem[]
  onSubmitFeedback: (values: FeedbackFormValues) => Promise<void>
}

const DIMENSIONS: Array<{
  name: 'cooperation' | 'communication' | 'reliability' | 'respectForCommitments'
  label: string
}> = [
  { name: 'cooperation', label: 'Cooperation' },
  { name: 'communication', label: 'Communication' },
  { name: 'reliability', label: 'Reliability' },
  { name: 'respectForCommitments', label: 'Respect for meetup commitments' },
]

export function MutualFeedbackDialog({
  open,
  onClose,
  joinedEvents,
  onSubmitFeedback,
}: MutualFeedbackDialogProps) {
  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      eventId: joinedEvents[0]?.id ?? '',
      revieweeId: '',
      cooperation: 5,
      communication: 5,
      reliability: 5,
      respectForCommitments: 5,
      comment: '',
      privateOnly: true,
    },
  })

  const selectedEventId = watch('eventId')

  const { data: eligiblePeers = [], isLoading: isPeersLoading } = useQuery({
    queryKey: ['eligible-feedback-peers', selectedEventId],
    queryFn: () => getEligibleFeedbackPeers(selectedEventId),
    enabled: Boolean(open && selectedEventId),
  })

  const availablePeers = eligiblePeers.filter((p) => !p.already_reviewed)

  useEffect(() => {
    if (availablePeers[0]) {
      setValue('revieweeId', availablePeers[0].user_id)
    } else {
      setValue('revieweeId', '')
    }
  }, [availablePeers, setValue])

  const handleClose = () => {
    reset()
    onClose()
  }

  const submitForm = async (values: FeedbackFormValues) => {
    await onSubmitFeedback(values)
    reset()
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Submit Mutual Experience Feedback"
      description="Only collaborators from the same event can exchange constructive feedback (one review per person per event)."
      className="max-w-lg max-h-[90vh] overflow-y-auto"
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="fb-event" className="text-sm font-medium text-white">
            Event
          </label>
          <select
            id="fb-event"
            className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white"
            {...register('eventId')}
          >
            {joinedEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="fb-peer" className="text-sm font-medium text-white">
            Eligible Collaborator
          </label>
          <select
            id="fb-peer"
            disabled={isPeersLoading || availablePeers.length === 0}
            className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white disabled:opacity-50"
            {...register('revieweeId')}
          >
            {isPeersLoading ? (
              <option value="">Loading eligible collaborators...</option>
            ) : availablePeers.length === 0 ? (
              <option value="">No unreviewed collaborators for this event</option>
            ) : (
              availablePeers.map((peer) => (
                <option key={peer.user_id} value={peer.user_id}>
                  {peer.display_name}
                  {peer.organization ? ` (${peer.organization})` : ''}
                </option>
              ))
            )}
          </select>
          {errors.revieweeId && (
            <p className="text-xs text-[#FF5C85]">{errors.revieweeId.message}</p>
          )}
        </div>

        {/* 4 Feedback Dimensions */}
        <div className="space-y-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4">
          {DIMENSIONS.map((dim) => (
            <Controller
              key={dim.name}
              name={dim.name}
              control={control}
              render={({ field }) => (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-white">{dim.label}</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => field.onChange(rating)}
                        className={cn(
                          'h-7 w-7 rounded text-xs font-semibold transition-colors cursor-pointer',
                          field.value >= rating
                            ? 'bg-[#C3073F] text-white'
                            : 'bg-white/10 text-[var(--gathr-text-muted)] hover:text-white',
                        )}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            />
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="fb-comment" className="text-sm font-medium text-white">
            Constructive note (optional)
          </label>
          <textarea
            id="fb-comment"
            rows={2}
            placeholder="Share helpful, respectful feedback from your collaboration..."
            className={cn(
              'w-full rounded-[var(--gathr-radius-md)] border bg-[#1F1F23] p-3 text-sm text-white placeholder:text-[var(--gathr-text-muted)]',
              errors.comment ? 'border-[#C3073F]' : 'border-[var(--gathr-border-strong)]',
            )}
            {...register('comment')}
          />
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[var(--gathr-text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-[#C3073F]"
            {...register('privateOnly')}
          />
          <span>Keep feedback private to the recipient (recommended).</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={availablePeers.length === 0}
            isLoading={isSubmitting}
          >
            Submit Feedback
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
