import { requestLearnerJson } from '../common/http'
import {
  diagnosisResponseSchema,
  diagnosticResponseSchema,
  learningMapResponseSchema,
  learningModuleResponseSchema,
  submissionResponseSchema,
  submissionsResponseSchema,
} from './schemas'

const goalPath = (goalId: string) =>
  `/api/learner/goals/${encodeURIComponent(goalId)}`
export const startDiagnosticRequest = (goalId: string) =>
  requestLearnerJson(
    `${goalPath(goalId)}/diagnostic/start`,
    diagnosticResponseSchema,
    { method: 'POST' },
  )
export const getDiagnosticRequest = (goalId: string) =>
  requestLearnerJson(`${goalPath(goalId)}/diagnostic`, diagnosticResponseSchema)
export const answerDiagnosticRequest = ({
  goalId,
  ...body
}: {
  goalId: string
  answer: string
  idempotencyKey: string
  expectedVersion: number
}) =>
  requestLearnerJson(
    `${goalPath(goalId)}/diagnostic/messages`,
    diagnosticResponseSchema,
    { method: 'POST', body: JSON.stringify(body) },
  )
export const completeDiagnosticRequest = (goalId: string) =>
  requestLearnerJson(
    `${goalPath(goalId)}/diagnostic/complete`,
    diagnosisResponseSchema,
    { method: 'POST' },
  )
export const getDiagnosisRequest = (goalId: string) =>
  requestLearnerJson(`${goalPath(goalId)}/diagnosis`, diagnosisResponseSchema)
export const getLearningMapRequest = (goalId: string) =>
  requestLearnerJson(`${goalPath(goalId)}/map`, learningMapResponseSchema)
export const generateLearningMapRequest = (goalId: string) =>
  requestLearnerJson(
    `${goalPath(goalId)}/map/generate`,
    learningMapResponseSchema,
    { method: 'POST' },
  )
export const getLearningModuleRequest = ({
  goalId,
  moduleId,
}: {
  goalId: string
  moduleId: string
}) =>
  requestLearnerJson(
    `${goalPath(goalId)}/modules/${encodeURIComponent(moduleId)}`,
    learningModuleResponseSchema,
  )
export const generateLearningModuleRequest = ({
  goalId,
  nodeId,
}: {
  goalId: string
  nodeId: string
}) =>
  requestLearnerJson(
    `${goalPath(goalId)}/modules/${encodeURIComponent(nodeId)}/generate`,
    learningModuleResponseSchema,
    { method: 'POST' },
  )
export const listActivitySubmissionsRequest = (activityId: string) =>
  requestLearnerJson(
    `/api/learner/activities/${encodeURIComponent(activityId)}/submissions`,
    submissionsResponseSchema,
  )
export const submitActivityRequest = ({
  activityId,
  ...body
}: {
  activityId: string
  responseText: string
  idempotencyKey: string
}) =>
  requestLearnerJson(
    `/api/learner/activities/${encodeURIComponent(activityId)}/submissions`,
    submissionResponseSchema,
    { method: 'POST', body: JSON.stringify(body) },
  )
