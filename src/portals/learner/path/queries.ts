import { queryOptions } from '@tanstack/react-query'
import {
  getDiagnosticRequest,
  getDiagnosisRequest,
  getLearningMapRequest,
  getLearningModuleRequest,
  listActivitySubmissionsRequest,
} from './api'

export const learnerPathKey = (goalId: string) =>
  ['learner', 'path', goalId] as const
export const diagnosticQueryOptions = (goalId: string) =>
  queryOptions({
    queryKey: [...learnerPathKey(goalId), 'diagnostic'],
    queryFn: () => getDiagnosticRequest(goalId),
    retry: false,
  })
export const diagnosisQueryOptions = (goalId: string) =>
  queryOptions({
    queryKey: [...learnerPathKey(goalId), 'diagnosis'],
    queryFn: () => getDiagnosisRequest(goalId),
    retry: false,
  })
export const learningMapQueryOptions = (goalId: string) =>
  queryOptions({
    queryKey: [...learnerPathKey(goalId), 'map'],
    queryFn: () => getLearningMapRequest(goalId),
    retry: false,
  })
export const learningModuleQueryOptions = (goalId: string, moduleId: string) =>
  queryOptions({
    queryKey: [...learnerPathKey(goalId), 'modules', moduleId],
    queryFn: () => getLearningModuleRequest({ goalId, moduleId }),
    staleTime: 60_000,
  })
export const activitySubmissionsQueryOptions = (activityId: string) =>
  queryOptions({
    queryKey: ['learner', 'activities', activityId, 'submissions'],
    queryFn: () => listActivitySubmissionsRequest(activityId),
  })
