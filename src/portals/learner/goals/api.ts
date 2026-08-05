import {
  learnerGoalResponseSchema,
  learnerGoalsResponseSchema,
} from '#/contracts/learner'
import { requestLearnerJson } from '../common/http'
import type { LearnerGoalFormInput } from './schemas'

export async function listLearnerGoalsRequest() {
  return requestLearnerJson('/api/learner/goals', learnerGoalsResponseSchema)
}

export async function createLearnerGoalRequest(input: LearnerGoalFormInput) {
  return requestLearnerJson('/api/learner/goals', learnerGoalResponseSchema, {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export async function getLearnerGoalRequest(goalId: string) {
  return requestLearnerJson(
    `/api/learner/goals/${encodeURIComponent(goalId)}`,
    learnerGoalResponseSchema,
  )
}

export async function updateLearnerGoalRequest({
  goalId,
  input,
}: {
  goalId: string
  input: LearnerGoalFormInput
}) {
  return requestLearnerJson(
    `/api/learner/goals/${encodeURIComponent(goalId)}`,
    learnerGoalResponseSchema,
    { method: 'PATCH', body: JSON.stringify(input) },
  )
}

export async function archiveLearnerGoalRequest(goalId: string) {
  return requestLearnerJson(
    `/api/learner/goals/${encodeURIComponent(goalId)}/archive`,
    learnerGoalResponseSchema,
    { method: 'POST' },
  )
}
