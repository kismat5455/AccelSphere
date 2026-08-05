import { z } from 'zod'
import { describe, expect, it } from 'vitest'
import { validateLearningMapGraph } from '#/portals/learner/path/graph'
import {
  diagnosticAnswerSchema,
  moduleOutputSchema,
  submissionInputSchema,
} from '#/portals/learner/path/schemas'
import { createInitialDiagnosticTurn } from '#/portals/learner/path/diagnostic'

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

describe('learning path boundaries', () => {
  it('starts diagnostics with an immediate, goal-specific question', () => {
    const turn = createInitialDiagnosticTurn('Calculus readiness')

    expect(turn.assistantMessage).toContain('Calculus readiness')
    expect(turn.readiness).toBe('CONTINUE')
    expect(turn.uncertaintyScore).toBe(100)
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
