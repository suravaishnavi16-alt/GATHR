import { z } from 'zod'
import { ACHIEVEMENT_CATEGORIES, EXPERIENCE_VISIBILITIES } from './experienceTypes'

export const createExperienceSchema = z.object({
  eventId: z.string().uuid('Please select an event'),
  content: z
    .string()
    .trim()
    .min(10, 'Share at least 10 characters about your experience')
    .max(1500, 'Experience text must be 1500 characters or fewer'),
  projectHighlights: z
    .string()
    .trim()
    .max(500, 'Project highlights must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
  whatLearned: z
    .string()
    .trim()
    .max(500, 'What you learned must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
  collaboratorsNote: z
    .string()
    .trim()
    .max(300, 'Collaborators note must be 300 characters or fewer')
    .optional()
    .or(z.literal('')),
  visibility: z.enum(EXPERIENCE_VISIBILITIES),
  allowPublicPolicy: z.boolean(),
})

export const createAchievementSchema = z.object({
  eventId: z.string().optional().or(z.literal('')),
  category: z.enum(ACHIEVEMENT_CATEGORIES),
  title: z
    .string()
    .trim()
    .min(3, 'Achievement title must be at least 3 characters')
    .max(120, 'Achievement title must be 120 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
  achievedOn: z.string().min(1, 'Achievement date is required'),
  submitForVerification: z.boolean(),
})

export const feedbackSchema = z.object({
  eventId: z.string().uuid('Select an event'),
  revieweeId: z.string().uuid('Select a participant'),
  cooperation: z.number().int().min(1).max(5),
  communication: z.number().int().min(1).max(5),
  reliability: z.number().int().min(1).max(5),
  respectForCommitments: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .max(400, 'Feedback note must be 400 characters or fewer')
    .optional()
    .or(z.literal('')),
  privateOnly: z.boolean(),
})

export type CreateExperienceFormValues = z.infer<typeof createExperienceSchema>
export type CreateAchievementFormValues = z.infer<typeof createAchievementSchema>
export type FeedbackFormValues = z.infer<typeof feedbackSchema>
