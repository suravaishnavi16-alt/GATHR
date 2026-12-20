import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Bell, Check, CheckCheck } from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import {
  getUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../features/notifications/notificationService'
import {
  getNotificationTargetPath,
  type NotificationItem,
} from '../features/notifications/notificationTypes'
import { useToast } from '../features/notifications/ToastProvider'
import { cn } from '../utils/cn'
import { formatTimeAgo } from '../utils/date'

export function NotificationsPage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const {
    data: notifications = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => getUserNotifications(user!.id),
    enabled: Boolean(user?.id),
  })

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard', user?.id] }),
    ])
  }

  const markOneMutation = useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: invalidate,
  })

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsAsRead(user!.id),
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'success', title: 'All notifications marked as read' })
    },
  })

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const handleOpen = (item: NotificationItem) => {
    if (!item.is_read) {
      markOneMutation.mutate(item.id)
    }
    navigate(getNotificationTargetPath(item))
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Notifications"
        description="Stay updated on connection requests, group invitations, meetup plans, and arrivals."
        actions={
          unreadCount > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              isLoading={markAllMutation.isPending}
              leftIcon={<CheckCheck className="h-4 w-4" />}
              onClick={() => markAllMutation.mutate()}
            >
              Mark All as Read ({unreadCount})
            </Button>
          ) : undefined
        }
      />

      {isError && (
        <div
          role="alert"
          className="gathr-card flex items-center justify-between gap-4 border-[#C3073F]/50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-[#FF6B93]" />
            <div>
              <p className="text-sm font-semibold text-white">Unable to load notifications</p>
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
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications"
          description="You are all caught up. Updates about your events, connections, and groups will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((item) => (
            <div
              key={item.id}
              className={cn(
                'gathr-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center',
                !item.is_read && 'border-[#C3073F]/45 bg-[#6F2232]/15',
              )}
            >
              <button
                type="button"
                onClick={() => handleOpen(item)}
                className="flex items-start gap-3 text-left flex-1 cursor-pointer"
              >
                <span
                  className={cn(
                    'mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full',
                    item.is_read ? 'bg-white/15' : 'bg-[#C3073F]',
                  )}
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    {!item.is_read && <Badge variant="accent">Unread</Badge>}
                    <span className="text-xs text-[var(--gathr-text-muted)]">
                      {formatTimeAgo(item.created_at)}
                    </span>
                  </div>
                  {item.body && (
                    <p className="text-xs text-[var(--gathr-text-secondary)]">{item.body}</p>
                  )}
                </div>
              </button>

              <div className="flex items-center gap-2">
                {!item.is_read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Check className="h-3.5 w-3.5" />}
                    onClick={() => markOneMutation.mutate(item.id)}
                  >
                    Mark read
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => handleOpen(item)}>
                  Open
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
