import { z } from 'zod'
import { MEETUP_STATUSES } from './meetupTypes'

export const meetupPlanSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Meetup title must be at least 3 characters')
    .max(80, 'Meetup title must be 80 characters or fewer'),
  meetingLocation: z
    .string()
    .trim()
    .min(3, 'Meeting location is required')
    .max(140, 'Meeting location must be 140 characters or fewer'),
  meetingDate: z.string().min(1, 'Meeting date is required'),
  meetingTime: z.string().min(1, 'Meeting time is required'),
  eventStartTime: z.string().optional().or(z.literal('')),
  instructions: z
    .string()
    .trim()
    .max(500, 'Instructions must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
  externalMapUrl: z
    .string()
    .trim()
    .url('Please enter a valid map URL (https://...)')
    .optional()
    .or(z.literal('')),
  status: z.enum(MEETUP_STATUSES),
})

export type MeetupPlanFormValues = z.infer<typeof meetupPlanSchema>
