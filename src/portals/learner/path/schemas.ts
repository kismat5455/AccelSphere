import { z } from 'zod'

const diagnosticMessageSchema = z.object({
  id: z.uuid(),
  sequence: z.number().int().nonnegative(),
  role: z.enum(['USER', 'ASSISTANT']),
  content: z.string().min(1).max(4_000),
  questionIntent: z.string().max(160).optional(),
  createdAt: z.iso.datetime(),
})

const diagnosticSessionSchema = z.object({
  id: z.uuid(),
  goalId: z.uuid(),
  status: z.enum(['ACTIVE', 'READY', 'COMPLETED', 'ABANDONED']),
  questionCount: z.number().int().min(0).max(8),
  uncertaintyScore: z.number().int().min(0).max(100),
  version: z.number().int().positive(),
  messages: z.array(diagnosticMessageSchema),
})
export const diagnosticResponseSchema = z.object({
  session: diagnosticSessionSchema,
})
export const diagnosticAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(4_000),
  idempotencyKey: z.uuid(),
  expectedVersion: z.number().int().positive(),
})

const prematureDiagnosticContent =
  /(^|\n)\s*(summary|key next steps?|recommendations?|action plan)\s*:|(^|\n)\s*\d+[.)]\s|\b(done when|I recommend|you should|next steps? (?:are|include))\b/i

export const diagnosticTurnOutputSchema = z
  .object({
    assistantMessage: z.string().trim().min(1).max(600),
    questionIntent: z.string().min(1).max(160),
    readiness: z.enum(['CONTINUE', 'READY']),
    uncertaintyScore: z.number().int().min(0).max(100),
    hypothesis: z.object({
      likelyStrengths: z.array(z.string().max(160)).max(5),
      likelyGaps: z.array(z.string().max(160)).max(5),
      unknowns: z.array(z.string().max(160)).max(5),
    }),
    coverage: z.object({
      currentAbility: z.boolean(),
      prerequisites: z.boolean(),
      misconceptions: z.boolean(),
      constraints: z.boolean(),
      emotionalBarriers: z.boolean(),
      socialBarriers: z.boolean(),
      motivationalBarriers: z.boolean(),
      selfRegulationBarriers: z.boolean(),
    }),
  })
  .superRefine((turn, context) => {
    const questionCount = turn.assistantMessage.match(/\?/g)?.length ?? 0

    if (prematureDiagnosticContent.test(turn.assistantMessage)) {
      context.addIssue({
        code: 'custom',
        path: ['assistantMessage'],
        message:
          'Do not provide summaries, recommendations, or plans during diagnostic questioning.',
      })
    }

    if (turn.readiness === 'CONTINUE' && questionCount !== 1) {
      context.addIssue({
        code: 'custom',
        path: ['assistantMessage'],
        message:
          'A continuing diagnostic turn must contain exactly one question.',
      })
    }

    if (
      turn.readiness === 'CONTINUE' &&
      (turn.assistantMessage.length > 400 ||
        /[\r\n]/.test(turn.assistantMessage))
    ) {
      context.addIssue({
        code: 'custom',
        path: ['assistantMessage'],
        message:
          'A continuing diagnostic turn must be one concise paragraph of at most 400 characters.',
      })
    }

    if (turn.readiness === 'CONTINUE' && !turn.assistantMessage.endsWith('?')) {
      context.addIssue({
        code: 'custom',
        path: ['assistantMessage'],
        message: 'A continuing diagnostic turn must end with its question.',
      })
    }

    if (turn.readiness === 'READY' && questionCount > 0) {
      context.addIssue({
        code: 'custom',
        path: ['assistantMessage'],
        message: 'A ready diagnostic turn must not ask another question.',
      })
    }
  })

const findingSchema = z.object({
  id: z.uuid().optional(),
  kind: z.enum([
    'STRENGTH',
    'SURFACE_GAP',
    'PREREQUISITE',
    'ROOT_CAUSE',
    'UNCERTAINTY',
  ]),
  conceptKey: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(80),
  label: z.string().min(1).max(120),
  explanation: z.string().min(1).max(600),
  confidence: z.number().int().min(0).max(100),
  importance: z.number().int().min(0).max(100),
  evidenceRefs: z.array(z.string().max(100)).max(12),
})
export const diagnosisOutputSchema = z.object({
  summary: z.string().min(1).max(1_000),
  findings: z
    .array(findingSchema.omit({ id: true }))
    .min(2)
    .max(12),
})
export const diagnosisResponseSchema = z.object({
  summary: z.string(),
  findings: z.array(findingSchema),
})

