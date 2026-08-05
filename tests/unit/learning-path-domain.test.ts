import { z } from 'zod'
import { describe, expect, it } from 'vitest'
import { validateLearningMapGraph } from '#/portals/learner/path/graph'
import {
  diagnosticAnswerSchema,
  diagnosticTurnOutputSchema,
  moduleOutputSchema,
  submissionInputSchema,
} from '#/portals/learner/path/schemas'
import {
  createDiagnosticTurnPrompt,
  createInitialDiagnosticTurn,
  hasSufficientDiagnosticCoverage,
} from '#/portals/learner/path/diagnostic'

const nodes = [
  {
    nodeKey: 'start',
    type: 'STEP' as const,
    status: 'READY' as const,
    label: 'Start',
    purpose: 'Build the prerequisite.',
    rationale: 'It unlocks the goal.',
    priority: 100,
    estimatedMinutes: 30,
    layer: 0,
    orderInLayer: 0,
  },
  {
    nodeKey: 'goal',
    type: 'GOAL' as const,
    status: 'TARGET' as const,
    label: 'Goal',
    purpose: 'Reach the outcome.',
    rationale: 'This is the stated goal.',
    priority: 100,
    estimatedMinutes: 30,
    layer: 1,
    orderInLayer: 0,
  },
]

const validDiagnosticTurn = {
  assistantMessage:
    'When you compare infrastructure tools, what tells you that you have enough information to choose one?',
  questionIntent: 'Assess decision-making and avoidance patterns.',
  readiness: 'CONTINUE' as const,
  uncertaintyScore: 60,
  hypothesis: {
    likelyStrengths: ['Can build full-stack applications'],
    likelyGaps: ['Production infrastructure'],
    unknowns: ['Decision threshold'],
  },
  coverage: {
    currentAbility: true,
    prerequisites: true,
    misconceptions: true,
    constraints: true,
    emotionalBarriers: true,
    socialBarriers: true,
    motivationalBarriers: true,
    selfRegulationBarriers: false,
  },
}

