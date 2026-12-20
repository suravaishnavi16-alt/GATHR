import { Link } from 'react-router-dom'
import { Ban, Calendar, Check, Flag, MessageSquare, Trash2, X } from 'lucide-react'
import { Avatar } from '../../components/ui/Avatar'
import { Badge, type BadgeVariant } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { formatTimeAgo } from '../../utils/date'
import type { ConnectionOverviewItem, ConnectionStatus } from './connectionTypes'

interface ConnectionRequestCardProps {
  item: ConnectionOverviewItem
  currentUserId: string
  currentUserInterests: string[]
  onAccept?: (requestId: string) => void
  onReject?: (requestId: string) => void
  onCancel?: (requestId: string) => void
  onRemove?: (requestId: string) => void
  onMessage?: (eventId: string, peerId: string) => void
  onBlock?: (userId: string, displayName: string) => void
  onReport?: (userId: string, displayName: string, eventId: string) => void
  isBusy?: boolean
}

const STATUS_BADGE: Record<ConnectionStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: 'Pending', variant: 'warning' },
  accepted: { label: 'Accepted', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'accent' },
  declined: { label: 'Rejected', variant: 'accent' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
}

export function ConnectionRequestCard({
  item,
  currentUserId,
  currentUserInterests,
  onAccept,
  onReject,
  onCancel,
  onRemove,
  onMessage,
  onBlock,
  onReport,
  isBusy = false,
}: ConnectionRequestCardProps) {
  const isIncoming = item.receiver_id === currentUserId
  const statusMeta = STATUS_BADGE[item.status] ?? STATUS_BADGE.pending

  const myInterestSet = new Set(currentUserInterests.map((i) => i.trim().toLowerCase()))
  const sharedInterests = (item.peer_interests ?? []).filter((i) =>
    myInterestSet.has(i.trim().toLowerCase()),
  )

  const sharedPurpose =
    item.self_participation_intent &&
    item.peer_participation_intent === item.self_participation_intent
      ? item.peer_participation_intent
      : null

  return (
    <article className="gathr-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={item.peer_display_name} src={item.peer_avatar_url} size="md" />
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-white">
              {item.peer_display_name}
            </h3>
            {item.peer_organization && (
              <p className="truncate text-xs text-[var(--gathr-text-secondary)]">
                {item.peer_organization}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
          <span className="text-[11px] text-[var(--gathr-text-muted)]">
            {formatTimeAgo(item.created_at)}
          </span>
        </div>
      </div>

      {/* Event Context */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--gathr-text-secondary)]">
        <Calendar className="h-3.5 w-3.5 text-[#FF6B93]" />
        <span>Event:</span>
        <Link
          to={`/events/${item.event_id}`}
          className="font-medium text-white hover:text-[#FF6B93] hover:underline"
        >
          {item.event_title}
        </Link>
      </div>

      {/* Shared Purpose & Interests */}
      {(sharedPurpose || item.peer_participation_intent || sharedInterests.length > 0) && (
        <div className="space-y-2 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3">
          {(sharedPurpose || item.peer_participation_intent) && (
            <p className="text-xs text-[var(--gathr-text-secondary)]">
              <span className="text-[var(--gathr-text-muted)]">
                {sharedPurpose ? 'Shared purpose: ' : 'Their event purpose: '}
              </span>
              <span className="font-medium text-white">
                {sharedPurpose ?? item.peer_participation_intent}
              </span>
            </p>
          )}
          {sharedInterests.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[var(--gathr-text-muted)]">Shared interests:</span>
              {sharedInterests.slice(0, 4).map((interest) => (
                <Badge key={interest} variant="wine">
                  {interest}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {item.note && (
        <p className="text-xs italic text-[var(--gathr-text-secondary)]">&ldquo;{item.note}&rdquo;</p>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--gathr-border)] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          {isIncoming && item.status === 'pending' && (
            <>
              <Button
                variant="primary"
                size="sm"
                disabled={isBusy}
                leftIcon={<Check className="h-3.5 w-3.5" />}
                onClick={() => onAccept?.(item.request_id)}
              >
                Accept
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={isBusy}
                leftIcon={<X className="h-3.5 w-3.5" />}
                onClick={() => onReject?.(item.request_id)}
              >
                Reject
              </Button>
            </>
          )}

          {!isIncoming && item.status === 'pending' && (
            <Button
              variant="secondary"
              size="sm"
              disabled={isBusy}
              leftIcon={<X className="h-3.5 w-3.5" />}
              onClick={() => onCancel?.(item.request_id)}
            >
              Cancel Request
            </Button>
          )}

          {item.status === 'accepted' && (
            <>
              {onMessage && (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={isBusy}
                  leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                  onClick={() => onMessage(item.event_id, item.peer_id)}
                >
                  Message
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                disabled={isBusy}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={() => onRemove?.(item.request_id)}
              >
                Disconnect
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          {onReport && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isBusy}
              leftIcon={<Flag className="h-3.5 w-3.5" />}
              onClick={() => onReport(item.peer_id, item.peer_display_name, item.event_id)}
            >
              Report
            </Button>
          )}
          {onBlock && (
            <Button
              variant="ghost"
              size="sm"
              disabled={isBusy}
              leftIcon={<Ban className="h-3.5 w-3.5 text-[#FF6B93]" />}
              onClick={() => onBlock(item.peer_id, item.peer_display_name)}
            >
              Block
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}