const mapNodeSchema = z.object({
  id: z.uuid().optional(),
  moduleId: z.uuid().optional(),
  nodeKey: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(80),
  type: z.enum(['CURRENT', 'STRENGTH', 'PREREQUISITE', 'GAP', 'STEP', 'GOAL']),
  status: z.enum(['MASTERED', 'READY', 'LOCKED', 'OPTIONAL', 'TARGET']),
  label: z.string().min(1).max(120),
  purpose: z.string().min(1).max(300),
  rationale: z.string().min(1).max(500),
  priority: z.number().int().min(0).max(100),
  estimatedMinutes: z.number().int().min(5).max(2_400),
  layer: z.number().int().min(0).max(12),
  orderInLayer: z.number().int().min(0).max(12),
})
const mapEdgeSchema = z.object({
  sourceNodeKey: z.string(),
  targetNodeKey: z.string(),
  relation: z.enum(['PREREQUISITE', 'UNLOCKS']),
  label: z.string().max(160).optional(),
})
export const mapOutputSchema = z.object({
  summary: z.string().min(1).max(1_000),
  recommendedNodeKey: z.string(),
  nodes: z
    .array(mapNodeSchema.omit({ id: true, moduleId: true }))
    .min(2)
    .max(12),
  edges: z.array(mapEdgeSchema).min(1).max(24),
})
export const learningMapResponseSchema = z.object({
  map: z.object({
    id: z.uuid(),
    goalId: z.uuid(),
    version: z.number().int().positive(),
    status: z.enum(['GENERATING', 'READY', 'FAILED', 'SUPERSEDED']),
    summary: z.string(),
    estimatedMinutes: z.number().int().nonnegative(),
    recommendedNodeKey: z.string(),
    nodes: z.array(mapNodeSchema.extend({ id: z.uuid() })),
    edges: z.array(mapEdgeSchema.extend({ id: z.uuid() })),
  }),
})

const moduleSectionSchema = z.object({
  type: z.enum(['EXPLANATION', 'EXAMPLE', 'CHECKPOINT']),
  heading: z.string(),
  body: z.string(),
})
const activityDraftSchema = z.object({
  type: z.enum(['EXERCISE', 'PROJECT', 'REFLECTION', 'TEACH_BACK']),
  title: z.string().min(1).max(120),
  prompt: z.string().min(1).max(1_500),
  rubric: z.array(z.string().min(1).max(200)).min(1).max(6),
  required: z.boolean(),
})
export const moduleOutputSchema = z
  .object({
    title: z.string().min(1).max(160),
    purpose: z.string().min(1).max(500),
    prerequisites: z.array(z.string().max(160)).max(8),
    outcomes: z.array(z.string().max(200)).min(1).max(8),
    sections: z.array(moduleSectionSchema).min(2).max(8),
    activities: z.array(activityDraftSchema).min(2).max(6),
  })
  .superRefine((module, context) => {
    if (
      !module.activities.some(
        (activity) =>
          activity.type === 'EXERCISE' || activity.type === 'PROJECT',
      )
    ) {
      context.addIssue({
        code: 'custom',
        path: ['activities'],
        message: 'An exercise or project is required.',
      })
    }
    if (
      !module.activities.some(
        (activity) =>
          activity.type === 'REFLECTION' || activity.type === 'TEACH_BACK',
      )
    ) {
      context.addIssue({
        code: 'custom',
        path: ['activities'],
        message: 'A reflection or teach-back is required.',
      })
    }
  })
export const learningModuleSchema = moduleOutputSchema.safeExtend({
  id: z.uuid(),
  goalId: z.uuid(),
  mapNodeId: z.uuid(),
  status: z.enum(['GENERATING', 'READY', 'FAILED', 'COMPLETED']),
  activities: z.array(
    activityDraftSchema.extend({ id: z.uuid(), position: z.number().int() }),
  ),
})
export const learningModuleResponseSchema = z.object({
  module: learningModuleSchema,
})

export const submissionInputSchema = z.object({
  responseText: z.string().trim().min(1).max(12_000),
  idempotencyKey: z.uuid(),
})
export const evaluationOutputSchema = z.object({
  result: z.enum(['NEEDS_WORK', 'DEMONSTRATED']),
  summary: z.string().min(1).max(600),
  strengths: z.array(z.string().max(240)).max(6),
  improvements: z.array(z.string().max(240)).max(6),
  nextStep: z.string().min(1).max(300),
})
const submissionSchema = z.object({
  id: z.uuid(),
  activityId: z.uuid(),
  attempt: z.number().int().positive(),
  responseText: z.string(),
  result: z.enum(['PENDING', 'NEEDS_WORK', 'DEMONSTRATED', 'FAILED']),
  evaluation: evaluationOutputSchema.optional(),
  createdAt: z.iso.datetime(),
})
export const submissionsResponseSchema = z.object({
  submissions: z.array(submissionSchema),
})
export const submissionResponseSchema = z.object({
  submission: submissionSchema,
})

export type LearningMap = z.infer<typeof learningMapResponseSchema>['map']
export type LearningModule = z.infer<typeof learningModuleSchema>
