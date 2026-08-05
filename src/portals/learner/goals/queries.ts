import { queryOptions } from '@tanstack/react-query'
import { getLearnerGoalRequest, listLearnerGoalsRequest } from './api'

export const learnerGoalsQueryKey = ['learner', 'goals'] as const

export function learnerGoalsQueryOptions() {
  return queryOptions({
    queryKey: learnerGoalsQueryKey,
    queryFn: listLearnerGoalsRequest,
    staleTime: 15_000,
  })
}

export function learnerGoalQueryOptions(goalId: string) {
  return queryOptions({
    queryKey: [...learnerGoalsQueryKey, goalId],
    queryFn: () => getLearnerGoalRequest(goalId),
    staleTime: 15_000,
  })
}
