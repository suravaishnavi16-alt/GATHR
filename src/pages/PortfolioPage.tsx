import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  Calendar,
  ExternalLink,
  Flag,
  MessageSquareHeart,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { Avatar } from '../components/ui/Avatar'
import { Badge, type BadgeVariant } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import { getConnectionsOverview } from '../features/connections/connectionService'
import { getDashboardData } from '../features/dashboard/dashboardService'
import { CreateAchievementDialog } from '../features/experiences/CreateAchievementDialog'
import { ExperienceCard } from '../features/experiences/ExperienceCard'
import { MutualFeedbackDialog } from '../features/experiences/MutualFeedbackDialog'
import type {
  CreateAchievementFormValues,
  FeedbackFormValues,
} from '../features/experiences/experienceSchemas'
import {
  createAchievement,
  deleteAchievement,
  deleteEventExperience,
  getReceivedFeedback,
  getUserAchievements,
  getVisibleExperiences,
  reportContent,
  submitExperienceFeedback,
} from '../features/experiences/experienceService'
import type {
  AchievementItem,
  AchievementVerificationStatus,
} from '../features/experiences/experienceTypes'
import { useToast } from '../features/notifications/ToastProvider'
import { formatEventDateTime } from '../utils/date'

const VERIFICATION_BADGE: Record<
  AchievementVerificationStatus,
  { label: string; variant: BadgeVariant }
> = {
  self_reported: { label: 'Self-reported', variant: 'neutral' },
  submitted_for_verification: { label: 'Submitted for verification', variant: 'warning' },
  verified_by_organiser: { label: 'Verified by authorised organiser', variant: 'success' },
  rejected: { label: 'Verification rejected', variant: 'accent' },
}

