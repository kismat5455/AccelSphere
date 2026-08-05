import { queryOptions } from '@tanstack/react-query'
import { listLearningSourcesRequest } from './api'

export const learningSourcesQueryKey = (goalId: string) =>
  ['learner', 'goals', goalId, 'sources'] as const

export function learningSourcesQueryOptions(goalId: string) {
  return queryOptions({
    queryKey: learningSourcesQueryKey(goalId),
    queryFn: () => listLearningSourcesRequest(goalId),
    staleTime: 10_000,
  })
}
