import { Eye, Sparkles, UserPlus, X } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import type { RecommendedAttendee } from './discoveryTypes'

interface RecommendationCardProps {
  recommendation: RecommendedAttendee
  onConnect: (userId: string) => void
  onViewProfile: (userId: string) => void
  onDismiss: (userId: string) => void
  isConnecting?: boolean
  isDismissing?: boolean
  hasRequested?: boolean
}

export function RecommendationCard({
  recommendation,
  onConnect,
  onViewProfile,
  onDismiss,
  isConnecting = false,
  isDismissing = false,
  hasRequested = false,
}: RecommendationCardProps) {
  const { attendee, mode, score, explanations, sharedInterests, highlightedSkills, sharedPurpose } =
    recommendation

  return (
    <article className="gathr-card flex flex-col justify-between p-5 space-y-4 transition-colors hover:border-[#C3073F]/45">
      <div className="space-y-4">
        {/* Header: Avatar, Name, Score, Dismiss */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar name={attendee.display_name} src={attendee.avatar_url} size="md" />
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-white">
                {attendee.display_name}
              </h3>
              {attendee.organization && (
                <p className="truncate text-xs text-[var(--gathr-text-secondary)]">
                  {attendee.organization}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant="accent">
              <Sparkles className="h-3 w-3" />
              {score}% match
            </Badge>
            <button
              type="button"
              onClick={() => onDismiss(attendee.user_id)}
              disabled={isDismissing}
              aria-label={`Dismiss ${attendee.display_name}`}
              title="Dismiss recommendation"
              className="rounded-[var(--gathr-radius-sm)] p-1.5 text-[var(--gathr-text-muted)] hover:bg-white/5 hover:text-white cursor-pointer disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Why recommended */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--gathr-text-muted)]">
            Why recommended
          </p>
          <div className="flex flex-wrap gap-1.5">
            {explanations.map((reason) => (
              <Badge key={reason} variant="wine">
                {reason}
              </Badge>
            ))}
          </div>
        </div>

        {/* Shared Event Purpose */}
        {(sharedPurpose || attendee.participation_intent) && (
          <div className="text-xs text-[var(--gathr-text-secondary)]">
            <span className="text-[var(--gathr-text-muted)]">Event goal: </span>
            <span className="font-medium text-white">
              {sharedPurpose ?? attendee.participation_intent}
            </span>
          </div>
        )}

        {/* Shared Interests */}
        {sharedInterests.length > 0 && (
          <div className="space-y-1">
            <p className="text-[11px] text-[var(--gathr-text-muted)]">Shared interests</p>
            <div className="flex flex-wrap gap-1.5">
              {sharedInterests.slice(0, 4).map((interest) => (
                <Badge key={interest} variant="neutral">
                  {interest}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Compatible / Complementary Skills */}
        {highlightedSkills.length > 0 && (
          <div className="space-y-1">
            <p className="text-[11px] text-[var(--gathr-text-muted)]">
              {mode === 'team' ? 'Complementary skills' : 'Compatible skills'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {highlightedSkills.slice(0, 4).map((skill) => (
                <Badge key={skill} variant="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--gathr-border)] pt-3">
        {attendee.allow_connection_requests && (
          <Button
            variant={hasRequested ? 'secondary' : 'primary'}
            size="sm"
            className="flex-1"
            disabled={hasRequested}
            isLoading={isConnecting}
            leftIcon={<UserPlus className="h-3.5 w-3.5" />}
            onClick={() => onConnect(attendee.user_id)}
          >
            {hasRequested ? 'Request Sent' : 'Connect'}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          className={attendee.allow_connection_requests ? '' : 'w-full'}
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => onViewProfile(attendee.user_id)}
        >
          View Event Profile
        </Button>
      </div>
    </article>
  )
}
