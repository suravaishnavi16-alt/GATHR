import { describe, expect, it } from 'vitest'
import { getNotificationTargetPath, type NotificationItem } from './notificationTypes'

const baseNotif: NotificationItem = {
  id: 'n1',
  user_id: 'u1',
  notification_type: 'system',
  title: 'Update',
  body: '',
  related_event_id: null,
  related_group_id: null,
  related_request_id: null,
  is_read: false,
  created_at: new Date().toISOString(),
}

describe('getNotificationTargetPath', () => {
  it('routes to group detail when related_group_id is present', () => {
    expect(
      getNotificationTargetPath({ ...baseNotif, related_group_id: 'grp-123' }),
    ).toBe('/groups/grp-123')
  })

  it('routes to event detail when related_event_id is present', () => {
    expect(
      getNotificationTargetPath({ ...baseNotif, related_event_id: 'evt-456' }),
    ).toBe('/events/evt-456')
  })

  it('routes connection notifications to /connections', () => {
    expect(
      getNotificationTargetPath({ ...baseNotif, notification_type: 'connection_request' }),
    ).toBe('/connections')
  })
})
