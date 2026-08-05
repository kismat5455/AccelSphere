import type { GoalStatus } from './schemas'

type GoalNextAction =
  | { kind: 'ADD_CONTEXT'; label: 'Add context'; to: 'context' }
  | {
      kind: 'CONTINUE_DIAGNOSTIC'
      label: 'Continue diagnosis'
      to: 'diagnostic'
    }
  | { kind: 'WAIT_FOR_MAP'; label: 'Preparing your map'; to: 'map' }
  | { kind: 'CONTINUE_LEARNING'; label: 'Continue learning'; to: 'map' }
  | { kind: 'REVIEW_JOURNEY'; label: 'Review journey'; to: 'map' }
  | { kind: 'NONE'; label: 'No next action'; to: null }

export function getGoalNextAction(status: GoalStatus): GoalNextAction {
  switch (status) {
    case 'DRAFT':
    case 'CONTEXT_GATHERING':
      return { kind: 'ADD_CONTEXT', label: 'Add context', to: 'context' }
    case 'DIAGNOSING':
      return {
        kind: 'CONTINUE_DIAGNOSTIC',
        label: 'Continue diagnosis',
        to: 'diagnostic',
      }
    case 'MAP_GENERATING':
      return { kind: 'WAIT_FOR_MAP', label: 'Preparing your map', to: 'map' }
    case 'ACTIVE':
      return {
        kind: 'CONTINUE_LEARNING',
        label: 'Continue learning',
        to: 'map',
      }
    case 'COMPLETED':
      return { kind: 'REVIEW_JOURNEY', label: 'Review journey', to: 'map' }
    case 'ARCHIVED':
      return { kind: 'NONE', label: 'No next action', to: null }
  }
}
