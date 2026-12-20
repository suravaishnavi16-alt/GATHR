import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { cn } from '../../utils/cn'
import { reportUserSchema, type ReportUserFormValues } from './connectionSchemas'
import { REPORT_REASONS } from './connectionTypes'

interface ReportUserDialogProps {
  target: { userId: string; displayName: string; eventId: string } | null
  onClose: () => void
  onSubmitReport: (values: ReportUserFormValues) => Promise<void>
}

export function ReportUserDialog({ target, onClose, onSubmitReport }: ReportUserDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReportUserFormValues>({
    resolver: zodResolver(reportUserSchema),
    defaultValues: {
      reason: REPORT_REASONS[0],
      details: '',
    },
  })

  const handleClose = () => {
    reset()
    onClose()
  }

  const submitForm = async (values: ReportUserFormValues) => {
    await onSubmitReport(values)
    reset()
    onClose()
  }

  return (
    <Dialog
      open={Boolean(target)}
      onClose={handleClose}
      title={target ? `Report ${target.displayName}` : 'Report User'}
      description="Your report is confidential and helps keep GATHR safe and consent-first."
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="report-reason" className="text-sm font-medium text-white">
            Reason
          </label>
          <select
            id="report-reason"
            className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            {...register('reason')}
          >
            {REPORT_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {reason}
              </option>
            ))}
          </select>
          {errors.reason && <p className="text-xs text-[#FF5C85]">{errors.reason.message}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="report-details" className="text-sm font-medium text-white">
            Details
          </label>
          <textarea
            id="report-details"
            rows={3}
            placeholder="Briefly describe what happened..."
            className={cn(
              'w-full rounded-[var(--gathr-radius-md)] border bg-[#1F1F23] p-3 text-sm text-white placeholder:text-[var(--gathr-text-muted)]',
              errors.details ? 'border-[#C3073F]' : 'border-[var(--gathr-border-strong)]',
            )}
            {...register('details')}
          />
          {errors.details && <p className="text-xs text-[#FF5C85]">{errors.details.message}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" size="sm" isLoading={isSubmitting}>
            Submit Report
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
