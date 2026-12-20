import { z } from 'zod'
import { PARTICIPATION_INTENTS } from './eventTypes'

export const eventIntentSchema = z.object({
  participationIntent: z.enum(PARTICIPATION_INTENTS).nullable(),
  attendingReason: z.string().trim().max(300).optional(),
  eventInterests: z.array(z.string().trim().min(1)).max(10).optional(),
  isDiscoverable: z.boolean(),
  allowConnectionRequests: z.boolean(),
  allowGroupRequests: z.boolean(),
})

export type EventIntentFormValues = z.infer<typeof eventIntentSchema>
