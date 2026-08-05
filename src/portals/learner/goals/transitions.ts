import type { GoalStatus } from './schemas'

const allowedTransitions = {
  DRAFT: ['CONTEXT_GATHERING', 'ARCHIVED'],
  CONTEXT_GATHERING: ['DIAGNOSING', 'ARCHIVED'],
  DIAGNOSING: ['MAP_GENERATING', 'ARCHIVED'],
  MAP_GENERATING: ['ACTIVE', 'ARCHIVED'],
  ACTIVE: ['COMPLETED', 'ARCHIVED'],
  COMPLETED: ['ACTIVE', 'ARCHIVED'],
  ARCHIVED: ['DRAFT'],
} satisfies Record<GoalStatus, GoalStatus[]>

export function canTransitionGoal(from: GoalStatus, to: GoalStatus) {
  return (allowedTransitions[from] as readonly GoalStatus[]).includes(to)
}

export function assertGoalTransition(from: GoalStatus, to: GoalStatus) {
  if (!canTransitionGoal(from, to)) {
    throw new InvalidGoalTransitionError(from, to)
  }
}

export class InvalidGoalTransitionError extends Error {
  constructor(
    readonly from: GoalStatus,
    readonly to: GoalStatus,
  ) {
    super(`Goal cannot transition from ${from} to ${to}`)
    this.name = 'InvalidGoalTransitionError'
  }
}
