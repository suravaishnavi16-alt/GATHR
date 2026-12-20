import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { cn } from '../../utils/cn'
import { formatTimeAgo } from '../../utils/date'
import {
  getUserNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from './notificationService'
import { getNotificationTargetPath, type NotificationItem } from './notificationTypes'

interface NotificationBellProps {
  userId: string
}

export function NotificationBell({ userId }: NotificationBellProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', userId],
    queryFn: () => getUserNotifications(userId),
    enabled: Boolean(userId),
  })

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const markOneMutation = useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard', userId] }),
      ])
    },
  })

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsAsRead(userId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications', userId] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard', userId] }),
      ])
    },
  })

  const handleNotificationClick = (item: NotificationItem) => {
    if (!item.is_read) {
      markOneMutation.mutate(item.id)
    }
    setOpen(false)
    navigate(getNotificationTargetPath(item))
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[var(--gathr-bg-elevated)] text-[var(--gathr-text-secondary)] hover:border-white/25 hover:text-white cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--gathr-crimson)] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="gathr-card fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 overflow-hidden shadow-[var(--gathr-shadow-md)] z-50">
          <div className="flex items-center justify-between border-b border-[var(--gathr-border)] px-4 py-3">
            <span className="text-sm font-semibold text-white">Notifications</span>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllMutation.mutate()}
                  className="inline-flex items-center gap-1 text-xs text-[#FF85A6] hover:underline cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[var(--gathr-border)]">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--gathr-text-muted)]">
                No notifications yet.
              </div>
            ) : (
              notifications.slice(0, 8).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNotificationClick(item)}
                  className={cn(
                    'flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-white/5 cursor-pointer',
                    !item.is_read && 'bg-[#6F2232]/15',
                  )}
                >
                  <span
                    className={cn(
                      'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                      item.is_read ? 'bg-transparent' : 'bg-[#C3073F]',
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-white">{item.title}</p>
                      <span className="shrink-0 text-[10px] text-[var(--gathr-text-muted)]">
                        {formatTimeAgo(item.created_at)}
                      </span>
                    </div>
                    {item.body && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-[var(--gathr-text-secondary)]">
                        {item.body}
                      </p>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-[var(--gathr-border)] bg-[#1F1F23] px-4 py-2.5 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-[#FF85A6] hover:underline"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
