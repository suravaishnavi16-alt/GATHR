import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { AlertCircle, Compass, Search, ShieldCheck, UserCheck, Users } from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import { getDashboardData } from '../features/dashboard/dashboardService'
import {
  dismissRecommendation,
  getRecommendedAttendees,
  sendConnectionRequest,
} from '../features/discovery/discoveryService'
import type { DiscoveryMode } from '../features/discovery/discoveryTypes'
import { EventProfileDialog } from '../features/discovery/EventProfileDialog'
import { RecommendationCard } from '../features/discovery/RecommendationCard'
import { getEventMembership } from '../features/events/eventService'
import { useToast } from '../features/notifications/ToastProvider'
import { cn } from '../utils/cn'

export function DiscoverPage() {
  const { user, profile } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const [selectedEventId, setSelectedEventId] = useState<string>('')
  const [mode, setMode] = useState<DiscoveryMode>('connection')
  const [search, setSearch] = useState('')
  const [pageLimit, setPageLimit] = useState(12)
  const [inspectingUserId, setInspectingUserId] = useState<string | null>(null)
  const [requestedIds, setRequestedIds] = useState<Set<string>>(new Set())

  const { data: dashboardData, isLoading: isJoinedLoading } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => getDashboardData(user!.id),
    enabled: Boolean(user?.id),
  })

  const joinedEvents = dashboardData?.joinedEvents ?? []
  const activeEventId =
    selectedEventId && joinedEvents.some((item) => item.event.id === selectedEventId)
      ? selectedEventId
      : (joinedEvents[0]?.event.id ?? '')

  const { data: activeMembership } = useQuery({
    queryKey: ['event-membership', activeEventId, user?.id],
    queryFn: () => getEventMembership(activeEventId, user!.id),
    enabled: Boolean(activeEventId && user?.id),
  })

  const {
    data: recommendations = [],
    isLoading: isRecsLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['recommendations', activeEventId, mode, search, pageLimit, user?.id],
    queryFn: () =>
      getRecommendedAttendees(
        activeEventId,
        {
          skills: profile?.skills ?? [],
          interests: profile?.interests ?? [],
          languages: profile?.languages ?? [],
          organization: profile?.organization ?? null,
        },
        activeMembership?.participation_intent ?? null,
        { mode, search, limit: pageLimit, offset: 0 },
      ),
    enabled: Boolean(activeEventId && user?.id && profile),
  })

  const connectMutation = useMutation({
    mutationFn: (receiverId: string) =>
      sendConnectionRequest(activeEventId, user!.id, receiverId),
    onSuccess: (_data, receiverId) => {
      setRequestedIds((prev) => new Set(prev).add(receiverId))
      void queryClient.invalidateQueries({ queryKey: ['dashboard', user?.id] })
      notify({
        variant: 'success',
        title: 'Connection request sent',
        description: 'They can accept or decline from their dashboard.',
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Could not send request',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const dismissMutation = useMutation({
    mutationFn: (dismissedUserId: string) =>
      dismissRecommendation(activeEventId, user!.id, dismissedUserId, mode),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['recommendations', activeEventId, mode],
      })
      notify({ variant: 'info', title: 'Recommendation dismissed' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to dismiss',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  if (isJoinedLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  if (joinedEvents.length === 0) {
    return (
      <EmptyState
        icon={<Compass className="h-6 w-6" />}
        title="Join an event to discover attendees"
        description="GATHR discovery is strictly event-scoped. Join an event first, then opt in when you are ready to connect or form project teams."
        action={
          <Link to="/events">
            <Button variant="primary">Explore Events</Button>
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Discover People"
        description="Event-scoped recommendations. Only attendees who opted in for this event and enabled matching permissions appear here."
      />

      {/* Event Selector, Mode Toggle & Search */}
      <section className="gathr-card p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="discover-event-select" className="sr-only">
              Select joined event
            </label>
            <select
              id="discover-event-select"
              value={activeEventId}
              onChange={(e) => {
                setSelectedEventId(e.target.value)
                setPageLimit(12)
              }}
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            >
              {joinedEvents.map(({ event }) => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>
          </div>

          <div className="relative md:col-span-7">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gathr-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search opted-in attendees by name, skills, interests, or college..."
              aria-label="Search discoverable attendees"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] pl-9 pr-3.5 text-sm text-white placeholder:text-[var(--gathr-text-muted)] focus:border-[#C3073F]"
            />
          </div>
        </div>

        {/* Mode Switcher: Connections vs Project Groups */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gathr-border)] pt-4">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Recommendation mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'connection'}
              onClick={() => setMode('connection')}
              className={cn(
                'inline-flex items-center gap-2 rounded-[var(--gathr-radius-md)] border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                mode === 'connection'
                  ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                  : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
              )}
            >
              <UserCheck className="h-3.5 w-3.5" />
              <span>Connection Recommendations</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'team'}
              onClick={() => setMode('team')}
              className={cn(
                'inline-flex items-center gap-2 rounded-[var(--gathr-radius-md)] border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                mode === 'team'
                  ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                  : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
              )}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Project Group Recommendations</span>
            </button>
          </div>

          <p className="text-xs text-[var(--gathr-text-muted)]">
            {mode === 'connection'
              ? 'Prioritises shared purpose, interests, and languages.'
              : 'Prioritises complementary skills and team collaboration goals.'}
          </p>
        </div>
      </section>

      {/* Self-discovery reminder if user hasn't opted in yet */}
      {activeMembership && !activeMembership.is_discoverable && (
        <div className="gathr-card flex flex-col items-start justify-between gap-3 border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-amber-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Your profile is currently <strong>private</strong> for this event. Others cannot
              discover you until you opt in on the event page.
            </span>
          </div>
          <Link to={`/events/${activeEventId}`}>
            <Button variant="secondary" size="sm">
              Manage Event Privacy
            </Button>
          </Link>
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
              <p className="text-sm font-semibold text-white">Unable to load recommendations</p>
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

      {isRecsLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : recommendations.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="No compatible attendees available right now"
          description={
            search.trim()
              ? 'No opted-in attendees matched your search for this event.'
              : 'No other attendees have opted into this discovery mode for this event yet.'
          }
          action={
            search.trim() ? (
              <Button variant="secondary" onClick={() => setSearch('')}>
                Clear Search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recommendations.map((rec) => (
              <RecommendationCard
                key={rec.attendee.user_id}
                recommendation={rec}
                onConnect={(id) => connectMutation.mutate(id)}
                onViewProfile={(id) => setInspectingUserId(id)}
                onDismiss={(id) => dismissMutation.mutate(id)}
                isConnecting={
                  connectMutation.isPending && connectMutation.variables === rec.attendee.user_id
                }
                isDismissing={
                  dismissMutation.isPending && dismissMutation.variables === rec.attendee.user_id
                }
                hasRequested={requestedIds.has(rec.attendee.user_id)}
              />
            ))}
          </div>

          {recommendations.length >= pageLimit && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setPageLimit((prev) => prev + 12)}>
                Load More Attendees
              </Button>
            </div>
          )}
        </div>
      )}

      <EventProfileDialog
        eventId={activeEventId}
        targetUserId={inspectingUserId}
        onClose={() => setInspectingUserId(null)}
        onConnect={(id) => connectMutation.mutate(id)}
        hasRequested={inspectingUserId ? requestedIds.has(inspectingUserId) : false}
      />
    </div>
  )
}
