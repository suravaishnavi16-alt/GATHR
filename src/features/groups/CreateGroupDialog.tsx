import { useMemo } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Input } from '../../components/ui/Input'
import { TagInput } from '../../components/ui/TagInput'
import type { ConnectionOverviewItem } from '../connections/connectionTypes'
import type { EventItem } from '../events/eventTypes'
import { cn } from '../../utils/cn'
import { createGroupSchema, type CreateGroupFormValues } from './groupSchemas'
import { GROUP_TYPES } from './groupTypes'

interface CreateGroupDialogProps {
  open: boolean
  onClose: () => void
  joinedEvents: EventItem[]
  acceptedConnections: ConnectionOverviewItem[]
  defaultEventId?: string
  onCreateGroup: (values: CreateGroupFormValues) => Promise<void>
}

export function CreateGroupDialog({
  open,
  onClose,
  joinedEvents,
  acceptedConnections,
  defaultEventId,
  onCreateGroup,
}: CreateGroupDialogProps) {
  const {
    register,
    control,
    watch,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateGroupFormValues>({
    resolver: zodResolver(createGroupSchema),
    defaultValues: {
      eventId: defaultEventId || joinedEvents[0]?.id || '',
      name: '',
      groupType: GROUP_TYPES[2],
      purpose: '',
      description: '',
      capacity: 4,
      visibility: 'public',
      skillsNeeded: [],
      invitedUserIds: [],
    },
  })

  const selectedEventId = watch('eventId')

  const eventConnections = useMemo(
    () =>
      acceptedConnections.filter(
        (conn) => conn.status === 'accepted' && conn.event_id === selectedEventId,
      ),
    [acceptedConnections, selectedEventId],
  )

  const handleClose = () => {
    reset()
    onClose()
  }

  const submitForm = async (values: CreateGroupFormValues) => {
    await onCreateGroup(values)
    reset()
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      title="Create Event Group"
      description="Form a purpose-based circle around an event you have joined (up to 5 members)."
      className="max-w-xl max-h-[90vh] overflow-y-auto"
    >
      <form onSubmit={handleSubmit(submitForm)} className="space-y-4" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="group-event" className="text-sm font-medium text-white">
            Event
          </label>
          <select
            id="group-event"
            className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
            {...register('eventId')}
          >
            {joinedEvents.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          {errors.eventId && <p className="text-xs text-[#FF5C85]">{errors.eventId.message}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Group name"
            placeholder="e.g. CivicTech Builders"
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="group-type" className="text-sm font-medium text-white">
              Group type
            </label>
            <select
              id="group-type"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
              {...register('groupType')}
            >
              {GROUP_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Input
          label="Participation purpose"
          placeholder="e.g. Building an accessible campus transit prototype"
          error={errors.purpose?.message}
          {...register('purpose')}
        />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="group-description" className="text-sm font-medium text-white">
            Description (optional)
          </label>
          <textarea
            id="group-description"
            rows={2}
            placeholder="What skills or expectations should members know?"
            className={cn(
              'w-full rounded-[var(--gathr-radius-md)] border bg-[#1F1F23] p-3 text-sm text-white placeholder:text-[var(--gathr-text-muted)]',
              errors.description ? 'border-[#C3073F]' : 'border-[var(--gathr-border-strong)]',
            )}
            {...register('description')}
          />
          {errors.description && (
            <p className="text-xs text-[#FF5C85]">{errors.description.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="group-capacity" className="text-sm font-medium text-white">
              Capacity (max 5)
            </label>
            <select
              id="group-capacity"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
              {...register('capacity', { valueAsNumber: true })}
            >
              {[2, 3, 4, 5].map((cap) => (
                <option key={cap} value={cap}>
                  {cap} members
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="group-visibility" className="text-sm font-medium text-white">
              Visibility
            </label>
            <select
              id="group-visibility"
              className="h-10 w-full rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border-strong)] bg-[#1F1F23] px-3 text-sm text-white focus:border-[#C3073F]"
              {...register('visibility')}
            >
              <option value="public">Public (event attendees can request)</option>
              <option value="invite_only">Invite-Only (owner invites only)</option>
            </select>
          </div>
        </div>

        <Controller
          name="skillsNeeded"
          control={control}
          render={({ field }) => (
            <TagInput
              id="group-skills-needed"
              label="Skills needed (optional)"
              value={field.value ?? []}
              onChange={field.onChange}
              placeholder="e.g. UI Design, Python, Pitching"
              suggestions={['React', 'Python', 'UI/UX', 'ML', 'Product']}
              maxItems={8}
            />
          )}
        />

        {eventConnections.length > 0 && (
          <Controller
            name="invitedUserIds"
            control={control}
            render={({ field }) => (
              <div className="space-y-2 rounded-[var(--gathr-radius-md)] border border-[var(--gathr-border)] bg-[#1F1F23] p-3.5">
                <p className="text-xs font-medium text-white">
                  Invite existing connections from this event (optional)
                </p>
                <div className="flex flex-wrap gap-2">
                  {eventConnections.map((conn) => {
                    const checked = (field.value ?? []).includes(conn.peer_id)
                    return (
                      <button
                        key={conn.peer_id}
                        type="button"
                        onClick={() => {
                          const current = field.value ?? []
                          const next = checked
                            ? current.filter((id) => id !== conn.peer_id)
                            : [...current, conn.peer_id]
                          field.onChange(next)
                        }}
                        className={cn(
                          'rounded-[var(--gathr-radius-sm)] border px-2.5 py-1 text-xs transition-colors cursor-pointer',
                          checked
                            ? 'border-[#C3073F] bg-[#6F2232]/40 text-white'
                            : 'border-white/10 bg-white/5 text-[var(--gathr-text-secondary)] hover:text-white',
                        )}
                      >
                        {checked ? '✓ ' : '+ '}
                        {conn.peer_display_name}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          />
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
            Create Group
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