describe('learning path boundaries', () => {
  it('starts diagnostics with an immediate, goal-specific question', () => {
    const turn = createInitialDiagnosticTurn(
      'Calculus readiness',
      'I want to qualify for engineering school.',
    )

    expect(turn.assistantMessage).toContain('Calculus readiness')
    expect(turn.assistantMessage).toContain(
      'I want to qualify for engineering school.',
    )
    expect(turn.readiness).toBe('CONTINUE')
    expect(turn.uncertaintyScore).toBe(100)
    expect(turn.coverage).toMatchObject({
      emotionalBarriers: false,
      socialBarriers: false,
      motivationalBarriers: false,
      selfRegulationBarriers: false,
    })
  })

  it('requires skill and intrinsic-barrier coverage before readiness', () => {
    const coverage = {
      currentAbility: true,
      prerequisites: true,
      misconceptions: true,
      constraints: true,
      emotionalBarriers: true,
      socialBarriers: true,
      motivationalBarriers: true,
      selfRegulationBarriers: false,
    }

    expect(hasSufficientDiagnosticCoverage(coverage)).toBe(false)
    expect(
      hasSufficientDiagnosticCoverage({
        ...coverage,
        selfRegulationBarriers: true,
      }),
    ).toBe(true)
  })

  it('personalizes diagnostic prompts with motivation and barrier rules', () => {
    const prompt = createDiagnosticTurnPrompt({
      context: {
        goal: {
          title: 'Calculus readiness',
          motivation: 'Prepare for an engineering program',
        },
      },
      trustedHistory: [
        { role: 'USER', content: 'I avoid practice after making mistakes.' },
      ],
      coverage: {},
      uncertaintyScore: 70,
      nextCount: 2,
      maxQuestions: 8,
    })

    expect(prompt).toContain('Prepare for an engineering program')
    expect(prompt).toContain('emotional barriers')
    expect(prompt).toContain('social barriers')
    expect(prompt).toContain('motivational barriers')
    expect(prompt).toContain('self-regulation barriers')
    expect(prompt).toContain('Do not assume a barrier exists')
    expect(prompt).toContain('do not summarize findings')
  })

  it('rejects summaries and recommendations during diagnostic questioning', () => {
    const result = diagnosticTurnOutputSchema.safeParse({
      ...validDiagnosticTurn,
      assistantMessage: `Summary: You reliably build full-stack apps but stop at infrastructure decisions.
Key next steps:
1) Define acceptance criteria. Done when you have three testable criteria.
One quick question to tailor the plan:`,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toContain(
        'Do not provide summaries, recommendations, or plans during diagnostic questioning.',
      )
      expect(result.error.issues.map((issue) => issue.message)).toContain(
        'A continuing diagnostic turn must contain exactly one question.',
      )
      expect(result.error.issues.map((issue) => issue.message)).toContain(
        'A continuing diagnostic turn must be one concise paragraph of at most 400 characters.',
      )
    }
  })

  it('requires one terminal question while the diagnostic continues', () => {
    expect(
      diagnosticTurnOutputSchema.safeParse(validDiagnosticTurn).success,
    ).toBe(true)
    expect(
      diagnosticTurnOutputSchema.safeParse({
        ...validDiagnosticTurn,
        assistantMessage: 'What usually happens? What do you try next?',
      }).success,
    ).toBe(false)
    expect(
      diagnosticTurnOutputSchema.safeParse({
        ...validDiagnosticTurn,
        assistantMessage: 'One quick question to tailor the plan:',
      }).success,
    ).toBe(false)
  })

  it('requires idempotency and an optimistic version for diagnostic answers', () => {
    expect(
      diagnosticAnswerSchema.safeParse({ answer: 'I would start here.' })
        .success,
    ).toBe(false)
    expect(
      diagnosticAnswerSchema.safeParse({
        answer: 'I would start here.',
        idempotencyKey: crypto.randomUUID(),
        expectedVersion: 1,
      }).success,
    ).toBe(true)
  })

  it('accepts an acyclic graph whose recommendation reaches the goal', () => {
    expect(
      validateLearningMapGraph({
        summary: 'A short path.',
        recommendedNodeKey: 'start',
        nodes,
        edges: [
          {
            sourceNodeKey: 'start',
            targetNodeKey: 'goal',
            relation: 'UNLOCKS',
          },
        ],
      }).nodes,
    ).toHaveLength(2)
  })

  it('rejects cycles and dangling edges', () => {
    expect(() =>
      validateLearningMapGraph({
        summary: 'Invalid.',
        recommendedNodeKey: 'start',
        nodes,
        edges: [
          {
            sourceNodeKey: 'start',
            targetNodeKey: 'goal',
            relation: 'UNLOCKS',
          },
          {
            sourceNodeKey: 'goal',
            targetNodeKey: 'start',
            relation: 'UNLOCKS',
          },
        ],
      }),
    ).toThrow(/acyclic/i)
    expect(() =>
      validateLearningMapGraph({
        summary: 'Invalid.',
        recommendedNodeKey: 'start',
        nodes,
        edges: [
          {
            sourceNodeKey: 'missing',
            targetNodeKey: 'goal',
            relation: 'UNLOCKS',
          },
        ],
      }),
    ).toThrow(/unknown node/i)
  })

  it('requires a reflection or teach-back at the module boundary', () => {
    const base = {
      title: 'Module',
      purpose: 'Purpose',
      prerequisites: [],
      outcomes: ['Outcome'],
      sections: [
        { type: 'EXPLANATION' as const, heading: 'Explain', body: 'Body' },
        { type: 'EXAMPLE' as const, heading: 'Example', body: 'Body' },
      ],
    }
    const module = moduleOutputSchema.parse({
      ...base,
      activities: [
        {
          type: 'EXERCISE',
          title: 'Try it',
          prompt: 'Do it',
          rubric: ['Correctness'],
          required: true,
        },
        {
          type: 'REFLECTION',
          title: 'Reflect',
          prompt: 'Explain it',
          rubric: ['Clarity'],
          required: true,
        },
      ],
    })
    expect(
      module.activities.some((activity) => activity.type === 'REFLECTION'),
    ).toBe(true)
  })

  it('uses an OpenAI-compatible schema for generated module sections', () => {
    const jsonSchema = z.toJSONSchema(moduleOutputSchema)

    expect(JSON.stringify(jsonSchema)).not.toContain('"oneOf"')
    expect(
      moduleOutputSchema.safeParse({
        title: 'Module',
        purpose: 'Purpose',
        prerequisites: [],
        outcomes: ['Outcome'],
        sections: [
          { type: 'UNKNOWN', heading: 'Invalid', body: 'Body' },
          { type: 'EXAMPLE', heading: 'Example', body: 'Body' },
        ],
        activities: [
          {
            type: 'EXERCISE',
            title: 'Try it',
            prompt: 'Do it',
            rubric: ['Correctness'],
            required: true,
          },
          {
            type: 'REFLECTION',
            title: 'Reflect',
            prompt: 'Explain it',
            rubric: ['Clarity'],
            required: true,
          },
        ],
      }).success,
    ).toBe(false)
  })

  it('rejects empty or oversized submission text', () => {
    expect(
      submissionInputSchema.safeParse({
        responseText: ' ',
        idempotencyKey: crypto.randomUUID(),
      }).success,
    ).toBe(false)
    expect(
      submissionInputSchema.safeParse({
        responseText: 'x'.repeat(12_001),
        idempotencyKey: crypto.randomUUID(),
      }).success,
    ).toBe(false)
  })
})
