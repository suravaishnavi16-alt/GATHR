import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  Crown,
  Globe,
  Lock,
  LogOut,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { Avatar } from '../components/ui/Avatar'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import { getConnectionsOverview } from '../features/connections/connectionService'
import { GroupReadinessCard } from '../features/groups/GroupReadinessCard'
import { MeetupSection } from '../features/meetup/MeetupSection'
import { updateGroupSchema, type UpdateGroupFormValues } from '../features/groups/groupSchemas'
import {
  cancelGroupRequest,
  getGroupById,
  getGroupMembers,
  inviteToGroup,
  leaveGroup,
  removeGroupMember,
  requestToJoinGroup,
  respondToGroupInvite,
  reviewGroupRequest,
  updateGroupSettings,
} from '../features/groups/groupService'
import { useToast } from '../features/notifications/ToastProvider'
import { cn } from '../utils/cn'

export function GroupDetailPage() {
  const { groupId } = useParams<{ groupId: string }>()
  const { user } = useAuth()
  const { notify } = useToast()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)

  const {
    data: group,
    isLoading: isGroupLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['group', groupId],
    queryFn: () => getGroupById(groupId!),
    enabled: Boolean(groupId),
  })

  const { data: members = [], isLoading: isMembersLoading } = useQuery({
    queryKey: ['group-members', groupId],
    queryFn: () => getGroupMembers(groupId!),
    enabled: Boolean(groupId),
  })

  const { data: connections = [] } = useQuery({
    queryKey: ['connections', user?.id],
    queryFn: getConnectionsOverview,
    enabled: Boolean(user?.id && group?.created_by === user?.id),
  })

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['group', groupId] }),
      queryClient.invalidateQueries({ queryKey: ['group-members', groupId] }),
      queryClient.invalidateQueries({ queryKey: ['groups'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard', user?.id] }),
    ])
  }

  const requestJoinMutation = useMutation({
    mutationFn: () => requestToJoinGroup(groupId!),
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'success', title: 'Join request sent' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to request',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const cancelMutation = useMutation({
    mutationFn: () => cancelGroupRequest(groupId!),
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'info', title: 'Join request cancelled' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to cancel',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const inviteResponseMutation = useMutation({
    mutationFn: (decision: 'accepted' | 'rejected') => respondToGroupInvite(groupId!, decision),
    onSuccess: async (_d, decision) => {
      await invalidate()
      notify({
        variant: decision === 'accepted' ? 'success' : 'info',
        title: decision === 'accepted' ? 'Joined group' : 'Invitation declined',
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to respond',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const leaveMutation = useMutation({
    mutationFn: () => leaveGroup(groupId!),
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'info', title: 'You left the group' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to leave group',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const reviewMutation = useMutation({
    mutationFn: ({ targetUserId, decision }: { targetUserId: string; decision: 'accepted' | 'rejected' }) =>
      reviewGroupRequest(groupId!, targetUserId, decision),
    onSuccess: async (_d, vars) => {
      await invalidate()
      notify({
        variant: vars.decision === 'accepted' ? 'success' : 'info',
        title: vars.decision === 'accepted' ? 'Member accepted' : 'Request rejected',
      })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const removeMutation = useMutation({
    mutationFn: (targetUserId: string) => removeGroupMember(groupId!, targetUserId),
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'info', title: 'Member removed' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to remove member',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const inviteConnectionMutation = useMutation({
    mutationFn: (targetUserId: string) => inviteToGroup(groupId!, targetUserId),
    onSuccess: async () => {
      await invalidate()
      notify({ variant: 'success', title: 'Invitation sent' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to invite',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateGroupFormValues>({
    resolver: zodResolver(updateGroupSchema),
    values: group
      ? {
          name: group.name,
          purpose: group.purpose,
          description: group.description,
          visibility: group.visibility,
          status: group.status,
        }
      : undefined,
  })

  const onUpdateSubmit = async (values: UpdateGroupFormValues) => {
    try {
      await updateGroupSettings(groupId!, values)
      await invalidate()
      setEditing(false)
      notify({ variant: 'success', title: 'Group settings updated' })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to update group',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    }
  }

  const acceptedMembers = useMemo(
    () => members.filter((m) => m.status === 'accepted'),
    [members],
  )
  const pendingRequests = useMemo(
    () => members.filter((m) => m.status === 'pending' && m.origin === 'request'),
    [members],
  )

  const invitableConnections = useMemo(() => {
    if (!group) return []
    const existingIds = new Set(
      members
        .filter((m) => m.status === 'accepted' || m.status === 'pending')
        .map((m) => m.user_id),
    )
    return connections.filter(
      (c) => c.status === 'accepted' && c.event_id === group.event_id && !existingIds.has(c.peer_id),
    )
  }, [connections, group, members])

  if (isGroupLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="gathr-card border-[#C3073F]/50 p-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-[#FF6B93]" />
          <div>
            <p className="text-sm font-semibold text-white">Unable to load group</p>
            <p className="text-xs text-[var(--gathr-text-secondary)]">
              {error instanceof Error ? error.message : 'Please try again.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (!group) {
    return (
      <EmptyState
        icon={<Users className="h-6 w-6" />}
        title="Group not found"
        description="This group may be invite-only, closed, or you have not joined its event."
        action={
          <Link to="/groups">
            <Button variant="secondary">Back to Groups</Button>
          </Link>
        }
      />
    )
  }

  const isOwner = group.created_by === user?.id

  return (
    <div className="space-y-8">
      <Link
        to="/groups"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--gathr-text-secondary)] hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Groups
      </Link>

      {/* Group Header */}
      <section className="gathr-card-accent p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="wine">{group.group_type}</Badge>
              <Badge variant={group.visibility === 'public' ? 'neutral' : 'accent'}>
                {group.visibility === 'public' ? (
                  <>
                    <Globe className="h-3 w-3" />
                    Public
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" />
                    Invite-Only
                  </>
                )}
              </Badge>
              <Badge variant={group.status === 'open' ? 'success' : 'warning'}>
                {group.status === 'open' ? 'Open' : 'Closed'}
              </Badge>
            </div>
            <h1 className="font-[var(--gathr-font-display)] text-2xl font-bold text-white sm:text-3xl">
              {group.name}
            </h1>
            <p className="flex items-center gap-1.5 text-xs text-[var(--gathr-text-secondary)]">
              <Calendar className="h-3.5 w-3.5 text-[#FF6B93]" />
              Event:{' '}
              <Link to={`/events/${group.event_id}`} className="text-white hover:underline">
                {group.event_title}
              </Link>
            </p>
          </div>

          {/* Membership Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {isOwner && (
              <Button variant="outline" size="sm" onClick={() => setEditing((prev) => !prev)}>
                {editing ? 'Cancel Edit' : 'Manage Settings'}
              </Button>
            )}

            {!isOwner && group.my_status === 'accepted' && (
              <Button
                variant="secondary"
                size="sm"
                isLoading={leaveMutation.isPending}
                leftIcon={<LogOut className="h-4 w-4" />}
                onClick={() => leaveMutation.mutate()}
              >
                Leave Group
              </Button>
            )}

            {!isOwner && group.my_status === 'pending' && group.my_origin === 'request' && (
              <Button
                variant="secondary"
                size="sm"
                isLoading={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
              >
                Cancel Request
              </Button>
            )}

            {!isOwner && group.my_status === 'pending' && group.my_origin === 'invite' && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={inviteResponseMutation.isPending}
                  onClick={() => inviteResponseMutation.mutate('accepted')}
                >
                  Accept Invitation
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  isLoading={inviteResponseMutation.isPending}
                  onClick={() => inviteResponseMutation.mutate('rejected')}
                >
                  Decline
                </Button>
              </>
            )}

            {!isOwner &&
              (!group.my_status ||
                ['rejected', 'left', 'removed', 'cancelled'].includes(group.my_status)) &&
              group.visibility === 'public' &&
              group.status === 'open' &&
              group.vacancy_count > 0 && (
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={requestJoinMutation.isPending}
                  leftIcon={<UserPlus className="h-4 w-4" />}
                  onClick={() => requestJoinMutation.mutate()}
                >
                  Request to Join
                </Button>
              )}
          </div>
        </div>

        <div className="space-y-1.5 border-t border-[var(--gathr-border)] pt-4">
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--gathr-text-muted)]">
            Shared Event Purpose
          </p>
          <p className="text-sm font-medium text-white">{group.purpose}</p>
          {group.description && (
            <p className="pt-1 text-sm text-[var(--gathr-text-secondary)]">{group.description}</p>
          )}
          {group.skills_needed.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              <span className="text-xs text-[var(--gathr-text-muted)]">Skills needed:</span>
              {group.skills_needed.map((skill) => (
                <Badge key={skill} variant="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Owner Settings Form */}
      {isOwner && editing && (
        <section className="gathr-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Update Group Settings</h2>
          <form onSubmit={handleSubmit(onUpdateSubmit)} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Group name"
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Purpose"
                error={errors.purpose?.message}
                {...register('purpose')}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-desc" className="text-sm font-medium text-white">
                Description
              </label>
              <textarea
                id="edit-desc"
                rows={2}
                className={cn(
                  'w-full rounded-[var(--gathr-radius-md)] border bg-[#1F1F23] p-3 text-sm text-white',
                  errors.description ? 'border-[#C3073F]' : 'border-[var(--gathr-border-strong)]',
                )}
                {...register('description')}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-vis" className="text-sm font-medium text-white">
                  Visibility
                </label>
                <select
                  id="edit-vis"
                  className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white"
                  {...register('visibility')}
                >
                  <option value="public">Public</option>
                  <option value="invite_only">Invite-Only</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-status" className="text-sm font-medium text-white">
                  Group status
                </label>
                <select
                  id="edit-status"
                  className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white"
                  {...register('status')}
                >
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
                Save Changes
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Group Readiness */}
      <GroupReadinessCard
        acceptedCount={group.accepted_count}
        capacity={group.max_members}
        meetupConfirmedCount={group.meetup_confirmed_count}
        arrivedCount={group.arrived_count}
        vacancyCount={group.vacancy_count}
      />

      {/* Meetup Plan & Self-Reported Arrival Coordination */}
      <MeetupSection
        groupId={group.group_id}
        currentUserId={user?.id ?? ''}
        isOwner={isOwner}
        isAcceptedMember={group.my_status === 'accepted'}
        acceptedMembers={acceptedMembers}
      />

      {/* Owner: Pending Join Requests & Invite Connections */}
      {isOwner && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="gathr-card p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">
              Pending Join Requests ({pendingRequests.length})
            </h2>
            {pendingRequests.length === 0 ? (
              <p className="text-xs text-[var(--gathr-text-muted)]">
                No pending join requests right now.
              </p>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((req) => (
                  <div
                    key={req.member_id}
                    className="flex items-center justify-between gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={req.display_name} src={req.avatar_url} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {req.display_name}
                        </p>
                        {req.organization && (
                          <p className="truncate text-xs text-[var(--gathr-text-muted)]">
                            {req.organization}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={reviewMutation.isPending}
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                        onClick={() =>
                          reviewMutation.mutate({
                            targetUserId: req.user_id,
                            decision: 'accepted',
                          })
                        }
                      >
                        Accept
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={reviewMutation.isPending}
                        leftIcon={<X className="h-3.5 w-3.5" />}
                        onClick={() =>
                          reviewMutation.mutate({
                            targetUserId: req.user_id,
                            decision: 'rejected',
                          })
                        }
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="gathr-card p-6 space-y-4">
            <h2 className="text-base font-semibold text-white">Invite Event Connections</h2>
            {invitableConnections.length === 0 ? (
              <p className="text-xs text-[var(--gathr-text-muted)]">
                No eligible event connections left to invite.
              </p>
            ) : (
              <div className="space-y-3">
                {invitableConnections.map((conn) => (
                  <div
                    key={conn.peer_id}
                    className="flex items-center justify-between gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={conn.peer_display_name} src={conn.peer_avatar_url} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {conn.peer_display_name}
                        </p>
                        {conn.peer_organization && (
                          <p className="truncate text-xs text-[var(--gathr-text-muted)]">
                            {conn.peer_organization}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={inviteConnectionMutation.isPending}
                      leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                      onClick={() => inviteConnectionMutation.mutate(conn.peer_id)}
                    >
                      Invite
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Accepted Members List */}
      <section className="gathr-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-white">
          Group Members ({acceptedMembers.length} / {group.max_members})
        </h2>

        {isMembersLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : acceptedMembers.length === 0 ? (
          <p className="text-xs text-[var(--gathr-text-muted)]">No accepted members yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {acceptedMembers.map((member) => (
              <div
                key={member.member_id}
                className="flex items-center justify-between gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={member.display_name} src={member.avatar_url} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-white">
                        {member.display_name}
                      </p>
                      {member.role === 'owner' && (
                        <Badge variant="wine">
                          <Crown className="h-3 w-3" />
                          Owner
                        </Badge>
                      )}
                    </div>
                    {member.organization && (
                      <p className="truncate text-xs text-[var(--gathr-text-muted)]">
                        {member.organization}
                      </p>
                    )}
                  </div>
                </div>

                {isOwner && member.role !== 'owner' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={removeMutation.isPending}
                    leftIcon={<UserMinus className="h-3.5 w-3.5 text-[#FF6B93]" />}
                    onClick={() => removeMutation.mutate(member.user_id)}
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
