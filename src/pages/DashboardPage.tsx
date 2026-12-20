import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Bell,
  Calendar,
  Compass,
  Lock,
  MapPin,
  UserPlus,
  Users,
} from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import { getDashboardData } from '../features/dashboard/dashboardService'
import { formatEventDateTime, formatTimeAgo, getGreeting } from '../utils/date'

export function DashboardPage() {
  const { profile, user } = useAuth()
  const displayName = profile?.display_name ?? user?.email ?? 'GATHR Member'

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => getDashboardData(user!.id),
    enabled: Boolean(user?.id),
  })

  return (
    <div className="space-y-8">
      {/* Personalised Greeting */}
      <section className="gathr-card-accent flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-start gap-4">
          <Avatar name={displayName} src={profile?.avatar_url} size="lg" />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white">
                {getGreeting()}, {displayName}
              </h1>
              <Badge variant="wine">
                <Lock className="h-3 w-3" />
                {profile?.profile_visibility ?? 'private'}
              </Badge>
            </div>
            {profile?.organization && (
              <p className="text-sm text-[var(--gathr-text-secondary)]">{profile.organization}</p>
            )}
            <p className="max-w-xl text-sm text-[var(--gathr-text-secondary)]">
              Here is your event-centred overview—upcoming events, active circles, and pending
              requests.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/events">
            <Button variant="primary" size="sm" leftIcon={<Compass className="h-4 w-4" />}>
              Discover Events
            </Button>
          </Link>
          <Link to="/profile">
            <Button variant="outline" size="sm">
              Edit Profile
            </Button>
          </Link>
        </div>
      </section>

      {isError && (
        <div
          role="alert"
          className="gathr-card flex flex-col items-start justify-between gap-4 border-[#C3073F]/50 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B93]" />
            <div>
              <p className="text-sm font-semibold text-white">Unable to load dashboard data</p>
              <p className="text-xs text-[var(--gathr-text-secondary)]">
                {error instanceof Error ? error.message : 'Please check your Supabase connection.'}
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      )}

      {/* Quick Request & Activity Counters */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="gathr-card p-5">
          <div className="flex items-center justify-between text-xs text-[var(--gathr-text-muted)]">
            <span>Joined Events</span>
            <Calendar className="h-4 w-4 text-[#FF6B93]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {isLoading ? '—' : (data?.joinedEvents.length ?? 0)}
          </p>
        </div>

        <div className="gathr-card p-5">
          <div className="flex items-center justify-between text-xs text-[var(--gathr-text-muted)]">
            <span>Pending Connection Requests</span>
            <UserPlus className="h-4 w-4 text-[#FF6B93]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {isLoading ? '—' : (data?.pendingConnectionRequests.length ?? 0)}
          </p>
        </div>

        <div className="gathr-card p-5">
          <div className="flex items-center justify-between text-xs text-[var(--gathr-text-muted)]">
            <span>Pending Group Requests</span>
            <Users className="h-4 w-4 text-[#FF6B93]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {isLoading ? '—' : (data?.pendingGroupRequests.length ?? 0)}
          </p>
        </div>

        <div className="gathr-card p-5">
          <div className="flex items-center justify-between text-xs text-[var(--gathr-text-muted)]">
            <span>Active Groups</span>
            <Users className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {isLoading ? '—' : (data?.activeGroups.length ?? 0)}
          </p>
        </div>
      </section>

      {/* Events the user has joined & Upcoming events */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Events User Has Joined */}
        <section className="gathr-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Events You&apos;ve Joined</h2>
            <Link to="/events" className="text-xs font-medium text-[#FF6B93] hover:underline">
              Browse all
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : data && data.joinedEvents.length > 0 ? (
            <div className="space-y-3">
              {data.joinedEvents.map(({ membershipId, isDiscoverable, event }) => (
                <Link
                  key={membershipId}
                  to={`/events/${event.id}`}
                  className="block rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4 transition-colors hover:border-[#C3073F]/45"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{event.title}</p>
                      <p className="mt-1 text-xs text-[var(--gathr-text-secondary)]">
                        {formatEventDateTime(event.starts_at)} · {event.venue}
                      </p>
                    </div>
                    <Badge variant={isDiscoverable ? 'accent' : 'neutral'}>
                      {isDiscoverable ? 'Discoverable' : 'Private'}
                    </Badge>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Calendar className="h-5 w-5" />}
              title="No events joined yet"
              description="Explore upcoming events and join one to track your participation and preferences."
              action={
                <Link to="/events">
                  <Button variant="secondary" size="sm">
                    Explore Events
                  </Button>
                </Link>
              }
            />
          )}
        </section>

        {/* Upcoming Events */}
        <section className="gathr-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Upcoming Events</h2>
            <Link to="/events" className="text-xs font-medium text-[#FF6B93] hover:underline">
              Discover more
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : data && data.upcomingEvents.length > 0 ? (
            <div className="space-y-3">
              {data.upcomingEvents.map((event) => (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="block rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4 transition-colors hover:border-[#C3073F]/45"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-white">{event.title}</p>
                      <p className="mt-1 text-xs text-[var(--gathr-text-secondary)]">
                        {formatEventDateTime(event.starts_at)} · {event.city || event.venue}
                      </p>
                    </div>
                    <Badge variant="wine">{event.category}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Compass className="h-5 w-5" />}
              title="No upcoming events"
              description="Check back soon for newly published student events."
            />
          )}
        </section>
      </div>

      {/* Groups, Meetups & Requests */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Active Groups & Pending Requests */}
        <section className="gathr-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Active Groups &amp; Requests</h2>
          {isLoading ? (
            <Skeleton className="h-28 w-full" />
          ) : data &&
            (data.activeGroups.length > 0 ||
              data.pendingGroupRequests.length > 0 ||
              data.pendingConnectionRequests.length > 0) ? (
            <div className="space-y-3 text-sm">
              {data.activeGroups.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3"
                >
                  <p className="font-medium text-white">{item.groups?.name ?? 'Event Group'}</p>
                  <p className="text-xs text-[var(--gathr-text-muted)]">
                    {item.groups?.group_type ?? 'Group'} · Role: {item.role}
                  </p>
                </div>
              ))}
              {data.pendingGroupRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-[var(--gathr-radius-md)] border border-amber-500/25 bg-amber-500/5 p-3"
                >
                  <p className="font-medium text-white">
                    Pending group: {req.groups?.name ?? 'Group'}
                  </p>
                  <p className="text-xs text-amber-200/80">Awaiting response</p>
                </div>
              ))}
              {data.pendingConnectionRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-[var(--gathr-radius-md)] border border-[#C3073F]/30 bg-[#6F2232]/15 p-3"
                >
                  <p className="font-medium text-white">Connection request</p>
                  <p className="text-xs text-[var(--gathr-text-secondary)]">
                    Received {formatTimeAgo(req.created_at)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[var(--gathr-text-muted)]">
              No active groups or pending requests yet. Join an event and opt in when you are ready
              to connect or form a circle.
            </p>
          )}
        </section>

        {/* Upcoming Meetup Plans */}
        <section className="gathr-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#FF6B93]" />
            <h2 className="text-base font-semibold text-white">Upcoming Meetup Plans</h2>
          </div>
          {isLoading ? (
            <Skeleton className="h-28 w-full" />
          ) : data && data.upcomingMeetupPlans.length > 0 ? (
            <div className="space-y-3">
              {data.upcomingMeetupPlans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3"
                >
                  <p className="text-sm font-medium text-white">{plan.title}</p>
                  <p className="mt-0.5 text-xs text-[var(--gathr-text-secondary)]">
                    {plan.meeting_point} · {formatEventDateTime(plan.scheduled_at)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[var(--gathr-text-muted)]">
              No meetup plans scheduled yet. Coordinate arrival points with your event groups.
            </p>
          )}
        </section>

        {/* Recent Notifications */}
        <section className="gathr-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#FF6B93]" />
            <h2 className="text-base font-semibold text-white">Recent Notifications</h2>
          </div>
          {isLoading ? (
            <Skeleton className="h-28 w-full" />
          ) : data && data.recentNotifications.length > 0 ? (
            <div className="space-y-3">
              {data.recentNotifications.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-white">{item.title}</p>
                    {!item.is_read && <Badge variant="accent">New</Badge>}
                  </div>
                  {item.body && (
                    <p className="mt-1 text-xs text-[var(--gathr-text-secondary)]">{item.body}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[var(--gathr-text-muted)]">
              You are all caught up. Notifications for connection requests, group updates, and
              meetups will appear here.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
