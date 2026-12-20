import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Inbox, Send, UserCheck } from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import { getOrCreateDirectConversation } from '../features/chat/chatService'
import { ConnectionRequestCard } from '../features/connections/ConnectionRequestCard'
import type { ReportUserFormValues } from '../features/connections/connectionSchemas'
import {
  acceptConnectionRequest,
  blockUser,
  cancelConnectionRequest,
  getConnectionsOverview,
  rejectConnectionRequest,
  removeConnection,
  reportUser,
} from '../features/connections/connectionService'
import { ReportUserDialog } from '../features/connections/ReportUserDialog'
import { useToast } from '../features/notifications/ToastProvider'
import { cn } from '../utils/cn'

type ConnectionsTab = 'received' | 'sent' | 'connected'

export function ConnectionsPage() {
  const { user, profile } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [tab, setTab] = useState<ConnectionsTab>('received')
  const [reportTarget, setReportTarget] = useState<{
    userId: string
    displayName: string
    eventId: string
  } | null>(null)

  const {
    data: items = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['connections', user?.id],
    queryFn: getConnectionsOverview,
    enabled: Boolean(user?.id),
  })

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['connections', user?.id] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard', user?.id] }),
      queryClient.invalidateQueries({ queryKey: ['recommendations'] }),
    ])
  }

  const acceptMutation = useMutation({
    mutationFn: acceptConnectionRequest,
    onSuccess: async () => {
      await invalidate()
      notify({
        variant: 'success',
        title: 'Connection accepted',
        description: 'You are now connected for this event.',
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to accept request',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const rejectMutation = useMutation({
    mutationFn: rejectConnectionRequest,
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'info', title: 'Request rejected' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to reject request',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const cancelMutation = useMutation({
    mutationFn: cancelConnectionRequest,
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'info', title: 'Connection request cancelled' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to cancel request',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const removeMutation = useMutation({
    mutationFn: removeConnection,
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'info', title: 'Connection removed' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to disconnect',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const blockMutation = useMutation({
    mutationFn: ({ targetId }: { targetId: string; displayName: string }) => blockUser(targetId),
    onSuccess: async (_data, vars) => {
      await invalidate()
      notify({
        variant: 'info',
        title: `${vars.displayName} blocked`,
        description: 'They can no longer view or send requests to you.',
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to block user',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const messageMutation = useMutation({
    mutationFn: ({ eventId, peerId }: { eventId: string; peerId: string }) =>
      getOrCreateDirectConversation(eventId, peerId),
    onSuccess: (conversationId) => {
      navigate(`/chat/${conversationId}`)
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to open chat',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const { received, sent, connected, pendingReceivedCount } = useMemo(() => {
    const uid = user?.id
    const rec = items.filter((item) => item.receiver_id === uid && item.status !== 'accepted')
    const snt = items.filter((item) => item.sender_id === uid && item.status !== 'accepted')
    const con = items.filter((item) => item.status === 'accepted')
    const pendingCount = rec.filter((item) => item.status === 'pending').length
    return { received: rec, sent: snt, connected: con, pendingReceivedCount: pendingCount }
  }, [items, user?.id])

  const isBusy =
    acceptMutation.isPending ||
    rejectMutation.isPending ||
    cancelMutation.isPending ||
    removeMutation.isPending ||
    blockMutation.isPending ||
    messageMutation.isPending

  const activeList = tab === 'received' ? received : tab === 'sent' ? sent : connected

  const handleReportSubmit = async (values: ReportUserFormValues) => {
    if (!user || !reportTarget) return
    try {
      await reportUser(user.id, reportTarget.userId, reportTarget.eventId, values)
      notify({
        variant: 'success',
        title: 'Report submitted',
        description: 'Thank you for helping keep GATHR safe.',
      })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to submit report',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Connections"
        description="All connections are event-scoped and consent-based. Accepting a connection never adds anyone to a group automatically."
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Connection sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'received'}
          onClick={() => setTab('received')}
          className={cn(
            'inline-flex items-center gap-2 rounded-[var(--gathr-radius-md)] border px-4 py-2 text-sm font-medium transition-colors cursor-pointer',
            tab === 'received'
              ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
              : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
          )}
        >
          <Inbox className="h-4 w-4" />
          <span>Received</span>
          {pendingReceivedCount > 0 && <Badge variant="accent">{pendingReceivedCount}</Badge>}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sent'}
          onClick={() => setTab('sent')}
          className={cn(
            'inline-flex items-center gap-2 rounded-[var(--gathr-radius-md)] border px-4 py-2 text-sm font-medium transition-colors cursor-pointer',
            tab === 'sent'
              ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
              : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
          )}
        >
          <Send className="h-4 w-4" />
          <span>Sent ({sent.length})</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'connected'}
          onClick={() => setTab('connected')}
          className={cn(
            'inline-flex items-center gap-2 rounded-[var(--gathr-radius-md)] border px-4 py-2 text-sm font-medium transition-colors cursor-pointer',
            tab === 'connected'
              ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
              : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
          )}
        >
          <UserCheck className="h-4 w-4" />
          <span>Connected ({connected.length})</span>
        </button>
      </div>

      {isError && (
        <div
          role="alert"
          className="gathr-card flex items-center justify-between gap-4 border-[#C3073F]/50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-[#FF6B93]" />
            <div>
              <p className="text-sm font-semibold text-white">Unable to load connections</p>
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

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : activeList.length === 0 ? (
        <EmptyState
          icon={<UserCheck className="h-6 w-6" />}
          title={
            tab === 'received'
              ? 'No received requests'
              : tab === 'sent'
                ? 'No sent requests'
                : 'No event connections yet'
          }
          description={
            tab === 'connected'
              ? 'When you accept a connection request—or someone accepts yours—they will appear here with their event context.'
              : 'Discover opted-in attendees at your joined events to start connecting willingly.'
          }
          action={
            <Link to="/discover">
              <Button variant="primary">Discover Attendees</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {activeList.map((item) => (
            <ConnectionRequestCard
              key={item.request_id}
              item={item}
              currentUserId={user?.id ?? ''}
              currentUserInterests={profile?.interests ?? []}
              isBusy={isBusy}
              onAccept={(id) => acceptMutation.mutate(id)}
              onReject={(id) => rejectMutation.mutate(id)}
              onCancel={(id) => cancelMutation.mutate(id)}
              onRemove={(id) => removeMutation.mutate(id)}
              onMessage={(eventId, peerId) => messageMutation.mutate({ eventId, peerId })}
              onBlock={(targetId, displayName) =>
                blockMutation.mutate({ targetId, displayName })
              }
              onReport={(userId, displayName, eventId) =>
                setReportTarget({ userId, displayName, eventId })
              }
            />
          ))}
        </div>
      )}

      <ReportUserDialog
        target={reportTarget}
        onClose={() => setReportTarget(null)}
        onSubmitReport={handleReportSubmit}
      />
    </div>
  )
}
