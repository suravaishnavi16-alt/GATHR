import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Plus, Search, Users } from 'lucide-react'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { Button } from '../components/ui/Button'
import { Skeleton } from '../components/ui/Skeleton'
import { useAuth } from '../features/auth/useAuth'
import { getConnectionsOverview } from '../features/connections/connectionService'
import { getDashboardData } from '../features/dashboard/dashboardService'
import { CreateGroupDialog } from '../features/groups/CreateGroupDialog'
import { GroupCard } from '../features/groups/GroupCard'
import type { CreateGroupFormValues } from '../features/groups/groupSchemas'
import {
  createEventGroup,
  getEventGroups,
  respondToGroupInvite,
} from '../features/groups/groupService'
import { GROUP_TYPES, type GroupType } from '../features/groups/groupTypes'
import { useToast } from '../features/notifications/ToastProvider'
import { cn } from '../utils/cn'

export function GroupsPage() {
  const { user } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [selectedEventId, setSelectedEventId] = useState<string>('all')
  const [selectedType, setSelectedType] = useState<GroupType | 'all'>('all')
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  const { data: dashboardData, isLoading: isJoinedLoading } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => getDashboardData(user!.id),
    enabled: Boolean(user?.id),
  })

  const { data: connections = [] } = useQuery({
    queryKey: ['connections', user?.id],
    queryFn: getConnectionsOverview,
    enabled: Boolean(user?.id),
  })

  const {
    data: groups = [],
    isLoading: isGroupsLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['groups', selectedEventId, user?.id],
    queryFn: () => getEventGroups(selectedEventId === 'all' ? undefined : selectedEventId),
    enabled: Boolean(user?.id),
  })

  const joinedEvents = useMemo(
    () => (dashboardData?.joinedEvents ?? []).map((item) => item.event),
    [dashboardData],
  )

  const pendingInvites = useMemo(
    () => groups.filter((g) => g.my_status === 'pending' && g.my_origin === 'invite'),
    [groups],
  )

  const filteredGroups = useMemo(() => {
    const term = search.trim().toLowerCase()
    return groups.filter((g) => {
      if (selectedType !== 'all' && g.group_type !== selectedType) return false
      if (!term) return true
      return (
        g.name.toLowerCase().includes(term) ||
        g.purpose.toLowerCase().includes(term) ||
        g.event_title.toLowerCase().includes(term)
      )
    })
  }, [groups, selectedType, search])

  const inviteMutation = useMutation({
    mutationFn: ({ groupId, decision }: { groupId: string; decision: 'accepted' | 'rejected' }) =>
      respondToGroupInvite(groupId, decision),
    onSuccess: async (_data, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['groups'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard', user?.id] }),
      ])
      notify({
        variant: vars.decision === 'accepted' ? 'success' : 'info',
        title: vars.decision === 'accepted' ? 'Invitation accepted' : 'Invitation declined',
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

  const handleCreateGroup = async (values: CreateGroupFormValues) => {
    try {
      const groupId = await createEventGroup(values)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['groups'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard', user?.id] }),
      ])
      notify({
        variant: 'success',
        title: 'Group created',
        description: 'You are now the group owner.',
      })
      navigate(`/groups/${groupId}`)
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Could not create group',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
      throw err
    }
  }

  if (isJoinedLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-28 w-full" />
      </div>
    )
  }

  if (joinedEvents.length === 0) {
    return (
      <EmptyState
        icon={<Users className="h-6 w-6" />}
        title="Join an event to form or browse groups"
        description="GATHR groups are always purpose-based and scoped to an event. Join an event first to create or request to join a circle."
        action={
          <Link to="/events">
            <Button variant="primary">Explore Events</Button>
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Purpose-Based Groups"
        description="Form small, intentional circles around shared event goals. Group membership is always separate from personal connections."
        actions={
          <Button
            variant="primary"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setCreateOpen(true)}
          >
            Create Group
          </Button>
        }
      />

      {/* Pending Group Invitations */}
      {pendingInvites.length > 0 && (
        <section className="gathr-card-accent p-5 space-y-3">
          <h2 className="text-sm font-semibold text-white">Pending Group Invitations</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {pendingInvites.map((invite) => (
              <div
                key={invite.group_id}
                className="flex flex-col justify-between gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{invite.name}</p>
                  <p className="text-xs text-[var(--gathr-text-secondary)]">
                    {invite.event_title} · {invite.group_type}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={inviteMutation.isPending}
                    onClick={() =>
                      inviteMutation.mutate({ groupId: invite.group_id, decision: 'accepted' })
                    }
                  >
                    Accept
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={inviteMutation.isPending}
                    onClick={() =>
                      inviteMutation.mutate({ groupId: invite.group_id, decision: 'rejected' })
                    }
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filters */}
      <section className="gathr-card p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              aria-label="Filter groups by event"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            >
              <option value="all">All joined events</option>
              {joinedEvents.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          <div className="relative md:col-span-7">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--gathr-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search groups by name or purpose..."
              aria-label="Search groups"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] pl-9 pr-3.5 text-sm text-white placeholder:text-[var(--gathr-text-muted)] focus:border-[#C3073F]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedType('all')}
            className={cn(
              'rounded-[var(--gathr-radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
              selectedType === 'all'
                ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
            )}
          >
            All Types
          </button>
          {GROUP_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={cn(
                'rounded-[var(--gathr-radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                selectedType === type
                  ? 'border-[#C3073F] bg-[#6F2232]/45 text-white'
                  : 'border-[var(--gathr-border)] bg-[#1F1F23] text-[var(--gathr-text-secondary)] hover:text-white',
              )}
            >
              {type}
            </button>
          ))}
        </div>
      </section>

      {isError && (
        <div
          role="alert"
          className="gathr-card flex items-center justify-between gap-4 border-[#C3073F]/50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 text-[#FF6B93]" />
            <div>
              <p className="text-sm font-semibold text-white">Unable to load groups</p>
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

      {isGroupsLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : filteredGroups.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No groups found"
          description="Be the first to start a purpose-based circle for your joined event."
          action={
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              Create Group
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGroups.map((group) => (
            <GroupCard key={group.group_id} group={group} />
          ))}
        </div>
      )}

      <CreateGroupDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        joinedEvents={joinedEvents}
        acceptedConnections={connections}
        defaultEventId={selectedEventId !== 'all' ? selectedEventId : undefined}
        onCreateGroup={handleCreateGroup}
      />
    </div>
  )
}
