import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Navigation,
  ShieldAlert,
} from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Badge, type BadgeVariant } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Skeleton } from '../../components/ui/Skeleton'
import type { GroupMemberSummary } from '../groups/groupTypes'
import { useToast } from '../notifications/ToastProvider'
import { cn } from '../../utils/cn'
import { formatTimeAgo } from '../../utils/date'
import { MeetupCountdown } from './MeetupCountdown'
import { MeetupPlanDialog } from './MeetupPlanDialog'
import type { MeetupPlanFormValues } from './meetupSchemas'
import {
  getGroupMeetupPlan,
  updateMemberArrivalStatus,
  upsertMeetupPlan,
} from './meetupService'
import type { MeetupStatus, MemberArrivalStatus } from './meetupTypes'
import { useMeetupRealtime } from './useMeetupRealtime'

interface MeetupSectionProps {
  groupId: string
  currentUserId: string
  isOwner: boolean
  isAcceptedMember: boolean
  acceptedMembers: GroupMemberSummary[]
}

const PLAN_STATUS_BADGE: Record<MeetupStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: 'Draft', variant: 'neutral' },
  proposed: { label: 'Proposed', variant: 'wine' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  changed: { label: 'Changed', variant: 'warning' },
  cancelled: { label: 'Cancelled', variant: 'accent' },
}

