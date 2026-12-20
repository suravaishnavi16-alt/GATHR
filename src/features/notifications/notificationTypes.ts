export type NotificationType =
  | 'connection_request'
  | 'connection_decision'
  | 'group_request'
  | 'group_decision'
  | 'meetup_plan'
  | 'meetup_reminder'
  | 'arrival_update'
  | 'experience_interaction'
  | 'achievement_verification'
  | 'new_message'
  | 'system'

export interface NotificationItem {
  id: string
  user_id: string
  notification_type: NotificationType
  title: string
  body: string
  related_event_id: string | null
  related_group_id: string | null
  related_request_id: string | null
  is_read: boolean
  created_at: string
}

export function getNotificationTargetPath(item: NotificationItem): string {
  if (item.notification_type === 'new_message') return '/chat'
  if (item.related_group_id) return `/groups/${item.related_group_id}`
  if (item.related_event_id) return `/events/${item.related_event_id}`

  switch (item.notification_type) {
    case 'connection_request':
    case 'connection_decision':
      return '/connections'
    case 'group_request':
    case 'group_decision':
    case 'meetup_plan':
    case 'meetup_reminder':
    case 'arrival_update':
      return '/groups'
    case 'experience_interaction':
      return '/experiences'
    case 'achievement_verification':
      return '/portfolio'
    default: {
      const lower = item.title.toLowerCase()
      if (lower.includes('connection')) return '/connections'
      if (lower.includes('group') || lower.includes('meetup') || lower.includes('arrived') || lower.includes('way')) {
        return '/groups'
      }
      if (lower.includes('feedback') || lower.includes('experience')) return '/portfolio'
      return '/dashboard'
    }
  }
}
