import { z } from 'zod'

export const goalStatusSchema = z.enum([
  'DRAFT',
  'CONTEXT_GATHERING',
  'DIAGNOSING',
  'MAP_GENERATING',
  'ACTIVE',
  'COMPLETED',
  'ARCHIVED',
])

const optionalTrimmedText = (maximum: number) =>
  z
    .string()
    .trim()
    .max(maximum)
    .optional()
    .transform((value) => value || undefined)

export const learnerGoalFormSchema = z.object({
  originalStatement: z
    .string()
    .trim()
    .min(10, 'Describe what you want to accomplish in a little more detail.')
    .max(500, 'Keep your goal to 500 characters or fewer.'),
  title: z
    .string()
    .trim()
    .min(3, 'Enter a short title for your goal.')
    .max(100, 'Keep the title to 100 characters or fewer.'),
  successOutcome: z
    .string()
    .trim()
    .min(10, 'Describe what success will look like.')
    .max(1_000, 'Keep the success outcome to 1,000 characters or fewer.'),
  motivation: optionalTrimmedText(1_000),
  targetDate: z.iso.date().optional(),
  weeklyMinutes: z
    .number()
    .int()
    .min(15, 'Set aside at least 15 minutes per week.')
    .max(10_080, 'Weekly time cannot exceed seven full days.')
    .optional(),
  currentContext: optionalTrimmedText(2_000),
})

export const learnerGoalSchema = learnerGoalFormSchema.extend({
  id: z.uuid(),
  status: goalStatusSchema,
  version: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export type LearnerGoalFormInput = z.infer<typeof learnerGoalFormSchema>
export type LearnerGoalFormValues = z.input<typeof learnerGoalFormSchema>
export type LearnerGoal = z.infer<typeof learnerGoalSchema>
export type GoalStatus = z.infer<typeof goalStatusSchema>
