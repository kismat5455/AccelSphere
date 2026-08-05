import { describe, expect, test } from 'vitest'
import { getGoalNextAction } from '../../src/portals/learner/goals/next-action'
import {
  goalStatusSchema,
  learnerGoalFormSchema,
} from '../../src/portals/learner/goals/schemas'
import { learnerProfileFormSchema } from '../../src/portals/learner/profile/schemas'
import {
  assertGoalTransition,
  canTransitionGoal,
  InvalidGoalTransitionError,
} from '../../src/portals/learner/goals/transitions'

describe('learner goal boundaries', () => {
  test('normalizes a valid goal form', () => {
    expect(
      learnerGoalFormSchema.parse({
        originalStatement: '  I want to become a backend engineer.  ',
        title: '  Backend engineering  ',
        successOutcome: '  Build and deploy a secure backend service.  ',
        motivation: '',
        weeklyMinutes: 300,
      }),
    ).toEqual({
      originalStatement: 'I want to become a backend engineer.',
      title: 'Backend engineering',
      successOutcome: 'Build and deploy a secure backend service.',
      motivation: undefined,
      weeklyMinutes: 300,
    })
  })

  test('rejects vague goals and unsafe time budgets', () => {
    expect(
      learnerGoalFormSchema.safeParse({
        originalStatement: 'Learn',
        title: 'AI',
        successOutcome: 'Know AI',
        weeklyMinutes: 20_000,
      }).success,
    ).toBe(false)
  })

  test('defines one deterministic next action for every status', () => {
    const actions = goalStatusSchema.options.map((status) =>
      getGoalNextAction(status),
    )

    expect(actions).toHaveLength(goalStatusSchema.options.length)
    expect(actions.map(({ kind }) => kind)).toEqual([
      'ADD_CONTEXT',
      'ADD_CONTEXT',
      'CONTINUE_DIAGNOSTIC',
      'WAIT_FOR_MAP',
      'CONTINUE_LEARNING',
      'REVIEW_JOURNEY',
      'NONE',
    ])
  })

  test('allows only explicit goal state transitions', () => {
    expect(canTransitionGoal('DRAFT', 'CONTEXT_GATHERING')).toBe(true)
    expect(canTransitionGoal('ACTIVE', 'COMPLETED')).toBe(true)
    expect(canTransitionGoal('COMPLETED', 'ACTIVE')).toBe(true)
    expect(canTransitionGoal('DRAFT', 'ACTIVE')).toBe(false)
    expect(() => assertGoalTransition('DIAGNOSING', 'ACTIVE')).toThrow(
      InvalidGoalTransitionError,
    )
  })
})

describe('learner profile boundaries', () => {
  test('normalizes optional profile fields', () => {
    expect(
      learnerProfileFormSchema.parse({
        displayName: '  Alex  ',
        experienceSummary: '',
        explanationPreference: '  Show an example first.  ',
      }),
    ).toEqual({
      displayName: 'Alex',
      experienceSummary: undefined,
      explanationPreference: 'Show an example first.',
    })
  })

  test('rejects impossible weekly availability', () => {
    expect(
      learnerProfileFormSchema.safeParse({
        displayName: 'Alex',
        weeklyMinutes: 10_081,
      }).success,
    ).toBe(false)
  })
})
