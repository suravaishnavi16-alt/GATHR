import { useQuery } from '@tanstack/react-query'
import { AlertCircle, Globe, ShieldCheck } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Skeleton } from '../../components/ui/Skeleton'
import { getDiscoverableEventProfile } from './discoveryService'

interface EventProfileDialogProps {
  eventId: string
  targetUserId: string | null
  onClose: () => void
  onConnect?: (userId: string) => void
  hasRequested?: boolean
}

export function EventProfileDialog({
  eventId,
  targetUserId,
  onClose,
  onConnect,
  hasRequested = false,
}: EventProfileDialogProps) {
  const {
    data: profile,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['discoverable-profile', eventId, targetUserId],
    queryFn: () => getDiscoverableEventProfile(eventId, targetUserId!),
    enabled: Boolean(eventId && targetUserId),
  })

  return (
    <Dialog
      open={Boolean(targetUserId)}
      onClose={onClose}
      title="Event-Scoped Profile"
      description="Only event-relevant details are shown. Personal contact info is never exposed."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
          {profile?.allow_connection_requests && onConnect && (
            <Button
              variant="primary"
              size="sm"
              disabled={hasRequested}
              onClick={() => onConnect(profile.user_id)}
            >
              {hasRequested ? 'Request Sent' : 'Send Connection Request'}
            </Button>
          )}
        </>
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError ? (
        <div className="flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-[#C3073F]/40 bg-[#6F2232]/20 p-3 text-xs text-[#FF85A6]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error instanceof Error ? error.message : 'Unable to load profile.'}</span>
        </div>
      ) : !profile ? (
        <div className="flex items-start gap-2.5 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4 text-xs text-[var(--gathr-text-secondary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B93]" />
          <span>
            This profile is not discoverable for this event or is unavailable due to privacy
            settings.
          </span>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            <Avatar name={profile.display_name} src={profile.avatar_url} size="lg" />
            <div>
              <h3 className="text-base font-semibold text-white">{profile.display_name}</h3>
              {profile.organization && (
                <p className="text-xs text-[var(--gathr-text-secondary)]">{profile.organization}</p>
              )}
              {profile.participation_intent && (
                <div className="mt-1">
                  <Badge variant="wine">{profile.participation_intent}</Badge>
                </div>
              )}
            </div>
          </div>

          {profile.bio && (
            <p className="text-sm leading-relaxed text-[var(--gathr-text-secondary)]">
              {profile.bio}
            </p>
          )}

          {profile.skills.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--gathr-text-muted)]">Skills</p>
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((skill) => (
                  <Badge key={skill} variant="neutral">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {profile.interests.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--gathr-text-muted)]">Interests</p>
              <div className="flex flex-wrap gap-1.5">
                {profile.interests.map((interest) => (
                  <Badge key={interest} variant="neutral">
                    {interest}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {profile.languages.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-[var(--gathr-text-secondary)]">
              <Globe className="h-3.5 w-3.5 text-[#FF6B93]" />
              <span>Languages: {profile.languages.join(', ')}</span>
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}
