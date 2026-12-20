import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { TagInput } from '../components/ui/TagInput'
import { useAuth } from '../features/auth/useAuth'
import {
  getEventById,
  getEventMembership,
  joinEvent,
  leaveEvent,
  updateEventIntent,
} from '../features/events/eventService'
import {
  PARTICIPATION_INTENTS,
  type EventMembership,
  type ParticipationIntent,
} from '../features/events/eventTypes'
import { useToast } from '../features/notifications/ToastProvider'
import { cn } from '../utils/cn'
import { formatEventDateTime } from '../utils/date'

interface PreferencesFormProps {
  membership: EventMembership
  isSaving: boolean
  onSave: (payload: {
    participationIntent: ParticipationIntent | null
    attendingReason: string
    eventInterests: string[]
    isDiscoverable: boolean
    allowConnectionRequests: boolean
    allowGroupRequests: boolean
  }) => void
}

function EventParticipationPreferencesForm({
  membership,
  isSaving,
  onSave,
}: PreferencesFormProps) {
  const [intent, setIntent] = useState<ParticipationIntent | null>(membership.participation_intent)
  const [attendingReason, setAttendingReason] = useState(membership.attending_reason ?? '')
  const [eventInterests, setEventInterests] = useState<string[]>(membership.event_interests ?? [])
  const [isDiscoverable, setIsDiscoverable] = useState(membership.is_discoverable)
  const [allowConnectionRequests, setAllowConnectionRequests] = useState(
    membership.allow_connection_requests,
  )
  const [allowGroupRequests, setAllowGroupRequests] = useState(membership.allow_group_requests)

  return (
    <section className="gathr-card-accent p-6 sm:p-8 space-y-6">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#FF6B93]" />
        <div>
          <h2 className="text-lg font-semibold text-white">
            Participation Intent &amp; Consent Controls
          </h2>
          <p className="text-sm text-[var(--gathr-text-secondary)]">
            Saved specifically for this event—your main profile interests remain untouched. Joining
            never exposes your profile automatically.
          </p>
        </div>
      </div>

      {/* Optional Participation Intent */}
      <div className="space-y-2.5">
        <span className="block text-sm font-medium text-white">
          Participation purpose (optional)
        </span>
        <div className="flex flex-wrap gap-2">
          {PARTICIPATION_INTENTS.map((option) => {
            const selected = intent === option
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => setIntent(selected ? null : option)}
                className={cn(
                  'rounded-[var(--gathr-radius-md)] border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer',
                  selected
                    ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                    : 'border-[var(--gathr-border-strong)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
                )}
              >
                {option}
              </button>
            )
          })}
        </div>
      </div>

      {/* Why are you attending? */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="attending-reason" className="text-sm font-medium text-white">
          Why are you attending this event? (optional)
        </label>
        <textarea
          id="attending-reason"
          rows={2}
          value={attendingReason}
          onChange={(e) => setAttendingReason(e.target.value)}
          placeholder="e.g. Looking to build a civic-tech prototype or learn from the systems track..."
          className="gathr-control w-full p-3"
        />
      </div>

      {/* Event-specific interests */}
      <TagInput
        id="event-specific-interests"
        label="Event-specific interests"
        value={eventInterests}
        onChange={setEventInterests}
        placeholder="Add interests specific to this event"
        suggestions={['Frontend', 'AI/ML', 'Design Systems', 'Pitching', 'Open Source']}
        hint="These interests apply only to this event and do not overwrite your main profile."
        maxItems={10}
      />

      {/* Separate Consent Toggles */}
      <div className="space-y-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4">
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={isDiscoverable}
            onChange={(e) => setIsDiscoverable(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#C3073F]"
          />
          <div>
            <span className="flex items-center gap-1.5 text-sm font-medium text-white">
              <Lock className="h-3.5 w-3.5 text-[#FF6B93]" />
              Make me discoverable to attendees of this event
            </span>
            <p className="text-xs text-[var(--gathr-text-muted)]">
              Only attendees who also joined this event can see your event-scoped profile.
            </p>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={allowConnectionRequests}
            onChange={(e) => setAllowConnectionRequests(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#C3073F]"
          />
          <div>
            <span className="text-sm font-medium text-white">
              Allow connection requests for this event
            </span>
            <p className="text-xs text-[var(--gathr-text-muted)]">
              Separate from group invitations—let attendees send you a 1-to-1 connection request.
            </p>
          </div>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={allowGroupRequests}
            onChange={(e) => setAllowGroupRequests(e.target.checked)}
            className="mt-1 h-4 w-4 accent-[#C3073F]"
          />
          <div>
            <span className="text-sm font-medium text-white">
              Allow group invitations for this event
            </span>
            <p className="text-xs text-[var(--gathr-text-muted)]">
              Allow event groups to invite you. Accepting a connection never adds you to a group.
            </p>
          </div>
        </label>
      </div>

      <div className="flex justify-end">
        <Button
          variant="primary"
          isLoading={isSaving}
          onClick={() =>
            onSave({
              participationIntent: intent,
              attendingReason,
              eventInterests,
              isDiscoverable,
              allowConnectionRequests,
              allowGroupRequests,
            })
          }
        >
          Save Event Preferences
        </Button>
      </div>
    </section>
  )
}

export function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const { user } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()

  const {
    data: event,
    isLoading: isEventLoading,
    isError: isEventError,
    error: eventError,
  } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => getEventById(eventId!),
    enabled: Boolean(eventId),
  })

  const { data: membership, isLoading: isMembershipLoading } = useQuery({
    queryKey: ['event-membership', eventId, user?.id],
    queryFn: () => getEventMembership(eventId!, user!.id),
    enabled: Boolean(eventId && user?.id),
  })

  const invalidateEventQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['event', eventId] }),
      queryClient.invalidateQueries({ queryKey: ['event-membership', eventId, user?.id] }),
      queryClient.invalidateQueries({ queryKey: ['events'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard', user?.id] }),
    ])
  }

  const joinMutation = useMutation({
    mutationFn: () => joinEvent(eventId!, user!.id),
    onSuccess: async () => {
      await invalidateEventQueries()
      notify({
        variant: 'success',
        title: 'Joined event',
        description:
          'You joined privately. Select an optional purpose or opt in to discovery below.',
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Could not join event',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const leaveMutation = useMutation({
    mutationFn: () => leaveEvent(eventId!, user!.id),
    onSuccess: async () => {
      await invalidateEventQueries()
      notify({
        variant: 'info',
        title: 'Left event',
        description: 'Your event membership and visibility preferences were removed.',
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Could not leave event',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const saveIntentMutation = useMutation({
    mutationFn: (payload: {
      participationIntent: ParticipationIntent | null
      attendingReason: string
      eventInterests: string[]
      isDiscoverable: boolean
      allowConnectionRequests: boolean
      allowGroupRequests: boolean
    }) => updateEventIntent(eventId!, user!.id, payload),
    onSuccess: async () => {
      await invalidateEventQueries()
      notify({
        variant: 'success',
        title: 'Preferences updated',
        description: 'Your event participation intent and consent controls are saved.',
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to save preferences',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  if (isEventLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (isEventError) {
    return (
      <div className="gathr-card border-[#C3073F]/50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-[#FF6B93]" />
          <div className="space-y-2">
            <h1 className="text-base font-semibold text-white">Unable to load event</h1>
            <p className="text-sm text-[var(--gathr-text-secondary)]">
              {eventError instanceof Error ? eventError.message : 'Please try again later.'}
            </p>
            <Link to="/events" className="inline-block pt-1">
              <Button variant="secondary" size="sm">
                Back to Events
              </Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!event) {
    return (
      <EmptyState
        icon={<Calendar className="h-6 w-6" />}
        title="Event not found"
        description="This event may have been removed or the link is invalid."
        action={
          <Link to="/events">
            <Button variant="secondary">Back to Events</Button>
          </Link>
        }
      />
    )
  }

  const isJoined = Boolean(membership)

  return (
    <div className="space-y-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--gathr-text-secondary)] hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Events
      </Link>

      {/* Hero Event Card */}
      <section className="gathr-card-accent overflow-hidden">
        {event.image_url && (
          <img
            src={event.image_url}
            alt={event.title}
            className="h-56 w-full border-b border-[var(--gathr-border)] object-cover sm:h-72"
          />
        )}

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="wine">{event.category}</Badge>
                {event.is_featured && <Badge variant="accent">Featured</Badge>}
                {isJoined && (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Joined
                  </Badge>
                )}
              </div>
              <h1 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white sm:text-4xl">
                {event.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {event.external_registration_url && (
                <a
                  href={event.external_registration_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline" rightIcon={<ExternalLink className="h-4 w-4" />}>
                    External Registration
                  </Button>
                </a>
              )}

              {!isMembershipLoading &&
                (isJoined ? (
                  <Button
                    variant="secondary"
                    isLoading={leaveMutation.isPending}
                    onClick={() => leaveMutation.mutate()}
                  >
                    Leave Event
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    isLoading={joinMutation.isPending}
                    onClick={() => joinMutation.mutate()}
                  >
                    Join Event
                  </Button>
                ))}
            </div>
          </div>

          <p className="max-w-3xl text-sm leading-relaxed text-[var(--gathr-text-secondary)] sm:text-base">
            {event.description}
          </p>

          {/* Event Metadata Grid */}
          <div className="grid gap-4 border-t border-[var(--gathr-border)] pt-6 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B93]" />
              <div>
                <p className="text-xs text-[var(--gathr-text-muted)]">Organiser</p>
                <p className="text-sm font-medium text-white">{event.organiser}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B93]" />
              <div>
                <p className="text-xs text-[var(--gathr-text-muted)]">Date &amp; Time</p>
                <p className="text-sm font-medium text-white">
                  {formatEventDateTime(event.starts_at)}
                </p>
                {event.ends_at && (
                  <p className="text-xs text-[var(--gathr-text-secondary)]">
                    Until {formatEventDateTime(event.ends_at)}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B93]" />
              <div>
                <p className="text-xs text-[var(--gathr-text-muted)]">Venue</p>
                <p className="text-sm font-medium text-white">
                  {event.venue}
                  {event.city ? `, ${event.city}` : ''}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Discovery Summary & Available Group Types */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="gathr-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Eye className="h-4 w-4 text-[#FF6B93]" />
            <h2>Attendee Discovery Summary</h2>
          </div>
          <p className="text-xs text-[var(--gathr-text-secondary)]">
            GATHR distinguishes total event registrations from attendees who have explicitly opted
            in to be discoverable.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4">
              <p className="text-xs text-[var(--gathr-text-muted)]">Total Registered</p>
              <p className="mt-1 text-2xl font-bold text-white">
                {event.participant_count ?? '—'}
              </p>
            </div>
            <div className="rounded-[var(--gathr-radius-md)] border border-[#C3073F]/35 bg-[#6F2232]/20 p-4">
              <p className="text-xs text-[#FF85A6]">GATHR Opted-In</p>
              <p className="mt-1 text-2xl font-bold text-white">
                {event.discoverable_count ?? '—'}
              </p>
            </div>
          </div>
        </section>

        <section className="gathr-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Users className="h-4 w-4 text-[#FF6B93]" />
            <h2>Available Group Types</h2>
          </div>
          <p className="text-xs text-[var(--gathr-text-secondary)]">
            Groups formed around this event are purpose-based and separate from personal
            connections.
          </p>
          {event.available_group_types.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-2">
              {event.available_group_types.map((groupType) => (
                <Badge key={groupType} variant="neutral">
                  {groupType}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--gathr-text-muted)]">
              Open to custom student-formed circles.
            </p>
          )}
        </section>
      </div>

      {/* Participation Intent & Consent Controls (Only when joined) */}
      {membership ? (
        <EventParticipationPreferencesForm
          key={`${membership.id}-${membership.updated_at}`}
          membership={membership}
          isSaving={saveIntentMutation.isPending}
          onSave={(payload) => saveIntentMutation.mutate(payload)}
        />
      ) : (
        <section className="gathr-card p-6 text-center space-y-2">
          <p className="text-sm font-medium text-white">
            Join this event to configure your participation intent and visibility controls.
          </p>
          <p className="text-xs text-[var(--gathr-text-muted)]">
            Joining keeps your profile private until you explicitly opt in.
          </p>
        </section>
      )}
    </div>
  )
}
