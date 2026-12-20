import { z } from 'zod'
import { REPORT_REASONS } from './connectionTypes'

export const reportUserSchema = z.object({
  reason: z.enum(REPORT_REASONS),
  details: z
    .string()
    .trim()
    .min(10, 'Please provide at least 10 characters of context')
    .max(500, 'Details must be 500 characters or fewer'),
})

export type ReportUserFormValues = z.infer<typeof reportUserSchema>
