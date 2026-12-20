import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
  Ban,
  Bell,
  Calendar,
  KeyRound,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react'
import { PageHeader } from '../components/common/PageHeader'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { PasswordInput } from '../components/ui/PasswordInput'
import { Skeleton } from '../components/ui/Skeleton'
import { updateUserPassword } from '../features/auth/authService'
import { useAuth } from '../features/auth/useAuth'
import { getDashboardData } from '../features/dashboard/dashboardService'
import { useToast } from '../features/notifications/ToastProvider'
import type { UserProfile } from '../features/profile/profileSchema'
import {
  changePasswordSchema,
  getBlockedUsers,
  privacySettingsSchema,
  requestAccountDeletion,
  unblockUser,
  updateJoinedEventDiscoverability,
  updatePrivacyAndNotificationSettings,
  type ChangePasswordFormValues,
  type PrivacySettingsFormValues,
} from '../features/settings/settingsService'

export function SettingsPage() {
  const { user, profile, setProfileState, refreshProfile, logout } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteReason, setDeleteReason] = useState('')
  const [isRequestingDelete, setIsRequestingDelete] = useState(false)

  const { data: dashboardData, isLoading: isEventsLoading } = useQuery({
    queryKey: ['dashboard', user?.id],
    queryFn: () => getDashboardData(user!.id),
    enabled: Boolean(user?.id),
  })

  const { data: blockedUsers = [], isLoading: isBlocksLoading } = useQuery({
    queryKey: ['blocked-users', user?.id],
    queryFn: getBlockedUsers,
    enabled: Boolean(user?.id),
  })

  const privacyForm = useForm<PrivacySettingsFormValues>({
    resolver: zodResolver(privacySettingsSchema),
    values: {
      profileVisibility: profile?.profile_visibility ?? 'private',
      defaultEventDiscoverable: profile?.default_event_discoverable ?? false,
      acceptsConnectionRequests: profile?.accepts_connection_requests ?? true,
      acceptsGroupRequests: profile?.accepts_group_requests ?? true,
      defaultExperienceVisibility: profile?.default_experience_visibility ?? 'private',
      achievementVisibility: profile?.achievement_visibility ?? 'private',
      notifyConnections: profile?.notify_connections ?? true,
      notifyGroups: profile?.notify_groups ?? true,
      notifyMeetups: profile?.notify_meetups ?? true,
      notifyExperiences: profile?.notify_experiences ?? true,
    },
  })

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  })

  const onSavePrivacy = async (values: PrivacySettingsFormValues) => {
    if (!user) return
    try {
      const updated = await updatePrivacyAndNotificationSettings(user.id, values)
      setProfileState(updated as UserProfile)
      await queryClient.invalidateQueries({ queryKey: ['recommendations'] })
      notify({
        variant: 'success',
        title: 'Privacy & notification settings saved',
        description: 'Enforced immediately across discovery and requests.',
      })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to save settings',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    }
  }

  const eventDiscoverMutation = useMutation({
    mutationFn: ({ eventId, next }: { eventId: string; next: boolean }) =>
      updateJoinedEventDiscoverability(eventId, user!.id, next),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['dashboard', user?.id] }),
        queryClient.invalidateQueries({ queryKey: ['recommendations'] }),
      ])
      notify({ variant: 'success', title: 'Event discoverability updated' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to update event visibility',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const unblockMutation = useMutation({
    mutationFn: unblockUser,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['blocked-users', user?.id] }),
        queryClient.invalidateQueries({ queryKey: ['recommendations'] }),
      ])
      notify({ variant: 'info', title: 'User unblocked' })
    },
    onError: (err) => {
      notify({
        variant: 'error',
        title: 'Unable to unblock user',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    },
  })

  const onChangePassword = async (values: ChangePasswordFormValues) => {
    try {
      await updateUserPassword(values.password)
      passwordForm.reset()
      notify({ variant: 'success', title: 'Password updated successfully' })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to update password',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    }
  }

  const handleConfirmAccountDeletion = async () => {
    setIsRequestingDelete(true)
    try {
      await requestAccountDeletion(deleteReason)
      await refreshProfile()
      setDeleteDialogOpen(false)
      notify({
        variant: 'info',
        title: 'Account deletion requested',
        description: 'Your profile and event visibility have been immediately set to private.',
      })
    } catch (err) {
      notify({
        variant: 'error',
        title: 'Unable to submit deletion request',
        description: err instanceof Error ? err.message : 'Please try again.',
      })
    } finally {
      setIsRequestingDelete(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  const joinedEvents = dashboardData?.joinedEvents ?? []

  return (
    <div className="space-y-8">
      <PageHeader
        title="Privacy & Account Settings"
        description="Manage how you appear in event discovery, who can reach you, and your account preferences. All settings are enforced in PostgreSQL."
        actions={
          <Link to="/profile">
            <Button variant="outline" size="sm" leftIcon={<UserCog className="h-4 w-4" />}>
              Edit Full Profile
            </Button>
          </Link>
        }
      />

      {/* Privacy & Notification Preferences Form */}
      <form onSubmit={privacyForm.handleSubmit(onSavePrivacy)} className="space-y-6">
        <section className="gathr-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#FF6B93]" />
            <h2 className="text-lg font-semibold text-white">Privacy &amp; Visibility</h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="set-prof-vis" className="text-xs font-medium text-white">
                Profile discoverability
              </label>
              <select
                id="set-prof-vis"
                className="h-10 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white"
                {...privacyForm.register('profileVisibility')}
              >
                <option value="private">Private</option>
                <option value="connections_only">Connections only</option>
                <option value="event_opt_in">Event-scoped opt-in</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="set-exp-vis" className="text-xs font-medium text-white">
                Default experience visibility
              </label>
              <select
                id="set-exp-vis"
                className="h-10 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white"
                {...privacyForm.register('defaultExperienceVisibility')}
              >
                <option value="private">Private</option>
                <option value="event_participants">Event participants</option>
                <option value="accepted_connections">Accepted connections</option>
                <option value="public">Public (opt-in)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="set-ach-vis" className="text-xs font-medium text-white">
                Achievement visibility
              </label>
              <select
                id="set-ach-vis"
                className="h-10 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white"
                {...privacyForm.register('achievementVisibility')}
              >
                <option value="private">Private</option>
                <option value="connections_only">Connections only</option>
                <option value="event_opt_in">Event opt-in</option>
              </select>
            </div>
          </div>

          <div className="space-y-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-4 text-sm">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[#C3073F]"
                {...privacyForm.register('defaultEventDiscoverable')}
              />
              <div>
                <span className="font-medium text-white">
                  Default to discoverable when joining new events
                </span>
                <p className="text-xs text-[var(--gathr-text-muted)]">
                  Keep unchecked to stay private at every new event until you opt in.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[#C3073F]"
                {...privacyForm.register('acceptsConnectionRequests')}
              />
              <div>
                <span className="font-medium text-white">Allow connection requests</span>
                <p className="text-xs text-[var(--gathr-text-muted)]">
                  Let opted-in attendees from shared events send you 1-to-1 connection requests.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[#C3073F]"
                {...privacyForm.register('acceptsGroupRequests')}
              />
              <div>
                <span className="font-medium text-white">Allow group invitations</span>
                <p className="text-xs text-[var(--gathr-text-muted)]">
                  Separate from connections—let event group owners invite you.
                </p>
              </div>
            </label>
          </div>
        </section>

        {/* Notification Preferences */}
        <section className="gathr-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#FF6B93]" />
            <h2 className="text-lg font-semibold text-white">Notification Preferences</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#C3073F]"
                {...privacyForm.register('notifyConnections')}
              />
              <span>Connection requests &amp; decisions</span>
            </label>

            <label className="flex items-center gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#C3073F]"
                {...privacyForm.register('notifyGroups')}
              />
              <span>Group requests &amp; invitations</span>
            </label>

            <label className="flex items-center gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#C3073F]"
                {...privacyForm.register('notifyMeetups')}
              />
              <span>Meetup plans, reminders &amp; arrivals</span>
            </label>

            <label className="flex items-center gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5 text-sm text-white cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[#C3073F]"
                {...privacyForm.register('notifyExperiences')}
              />
              <span>Experiences &amp; achievement verification</span>
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              variant="primary"
              isLoading={privacyForm.formState.isSubmitting}
            >
              Save Privacy &amp; Notification Settings
            </Button>
          </div>
        </section>
      </form>

      {/* Per-Event Discoverability */}
      <section className="gathr-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-[#FF6B93]" />
          <h2 className="text-lg font-semibold text-white">Event-Specific Discoverability</h2>
        </div>

        {isEventsLoading ? (
          <Skeleton className="h-20 w-full" />
        ) : joinedEvents.length === 0 ? (
          <p className="text-xs text-[var(--gathr-text-muted)]">
            You have not joined any events yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {joinedEvents.map(({ membershipId, isDiscoverable, event }) => (
              <div
                key={membershipId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-white">{event.title}</p>
                  <p className="text-xs text-[var(--gathr-text-muted)]">{event.venue}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <Badge variant={isDiscoverable ? 'accent' : 'neutral'}>
                    {isDiscoverable ? 'Discoverable' : 'Private'}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={eventDiscoverMutation.isPending}
                    onClick={() =>
                      eventDiscoverMutation.mutate({
                        eventId: event.id,
                        next: !isDiscoverable,
                      })
                    }
                  >
                    {isDiscoverable ? 'Make Private' : 'Opt In'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Blocked Users */}
      <section className="gathr-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Ban className="h-5 w-5 text-[#FF6B93]" />
          <h2 className="text-lg font-semibold text-white">Blocked Users</h2>
        </div>
        <p className="text-xs text-[var(--gathr-text-secondary)]">
          Blocked users cannot view your profile, send connection requests, or see you in event
          discovery.
        </p>

        {isBlocksLoading ? (
          <Skeleton className="h-16 w-full" />
        ) : blockedUsers.length === 0 ? (
          <p className="text-xs text-[var(--gathr-text-muted)]">You have not blocked anyone.</p>
        ) : (
          <div className="space-y-2.5">
            {blockedUsers.map((blocked) => (
              <div
                key={blocked.block_id}
                className="flex items-center justify-between gap-3 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-white">{blocked.display_name}</p>
                  {blocked.organization && (
                    <p className="text-xs text-[var(--gathr-text-muted)]">
                      {blocked.organization}
                    </p>
                  )}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={unblockMutation.isPending}
                  onClick={() => unblockMutation.mutate(blocked.blocked_user_id)}
                >
                  Unblock
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Account & Security */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="gathr-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#FF6B93]" />
            <h2 className="text-lg font-semibold text-white">Change Password</h2>
          </div>

          <form
            onSubmit={passwordForm.handleSubmit(onChangePassword)}
            className="space-y-3"
            noValidate
          >
            <PasswordInput
              label="New password"
              placeholder="At least 8 characters"
              error={passwordForm.formState.errors.password?.message}
              {...passwordForm.register('password')}
            />
            <PasswordInput
              label="Confirm new password"
              placeholder="Re-enter new password"
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register('confirmPassword')}
            />
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              isLoading={passwordForm.formState.isSubmitting}
            >
              Update Password
            </Button>
          </form>
        </section>

        <section className="gathr-card border-[#C3073F]/35 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#FF6B93]" />
            <h2 className="text-lg font-semibold text-white">Account Actions</h2>
          </div>

          <p className="text-xs leading-relaxed text-[var(--gathr-text-secondary)]">
            Sign out of your current session or request permanent account deletion. Requesting
            deletion immediately sets your profile and all event memberships to private.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<LogOut className="h-4 w-4" />}
              onClick={() => void handleLogout()}
            >
              Sign Out
            </Button>
            <Button
              variant="danger"
              size="sm"
              leftIcon={<Trash2 className="h-4 w-4" />}
              onClick={() => setDeleteDialogOpen(true)}
            >
              Request Account Deletion
            </Button>
          </div>
        </section>
      </div>

      {/* Destructive Action Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Confirm Account Deletion Request"
        description="This immediately hides your profile from all events and queues your account for deletion."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              isLoading={isRequestingDelete}
              onClick={() => void handleConfirmAccountDeletion()}
            >
              Confirm Deletion Request
            </Button>
          </>
        }
      >
        <textarea
          rows={3}
          value={deleteReason}
          onChange={(e) => setDeleteReason(e.target.value)}
          placeholder="Optional: let us know why you are leaving..."
          className="w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] p-3 text-sm text-white"
        />
      </Dialog>
    </div>
  )
}
