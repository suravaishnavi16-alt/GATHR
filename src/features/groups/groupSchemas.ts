import { z } from 'zod'
import { GROUP_TYPES } from './groupTypes'

export const createGroupSchema = z.object({
  eventId: z.string().uuid('Please select an event'),
  name: z
    .string()
    .trim()
    .min(3, 'Group name must be at least 3 characters')
    .max(60, 'Group name must be 60 characters or fewer'),
  groupType: z.enum(GROUP_TYPES),
  purpose: z
    .string()
    .trim()
    .min(5, 'Describe the shared event purpose (at least 5 characters)')
    .max(140, 'Purpose must be 140 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(400, 'Description must be 400 characters or fewer')
    .optional()
    .or(z.literal('')),
  capacity: z
    .number()
    .int()
    .min(2, 'Minimum capacity is 2')
    .max(5, 'Maximum initial capacity is 5'),
  visibility: z.enum(['public', 'invite_only']),
  skillsNeeded: z.array(z.string().trim().min(1)).max(8).optional(),
  invitedUserIds: z.array(z.string().uuid()).optional(),
})

export const updateGroupSchema = z.object({
  name: z.string().trim().min(3, 'Group name must be at least 3 characters').max(60),
  purpose: z.string().trim().min(5, 'Purpose must be at least 5 characters').max(140),
  description: z.string().trim().max(400).optional().or(z.literal('')),
  visibility: z.enum(['public', 'invite_only']),
  status: z.enum(['open', 'closed']),
})

export type CreateGroupFormValues = z.infer<typeof createGroupSchema>
export type UpdateGroupFormValues = z.infer<typeof updateGroupSchema>