const ARRIVAL_BADGE: Record<MemberArrivalStatus, { label: string; variant: BadgeVariant }> = {
  not_updated: { label: 'Not updated', variant: 'neutral' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  on_the_way: { label: 'On the way', variant: 'warning' },
  arrived: { label: 'Arrived', variant: 'accent' },
  unable_to_attend: { label: 'Unable to attend', variant: 'neutral' },
}

const ARRIVAL_ACTIONS: Array<{ status: MemberArrivalStatus; label: string }> = [
  { status: 'confirmed', label: 'Confirm Availability' },
  { status: 'on_the_way', label: 'On the Way' },
  { status: 'arrived', label: 'Arrived' },
  { status: 'unable_to_attend', label: 'Unable to Attend' },
]

export function MeetupSection({
  groupId,
  currentUserId,
  isOwner,
  isAcceptedMember,
  acceptedMembers,
}: MeetupSectionProps) {
  const { notify } = useToast()
  const queryClient = useQueryClient()
  const [planDialogOpen, setPlanDialogOpen] = useState(false)

  const canAccessMeetup = isOwner || isAcceptedMember
  useMeetupRealtime(groupId, canAccessMeetup)

  const {
    data: plan,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['meetup-plan', groupId],
    queryFn: () => getGroupMeetupPlan(groupId),
    enabled: canAccessMeetup,
  })

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['meetup-plan', groupId] }),
      queryClient.invalidateQueries({ queryKey: ['group-members', groupId] }),
      queryClient.invalidateQueries({ queryKey: ['group', groupId] }),
      queryClient.invalidateQueries({ queryKey: ['groups'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard', currentUserId] }),
    ])
  }

  const arrivalMutation = useMutation({
    mutationFn: (status: MemberArrivalStatus) => updateMemberArrivalStatus(groupId, status),
    onSuccess: async (_data, status) => {
      await invalidate()
      notify({
        variant: 'success',
        title: 'Arrival status updated',
        description: `Your self-reported status is now "${ARRIVAL_BADGE[status].label}".`,
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Could not update status',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const handleSavePlan = async (values: MeetupPlanFormValues) => {
    try {
      await upsertMeetupPlan(groupId, values)
      await invalidate()
      notify({
        variant: 'success',
        title: plan ? 'Meetup plan updated' : 'Meetup plan created',
        description: 'Accepted group members can now view and confirm availability.',
      })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to save meetup plan',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
      throw err
    }
  }

  if (!canAccessMeetup) {
    return (
      <section className="gathr-card p-6 text-center space-y-1.5">
        <h2 className="text-base font-semibold text-white">Meetup &amp; Arrival Coordination</h2>
        <p className="text-xs text-[var(--gathr-text-muted)]">
          Only accepted group members can view the meetup plan and arrival updates.
        </p>
      </section>
    )
  }

  const selfMember = acceptedMembers.find((m) => m.user_id === currentUserId)
  const currentArrivalStatus = (selfMember?.arrival_status ?? 'not_updated') as MemberArrivalStatus

  return (
    <section className="gathr-card-accent p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-[#FF6B93]" />
            <h2 className="text-lg font-semibold text-white">Meetup &amp; Arrival Coordination</h2>
          </div>
          <p className="text-xs text-[var(--gathr-text-secondary)]">
            Arrival statuses are self-reported—GATHR never uses continuous GPS tracking. Meet in
            public event venues.
          </p>
        </div>

        {isOwner && (
          <Button
            variant={plan ? 'outline' : 'primary'}
            size="sm"
            leftIcon={<CalendarPlus className="h-4 w-4" />}
            onClick={() => setPlanDialogOpen(true)}
          >
            {plan ? 'Edit Meetup Plan' : 'Create Meetup Plan'}
          </Button>
        )}
      </div>

      {isError && (
        <div className="flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-[#C3073F]/40 bg-[#6F2232]/20 p-3 text-xs text-[#FF85A6]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error instanceof Error ? error.message : 'Unable to load meetup plan.'}</span>
        </div>
      )}

      {isLoading ? (
        <Skeleton className="h-36 w-full" />
      ) : !plan ? (
        <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-5 text-center space-y-2">
          <p className="text-sm font-medium text-white">No meetup plan published yet</p>
          <p className="text-xs text-[var(--gathr-text-muted)]">
            {isOwner
              ? 'Create a meetup plan so your group knows where and when to meet at the event.'
              : 'The group owner has not published a meetup plan yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Plan Details */}
          <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-white">{plan.title}</h3>
                  <Badge variant={PLAN_STATUS_BADGE[plan.status]?.variant ?? 'neutral'}>
                    {PLAN_STATUS_BADGE[plan.status]?.label ?? plan.status}
                  </Badge>
                </div>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[var(--gathr-text-secondary)]">
                  <MapPin className="h-4 w-4 shrink-0 text-[#FF6B93]" />
                  <span>{plan.meeting_point}</span>
                </p>
              </div>

              {plan.external_map_url && (
                <a href={plan.external_map_url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                    Open Map
                  </Button>
                </a>
              )}
            </div>

            {plan.instructions && (
              <p className="text-xs leading-relaxed text-[var(--gathr-text-secondary)]">
                {plan.instructions}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <MeetupCountdown
                label="Countdown to Meetup"
                targetIso={plan.scheduled_at}
                isCancelled={plan.status === 'cancelled'}
              />
              {plan.event_starts_at && (
                <MeetupCountdown
                  label="Countdown to Event"
                  targetIso={plan.event_starts_at}
                  isCancelled={plan.status === 'cancelled'}
                />
              )}
            </div>
          </div>

          {/* Self-Reported Arrival Controls */}
          {plan.status !== 'cancelled' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-white">
                  Your Self-Reported Arrival Status
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--gathr-text-muted)]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#FF6B93]" />
                  Self-reported · Visible only to accepted group members
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {ARRIVAL_ACTIONS.map((action) => {
                  const active = currentArrivalStatus === action.status
                  return (
                    <button
                      key={action.status}
                      type="button"
                      disabled={arrivalMutation.isPending}
                      onClick={() => arrivalMutation.mutate(action.status)}
                      aria-pressed={active}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-[var(--gathr-radius-md)] border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50',
                        active
                          ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                          : 'border-[var(--gathr-border-strong)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
                      )}
                    >
                      {active && <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B93]" />}
                      <span>{action.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Live Member Arrival Roster */}
          <div className="space-y-2.5 border-t border-[var(--gathr-border)] pt-4">
            <h3 className="text-sm font-semibold text-white">Member Check-Ins</h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {acceptedMembers.map((member) => {
                const statusKey = (member.arrival_status || 'not_updated') as MemberArrivalStatus
                const meta = ARRIVAL_BADGE[statusKey] ?? ARRIVAL_BADGE.not_updated
                return (
                  <div
                    key={member.member_id}
                    className="flex items-center justify-between gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={member.display_name} src={member.avatar_url} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {member.display_name}
                        </p>
                        {member.arrival_updated_at && (
                          <p className="text-[10px] text-[var(--gathr-text-muted)]">
                            Updated {formatTimeAgo(member.arrival_updated_at)}
                          </p>
                        )}
                      </div>
                    </div>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {isOwner && (
        <MeetupPlanDialog
          open={planDialogOpen}
          onClose={() => setPlanDialogOpen(false)}
          existingPlan={plan ?? null}
          onSave={handleSavePlan}
        />
      )}
    </section>
  )
}
