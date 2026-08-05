import { queryOptions } from '@tanstack/react-query'
import { getLearnerProfileRequest } from './api'

export const learnerProfileQueryKey = ['learner', 'profile'] as const

export function learnerProfileQueryOptions() {
  return queryOptions({
    queryKey: learnerProfileQueryKey,
    queryFn: getLearnerProfileRequest,
    staleTime: 30_000,
  })
}
