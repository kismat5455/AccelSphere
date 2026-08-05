import { z } from 'zod'

const optionalTrimmedText = (maximum: number) =>
  z
    .string()
    .trim()
    .max(maximum)
    .optional()
    .transform((value) => value || undefined)

export const learnerProfileFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(80, 'Name must be 80 characters or fewer.'),
  experienceSummary: optionalTrimmedText(2_000),
  weeklyMinutes: z
    .number()
    .int()
    .min(15, 'Set aside at least 15 minutes per week.')
    .max(10_080, 'Weekly time cannot exceed seven full days.')
    .optional(),
  explanationPreference: optionalTrimmedText(500),
  constraints: optionalTrimmedText(1_000),
})

export const learnerProfileSchema = learnerProfileFormSchema.extend({
  userId: z.uuid(),
  profileVersion: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type LearnerProfileFormInput = z.infer<typeof learnerProfileFormSchema>
export type LearnerProfileFormValues = z.input<typeof learnerProfileFormSchema>
export type LearnerProfile = z.infer<typeof learnerProfileSchema>
