import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  answerDiagnosticRequest,
  completeDiagnosticRequest,
  generateLearningMapRequest,
  generateLearningModuleRequest,
  startDiagnosticRequest,
  submitActivityRequest,
} from './api'
import { learnerPathKey } from './queries'
import { captureLearningEvent } from '#/integrations/analytics/posthog'

export function useStartDiagnosticMutation(goalId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => startDiagnosticRequest(goalId),
    onSuccess: (data) => {
      client.setQueryData([...learnerPathKey(goalId), 'diagnostic'], data)
      captureLearningEvent('diagnostic_started')
    },
  })
}
export function useAnswerDiagnosticMutation(goalId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      answer: string
      idempotencyKey: string
      expectedVersion: number
    }) => answerDiagnosticRequest({ goalId, ...input }),
    onSuccess: (data) => {
      client.setQueryData([...learnerPathKey(goalId), 'diagnostic'], data)
      captureLearningEvent('diagnostic_answered', {
        questionCount: data.session.questionCount,
      })
    },
  })
}
export function useCompleteDiagnosticMutation(goalId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => completeDiagnosticRequest(goalId),
    onSuccess: (data) => {
      client.setQueryData([...learnerPathKey(goalId), 'diagnosis'], data)
      void client.invalidateQueries({ queryKey: learnerPathKey(goalId) })
      captureLearningEvent('diagnostic_completed', {
        findingCount: data.findings.length,
      })
    },
  })
}
export function useGenerateLearningMapMutation(goalId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => generateLearningMapRequest(goalId),
    onSuccess: (data) => {
      client.setQueryData([...learnerPathKey(goalId), 'map'], data)
      captureLearningEvent('learning_map_generated', {
        nodeCount: data.map.nodes.length,
      })
    },
  })
}
export function useGenerateLearningModuleMutation(goalId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (nodeId: string) =>
      generateLearningModuleRequest({ goalId, nodeId }),
    onSuccess: ({ module }) => {
      client.setQueryData([...learnerPathKey(goalId), 'modules', module.id], {
        module,
      })
      captureLearningEvent('module_generated', {
        activityCount: module.activities.length,
      })
    },
  })
}
export function useSubmitActivityMutation(activityId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: { responseText: string; idempotencyKey: string }) =>
      submitActivityRequest({ activityId, ...input }),
    onSuccess: ({ submission }) => {
      void client.invalidateQueries({
        queryKey: ['learner', 'activities', activityId, 'submissions'],
      })
      captureLearningEvent('activity_submitted', {
        result: submission.result,
        attempt: submission.attempt,
      })
    },
  })
}