export function PortfolioPage() {
  const { user, profile } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const [achievementOpen, setAchievementOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)

  const { data: dashboardData, isLoading: isDashboardLoading } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => getDashboardData(user!.id),
    enabled: Boolean(user?.id),
  })

  const { data: achievements = [], isLoading: isAchLoading } = useQuery({
    queryKey: ['achievements', user?.id],
    queryFn: () => getUserAchievements(user!.id),
    enabled: Boolean(user?.id),
  })

  const { data: experiences = [], isLoading: isExpLoading } = useQuery({
    queryKey: ['experiences', 'portfolio', user?.id],
    queryFn: () => getVisibleExperiences(),
    enabled: Boolean(user?.id),
  })

  const { data: feedbackList = [], isLoading: isFbLoading } = useQuery({
    queryKey: ['feedback-received', user?.id],
    queryFn: () => getReceivedFeedback(user!.id),
    enabled: Boolean(user?.id),
  })

  const { data: connections = [] } = useQuery({
    queryKey: ['connections', user?.id],
    queryFn: getConnectionsOverview,
    enabled: Boolean(user?.id),
  })

  const joinedEvents = useMemo(
    () => (dashboardData?.joinedEvents ?? []).map((item) => item.event),
    [dashboardData],
  )
  const myExperiences = useMemo(
    () => experiences.filter((e) => e.author_id === user?.id),
    [experiences, user?.id],
  )
  const acceptedConnections = useMemo(
    () => connections.filter((c) => c.status === 'accepted'),
    [connections],
  )

  const feedbackAverages = useMemo(() => {
    if (feedbackList.length === 0) return null
    const count = feedbackList.length
    const sum = feedbackList.reduce(
      (acc, item) => ({
        cooperation: acc.cooperation + item.cooperation,
        communication: acc.communication + item.communication,
        reliability: acc.reliability + item.reliability,
        respect: acc.respect + item.respect_for_commitments,
      }),
      { cooperation: 0, communication: 0, reliability: 0, respect: 0 },
    )
    return {
      count,
      cooperation: (sum.cooperation / count).toFixed(1),
      communication: (sum.communication / count).toFixed(1),
      reliability: (sum.reliability / count).toFixed(1),
      respect: (sum.respect / count).toFixed(1),
    }
  }, [feedbackList])

  const deleteAchMutation = useMutation({
    mutationFn: (ach: AchievementItem) => deleteAchievement(ach),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['achievements', user?.id] })
      notify({ variant: 'info', title: 'Achievement removed' })
    },
  })

  const deleteExpMutation = useMutation({
    mutationFn: deleteEventExperience,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['experiences'] })
      notify({ variant: 'info', title: 'Experience deleted' })
    },
  })

  const handleCreateAchievement = async (
    values: CreateAchievementFormValues,
    evidence: { storagePath: string; publicUrl: string } | null,
  ) => {
    if (!user) return
    try {
      await createAchievement(user.id, values, evidence)
      await queryClient.invalidateQueries({ queryKey: ['achievements', user.id] })
      notify({
        variant: 'success',
        title: 'Achievement added',
        description: values.submitForVerification
          ? 'Marked as submitted for verification.'
          : 'Saved as self-reported.',
      })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to save achievement',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
      throw err
    }
  }

  const handleSubmitFeedback = async (values: FeedbackFormValues) => {
    try {
      await submitExperienceFeedback(values)
      notify({
        variant: 'success',
        title: 'Feedback submitted',
        description: 'Your constructive feedback has been recorded.',
      })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to submit feedback',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
      throw err
    }
  }

  const handleReportFeedback = async (feedbackId: string) => {
    if (!user) return
    try {
      await reportContent(
        user.id,
        'feedback',
        feedbackId,
        'Harassment or inappropriate feedback',
        'Flagged by recipient for moderation review.',
      )
      notify({ variant: 'success', title: 'Feedback reported for moderation' })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to report feedback',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    }
  }

  const displayName = profile?.display_name ?? user?.email ?? 'GATHR Member'

  return (
    <div className="space-y-8">
      {/* Portfolio Header */}
      <section className="gathr-card-accent flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-start gap-4">
          <Avatar name={displayName} src={profile?.avatar_url} size="lg" />
          <div className="space-y-1.5">
            <h1 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white sm:text-3xl">
              {displayName}&apos;s Participation Portfolio
            </h1>
            {profile?.organization && (
              <p className="text-sm text-[var(--gathr-text-secondary)]">{profile.organization}</p>
            )}
            <p className="text-xs text-[var(--gathr-text-muted)]">
              Self-reported entries and verified organiser achievements are always clearly
              separated.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setAchievementOpen(true)}
          >
            Add Achievement
          </Button>
          {joinedEvents.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<MessageSquareHeart className="h-4 w-4" />}
              onClick={() => setFeedbackOpen(true)}
            >
              Give Peer Feedback
            </Button>
          )}
        </div>
      </section>

      {/* Achievements */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#FF6B93]" />
            <h2 className="font-[var(--gathr-font-display)] text-xl font-semibold text-white">
              Achievements
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setAchievementOpen(true)}>
            + Add
          </Button>
        </div>

        {isAchLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : achievements.length === 0 ? (
          <EmptyState
            icon={<Award className="h-5 w-5" />}
            title="No achievements added yet"
            description="Record hackathons, competition results, certificates, or projects."
            action={
              <Button variant="secondary" size="sm" onClick={() => setAchievementOpen(true)}>
                Add Achievement
              </Button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {achievements.map((ach) => {
              const badgeMeta =
                VERIFICATION_BADGE[ach.verification_status] ?? VERIFICATION_BADGE.self_reported
              return (
                <article key={ach.id} className="gathr-card p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Badge variant="wine">{ach.category}</Badge>
                    <Badge variant={badgeMeta.variant}>
                      {ach.verification_status === 'verified_by_organiser' && (
                        <ShieldCheck className="h-3 w-3" />
                      )}
                      {badgeMeta.label}
                    </Badge>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-white">{ach.title}</h3>
                    <p className="mt-0.5 text-xs text-[var(--gathr-text-muted)]">
                      {ach.achieved_on}
                      {ach.events?.title ? ` · ${ach.events.title}` : ''}
                    </p>
                  </div>

                  {ach.description && (
                    <p className="text-xs leading-relaxed text-[var(--gathr-text-secondary)]">
                      {ach.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t border-[var(--gathr-border)] pt-3">
                    {ach.evidence_url ? (
                      <a
                        href={ach.evidence_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#FF85A6] hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View Evidence
                      </a>
                    ) : (
                      <span className="text-[11px] text-[var(--gathr-text-muted)]">
                        No evidence attached
                      </span>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#FF6B93]" />}
                      onClick={() => deleteAchMutation.mutate(ach)}
                    >
                      Remove
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Mutual Feedback Indicators */}
      <section className="gathr-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquareHeart className="h-5 w-5 text-[#FF6B93]" />
            <h2 className="text-lg font-semibold text-white">Collaboration Feedback</h2>
          </div>
          <span className="text-xs text-[var(--gathr-text-muted)]">
            Private to you · No public popularity rankings
          </span>
        </div>

        {isFbLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : !feedbackAverages ? (
          <p className="text-xs text-[var(--gathr-text-muted)]">
            No collaboration feedback received yet. Eligible event peers can exchange feedback after
            participating together.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
                <p className="text-[11px] text-[var(--gathr-text-muted)]">Cooperation</p>
                <p className="mt-1 text-lg font-bold text-white">{feedbackAverages.cooperation}/5</p>
              </div>
              <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
                <p className="text-[11px] text-[var(--gathr-text-muted)]">Communication</p>
                <p className="mt-1 text-lg font-bold text-white">
                  {feedbackAverages.communication}/5
                </p>
              </div>
              <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
                <p className="text-[11px] text-[var(--gathr-text-muted)]">Reliability</p>
                <p className="mt-1 text-lg font-bold text-white">{feedbackAverages.reliability}/5</p>
              </div>
              <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
                <p className="text-[11px] text-[var(--gathr-text-muted)]">Meetup Respect</p>
                <p className="mt-1 text-lg font-bold text-white">{feedbackAverages.respect}/5</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {feedbackList.map((fb) => (
                <div
                  key={fb.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-[#FF85A6]">
                      {fb.events?.title ?? 'Shared Event'}
                    </p>
                    <p className="text-xs text-[var(--gathr-text-secondary)]">
                      {fb.comment || 'No written note provided.'}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Flag className="h-3.5 w-3.5" />}
                    onClick={() => void handleReportFeedback(fb.id)}
                  >
                    Report
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Participated Events & Collaborations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="gathr-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#FF6B93]" />
            <h2 className="text-base font-semibold text-white">Participated Events</h2>
          </div>
          {isDashboardLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : joinedEvents.length === 0 ? (
            <p className="text-xs text-[var(--gathr-text-muted)]">No participated events yet.</p>
          ) : (
            <div className="space-y-2.5">
              {joinedEvents.map((ev) => (
                <Link
                  key={ev.id}
                  to={`/events/${ev.id}`}
                  className="block rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3 hover:border-[#C3073F]/45"
                >
                  <p className="text-sm font-medium text-white">{ev.title}</p>
                  <p className="text-xs text-[var(--gathr-text-muted)]">
                    {ev.category} · {formatEventDateTime(ev.starts_at)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="gathr-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#FF6B93]" />
            <h2 className="text-base font-semibold text-white">Collaborations</h2>
          </div>
          <p className="text-xs text-[var(--gathr-text-secondary)]">
            {acceptedConnections.length} event{' '}
            {acceptedConnections.length === 1 ? 'connection' : 'connections'} ·{' '}
            {dashboardData?.activeGroups.length ?? 0} active event{' '}
            {(dashboardData?.activeGroups.length ?? 0) === 1 ? 'circle' : 'circles'}
          </p>
          {acceptedConnections.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {acceptedConnections.slice(0, 8).map((c) => (
                <Badge key={c.request_id} variant="neutral">
                  {c.peer_display_name} · {c.event_title}
                </Badge>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* My Shared Experiences */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#FF6B93]" />
            <h2 className="font-[var(--gathr-font-display)] text-xl font-semibold text-white">
              My Shared Experiences
            </h2>
          </div>
          <Link to="/experiences" className="text-xs font-medium text-[#FF6B93] hover:underline">
            View all experiences
          </Link>
        </div>

        {isExpLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : myExperiences.length === 0 ? (
          <p className="text-xs text-[var(--gathr-text-muted)]">
            You haven&apos;t published any event experiences yet.
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {myExperiences.map((exp) => (
              <ExperienceCard
                key={exp.id}
                experience={exp}
                currentUserId={user?.id ?? ''}
                onDelete={(item) => deleteExpMutation.mutate(item)}
              />
            ))}
          </div>
        )}
      </section>

      {user && (
        <CreateAchievementDialog
          open={achievementOpen}
          onClose={() => setAchievementOpen(false)}
          userId={user.id}
          joinedEvents={joinedEvents}
          onSave={handleCreateAchievement}
        />
      )}

      <MutualFeedbackDialog
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        joinedEvents={joinedEvents}
        onSubmitFeedback={handleSubmitFeedback}
      />
    </div>
  )
}
