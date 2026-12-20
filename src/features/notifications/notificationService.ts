import { supabase } from '../../lib/supabase'
import type { NotificationItem } from './notificationTypes'

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }
  return supabase
}

export async function getUserNotifications(userId: string): Promise<NotificationItem[]> {
  const client = requireSupabase()

  const { data, error } = await client
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) {
    throw new Error(error.message || 'Unable to load notifications.')
  }

  return (data ?? []) as NotificationItem[]
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const client = requireSupabase()

  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)

  if (error) {
    throw new Error(error.message || 'Unable to mark notification as read.')
  }
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  const client = requireSupabase()

  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) {
    throw new Error(error.message || 'Unable to mark all notifications as read.')
  }
}
