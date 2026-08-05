import { z } from 'zod'
import { learnerApiErrorSchema } from './learner'
import { openApiRegistry } from './openapi'
import {
  diagnosisResponseSchema,
  diagnosticAnswerSchema,
  diagnosticResponseSchema,
  learningMapResponseSchema,
  learningModuleResponseSchema,
  submissionInputSchema,
  submissionResponseSchema,
  submissionsResponseSchema,
} from '#/portals/learner/path/schemas'

export const goalPathParamsSchema = z.object({ goalId: z.uuid() })
export const goalModuleParamsSchema = z.object({
  goalId: z.uuid(),
  moduleId: z.uuid(),
})
export const activityParamsSchema = z.object({ activityId: z.uuid() })
export const diagnosticAnswerRequestSchema = goalPathParamsSchema.extend({
  body: diagnosticAnswerSchema,
})
export const submissionRequestSchema = activityParamsSchema.extend({
  body: submissionInputSchema,
})

const goalParams = z.object({
  goalId: z.uuid().openapi({ param: { name: 'goalId', in: 'path' } }),
})
const moduleParams = goalParams.extend({
  moduleId: z.uuid().openapi({ param: { name: 'moduleId', in: 'path' } }),
})
const activityPathParams = z.object({
  activityId: z.uuid().openapi({ param: { name: 'activityId', in: 'path' } }),
})
const response = (description: string, schema: z.ZodType) => ({
  description,
  content: { 'application/json': { schema } },
})
const errors = {
  400: response('Invalid request', learnerApiErrorSchema),
  401: response('Session required', learnerApiErrorSchema),
  404: response('Not found', learnerApiErrorSchema),
  409: response('Version conflict', learnerApiErrorSchema),
  429: response('Rate limited', learnerApiErrorSchema),
  502: response('AI generation failed safely', learnerApiErrorSchema),
}

for (const [method, suffix, description] of [
  ['post', '/diagnostic/start', 'Start or resume the adaptive diagnostic'],
  ['get', '/diagnostic', 'Get the trusted diagnostic history'],
] as const)
  openApiRegistry.registerPath({
    method,
    path: `/api/learner/goals/{goalId}${suffix}`,
    description,
    request: { params: goalParams },
    responses: {
      200: response('Diagnostic session', diagnosticResponseSchema),
      ...errors,
    },
  })

openApiRegistry.registerPath({
  method: 'post',
  path: '/api/learner/goals/{goalId}/diagnostic/messages',
  description: 'Persist an answer and generate exactly one next turn',
  request: {
    params: goalParams,
    body: {
      required: true,
      content: { 'application/json': { schema: diagnosticAnswerSchema } },
    },
  },
  responses: {
    200: response('Updated diagnostic', diagnosticResponseSchema),
    ...errors,
  },
})
openApiRegistry.registerPath({
  method: 'post',
  path: '/api/learner/goals/{goalId}/diagnostic/complete',
  description: 'Complete diagnosis from trusted history',
  request: { params: goalParams },
  responses: {
    200: response('Root-cause diagnosis', diagnosisResponseSchema),
    ...errors,
  },
})
openApiRegistry.registerPath({
  method: 'get',
  path: '/api/learner/goals/{goalId}/diagnosis',
  request: { params: goalParams },
  responses: {
    200: response('Root-cause diagnosis', diagnosisResponseSchema),
    ...errors,
  },
})
for (const method of ['get', 'post'] as const)
  openApiRegistry.registerPath({
    method,
    path:
      method === 'post'
        ? '/api/learner/goals/{goalId}/map/generate'
        : '/api/learner/goals/{goalId}/map',
    request: { params: goalParams },
    responses: {
      200: response('Learning map', learningMapResponseSchema),
      ...errors,
    },
  })
openApiRegistry.registerPath({
  method: 'post',
  path: '/api/learner/goals/{goalId}/modules/{moduleId}/generate',
  request: { params: moduleParams },
  responses: {
    200: response('Generated module', learningModuleResponseSchema),
    ...errors,
  },
})
openApiRegistry.registerPath({
  method: 'get',
  path: '/api/learner/goals/{goalId}/modules/{moduleId}',
  request: { params: moduleParams },
  responses: {
    200: response('Learning module', learningModuleResponseSchema),
    ...errors,
  },
})
openApiRegistry.registerPath({
  method: 'get',
  path: '/api/learner/activities/{activityId}/submissions',
  request: { params: activityPathParams },
  responses: {
    200: response('Attempt history', submissionsResponseSchema),
    ...errors,
  },
})
openApiRegistry.registerPath({
  method: 'post',
  path: '/api/learner/activities/{activityId}/submissions',
  request: {
    params: activityPathParams,
    body: {
      required: true,
      content: { 'application/json': { schema: submissionInputSchema } },
    },
  },
  responses: {
    201: response('Evaluated submission', submissionResponseSchema),
    ...errors,
  },
})
