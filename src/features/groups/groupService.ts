import { supabase } from '../../lib/supabase'
import type { CreateGroupFormValues, UpdateGroupFormValues } from './groupSchemas'
import type { GroupMemberSummary, GroupOverviewItem } from './groupTypes'

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env.local file.',
    )
  }
  return supabase
}

export async function getEventGroups(eventId?: string): Promise<GroupOverviewItem[]> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_event_groups_overview', {
    target_event_id: eventId ?? null,
  })

  if (error) {
    throw new Error(error.message || 'Unable to load groups.')
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    ...(row as unknown as GroupOverviewItem),
    skills_needed: Array.isArray(row.skills_needed) ? (row.skills_needed as string[]) : [],
    accepted_count: Number(row.accepted_count ?? 0),
    meetup_confirmed_count: Number(row.meetup_confirmed_count ?? 0),
    arrived_count: Number(row.arrived_count ?? 0),
    vacancy_count: Number(row.vacancy_count ?? 0),
  }))
}

export async function getGroupById(groupId: string): Promise<GroupOverviewItem | null> {
  const all = await getEventGroups()
  return all.find((g) => g.group_id === groupId) ?? null
}

export async function getGroupMembers(groupId: string): Promise<GroupMemberSummary[]> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('get_group_members_summary', {
    target_group_id: groupId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to load group members.')
  }

  return (data ?? []) as GroupMemberSummary[]
}

export async function createEventGroup(values: CreateGroupFormValues): Promise<string> {
  const client = requireSupabase()
  const { data, error } = await client.rpc('create_event_group', {
    target_event_id: values.eventId,
    group_name: values.name,
    target_group_type: values.groupType,
    group_purpose: values.purpose,
    group_description: values.description ?? '',
    group_capacity: values.capacity,
    group_visibility: values.visibility,
    invited_user_ids: values.invitedUserIds ?? [],
    group_skills_needed: values.skillsNeeded ?? [],
  })

  if (error) {
    throw new Error(error.message || 'Unable to create group.')
  }

  return data as string
}

export async function requestToJoinGroup(groupId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('request_to_join_group', {
    target_group_id: groupId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to send join request.')
  }
}

export async function cancelGroupRequest(groupId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('cancel_group_request', {
    target_group_id: groupId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to cancel join request.')
  }
}

export async function reviewGroupRequest(
  groupId: string,
  targetUserId: string,
  decision: 'accepted' | 'rejected',
): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('review_group_member_request', {
    target_group_id: groupId,
    target_user_id: targetUserId,
    decision,
  })

  if (error) {
    throw new Error(error.message || 'Unable to review join request.')
  }
}

export async function respondToGroupInvite(
  groupId: string,
  decision: 'accepted' | 'rejected',
): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('respond_to_group_invite', {
    target_group_id: groupId,
    decision,
  })

  if (error) {
    throw new Error(error.message || 'Unable to respond to invitation.')
  }
}

export async function leaveGroup(groupId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('leave_group', {
    target_group_id: groupId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to leave group.')
  }
}

export async function removeGroupMember(groupId: string, targetUserId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('remove_group_member', {
    target_group_id: groupId,
    target_user_id: targetUserId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to remove member.')
  }
}

export async function inviteToGroup(groupId: string, targetUserId: string): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('invite_to_group', {
    target_group_id: groupId,
    target_user_id: targetUserId,
  })

  if (error) {
    throw new Error(error.message || 'Unable to invite attendee.')
  }
}

export async function updateGroupSettings(
  groupId: string,
  values: UpdateGroupFormValues,
): Promise<void> {
  const client = requireSupabase()
  const { error } = await client.rpc('update_group_settings', {
    target_group_id: groupId,
    next_name: values.name,
    next_purpose: values.purpose,
    next_description: values.description ?? '',
    next_visibility: values.visibility,
    next_status: values.status,
  })

  if (error) {
    throw new Error(error.message || 'Unable to update group.')
  }
}
