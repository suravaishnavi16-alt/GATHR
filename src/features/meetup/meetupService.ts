import { supabase } from '../../lib/supabase'
import type { MeetupPlanFormValues } from './meetupSchemas'
import type { MeetupPlan, MemberArrivalStatus } from './meetupTypes'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

export async function getGroupMeetupPlan(groupId: string): Promise<MeetupPlan | null> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_group_meetup_plan', {
    target_group_id: groupId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to load meetup plan.')
  }

  const rows = (data ?? []) as MeetupPlan[]
  return rows[0] ?? null
}

/**
 * Converts local date + time strings into UTC ISO timestamps for storage.
 */
function toUtcIso(dateStr: string, timeStr: string): string {
  const combined = new Date(`${dateStr}T${timeStr}`)
  if (Number.isNaN(combined.getTime())) {
    throw new Error('Invalid date or time provided.')
  }
  return combined.toISOString()
}

export async function upsertMeetupPlan(
  groupId: string,
  values: MeetupPlanFormValues,
): Promise<string> {
  const client = requireSupabase()

  const scheduledAtUtc = toUtcIso(values.meetingDate, values.meetingTime)
  const eventStartsAtUtc = values.eventStartTime
    ? toUtcIso(values.meetingDate, values.eventStartTime)
    : null

  const { data, error } = await client.rpc('upsert_meetup_plan', {
    target_group_id: groupId,
    plan_title: values.title,
    meeting_location: values.meetingLocation,
    scheduled_at_utc: scheduledAtUtc,
    event_starts_at_utc: eventStartsAtUtc,
    plan_instructions: values.instructions ?? '',
    map_url: values.externalMapUrl || null,
    next_status: values.status,
  })

  if (error) {
    throw new Error(error.message || 'Unable to save meetup plan.')
  }

  return data as string
}

export async function updateMemberArrivalStatus(
  groupId: string,
  status: MemberArrivalStatus,
): Promise<void> {
  const client = requireSupabase()

  const { error } = await client.rpc('update_member_arrival_status', {
    target_group_id: groupId,
    next_arrival_status: status,
  })

  if (error) {
    throw new Error(error.message || 'Unable to update arrival status.')
  }
}
