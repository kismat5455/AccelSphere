import { learnerProfileResponseSchema } from '#/contracts/learner'
import { requestLearnerJson } from '../common/http'
import type { LearnerProfileFormInput } from './schemas'

export async function getLearnerProfileRequest() {
  return requestLearnerJson(
    '/api/learner/profile',
    learnerProfileResponseSchema,
  )
}

export async function saveLearnerProfileRequest(
  input: LearnerProfileFormInput,
) {
  return requestLearnerJson(
    '/api/learner/profile',
    learnerProfileResponseSchema,
    { method: 'PUT', body: JSON.stringify(input) },
  )
}
