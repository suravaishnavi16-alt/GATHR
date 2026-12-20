import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AlertCircle, BookOpen, Plus } from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import { getDashboardData } from '../features/dashboard/dashboardService'
import { CreateExperienceDialog } from '../features/experiences/CreateExperienceDialog'
import { ExperienceCard } from '../features/experiences/ExperienceCard'
import type { CreateExperienceFormValues } from '../features/experiences/experienceSchemas'
import {
  createEventExperience,
  deleteEventExperience,
  getVisibleExperiences,
  reportContent,
} from '../features/experiences/experienceService'
import type { EventExperience } from '../features/experiences/experienceTypes'
import type { UploadedMediaFile } from '../features/experiences/storageService'
import { useToast } from '../features/notifications/ToastProvider'

export function ExperiencesPage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const [selectedEventId, setSelectedEventId] = useState<string>('all')
  const [createOpen, setCreateOpen] = useState(false)
  const [reportExpId, setReportExpId] = useState<string | null>(null)
  const [reportDetails, setReportDetails] = useState('')

  const { data: dashboardData, isLoading: isJoinedLoading } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => getDashboardData(user!.id),
    enabled: Boolean(user?.id),
  })

  const joinedEvents = useMemo(
    () => (dashboardData?.joinedEvents ?? []).map((item) => item.event),
    [dashboardData],
  )

  const {
    data: experiences = [],
    isLoading: isExpLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['experiences', selectedEventId],
    queryFn: () => getVisibleExperiences(selectedEventId === 'all' ? undefined : selectedEventId),
    enabled: Boolean(user?.id),
  })

  const deleteMutation = useMutation({
    mutationFn: (exp: EventExperience) => deleteEventExperience(exp),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['experiences'] })
      notify({ variant: 'info', title: 'Experience deleted' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to delete',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const handlePublish = async (
    values: CreateExperienceFormValues,
    media: UploadedMediaFile[],
  ) => {
    if (!user) return
    try {
      await createEventExperience(user.id, values, media)
      await queryClient.invalidateQueries({ queryKey: ['experiences'] })
      notify({
        variant: 'success',
        title: 'Experience published',
        description: 'Your event reflection is saved with your chosen visibility.',
      })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to publish',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
      throw err
    }
  }

  const handleSubmitReport = async () => {
    if (!user || !reportExpId) return
    try {
      await reportContent(
        user.id,
        'experience',
        reportExpId,
        'Inappropriate content',
        reportDetails || 'Reported by event participant.',
      )
      setReportExpId(null)
      setReportDetails('')
      notify({ variant: 'success', title: 'Content reported' })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to report',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    }
  }

  if (isJoinedLoading) {
    return <Skeleton className="h-48 w-full" />
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Event Experiences"
        description="Share reflections, project highlights, and media from your events—always scoped by explicit visibility."
        actions={
          <>
            <Link to="/portfolio">
              <Button variant="outline">View Portfolio</Button>
            </Link>
            {joinedEvents.length > 0 && (
              <Button
                variant="primary"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setCreateOpen(true)}
              >
                Publish Experience
              </Button>
            )}
          </>
        }
      />

      {/* Event Filter */}
      {joinedEvents.length > 0 && (
        <div className="gathr-card p-4">
          <label htmlFor="exp-filter-event" className="sr-only">
            Filter by event
          </label>
          <select
            id="exp-filter-event"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="h-10 w-full max-w-sm rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white"
          >
            <option value="all">All visible events</option>
            {joinedEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="gathr-card flex items-center justify-between gap-4 border-[#C3073F]/50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-[#FF6B93]" />
            <div>
              <p className="text-sm font-semibold text-white">Unable to load experiences</p>
              <p className="text-xs text-[var(--gathr-text-secondary)]">
                {error instanceof Error ? error.message : 'Please try again.'}
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}

      {isExpLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : experiences.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No visible experiences yet"
          description={
            joinedEvents.length === 0
              ? 'Join an event first to publish or view participant experiences.'
              : 'Publish your first event reflection, project highlight, or photo.'
          }
          action={
            joinedEvents.length > 0 ? (
              <Button variant="primary" onClick={() => setCreateOpen(true)}>
                Publish Experience
              </Button>
            ) : (
              <Link to="/events">
                <Button variant="primary">Explore Events</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {experiences.map((exp) => (
            <ExperienceCard
              key={exp.id}
              experience={exp}
              currentUserId={user?.id ?? ''}
              onDelete={(item) => deleteMutation.mutate(item)}
              onReport={(id) => setReportExpId(id)}
              isDeleting={deleteMutation.isPending && deleteMutation.variables?.id === exp.id}
            />
          ))}
        </div>
      )}

      {user && (
        <CreateExperienceDialog
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          userId={user.id}
          joinedEvents={joinedEvents}
          onPublish={handlePublish}
        />
      )}

      <Dialog
        open={Boolean(reportExpId)}
        onClose={() => setReportExpId(null)}
        title="Report Experience"
        description="Flag inappropriate or abusive content for review."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setReportExpId(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={() => void handleSubmitReport()}>
              Submit Report
            </Button>
          </>
        }
      >
        <textarea
          rows={3}
          value={reportDetails}
          onChange={(e) => setReportDetails(e.target.value)}
          placeholder="Optional details about why you are reporting this post..."
          className="w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] p-3 text-sm text-white"
        />
      </Dialog>
    </div>
  )
}
