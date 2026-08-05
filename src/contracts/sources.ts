import { z } from 'zod'
import { learnerApiErrorSchema } from './learner'
import { openApiRegistry } from './openapi'
import {
  learningSourceResponseSchema,
  learningSourcesResponseSchema,
  textSourceFormSchema,
} from '#/portals/learner/sources/schemas'

export const learningSourceParamsSchema = z.object({
  goalId: z.uuid(),
  sourceId: z.uuid(),
})

const goalParams = z.object({
  goalId: z.uuid().openapi({ param: { name: 'goalId', in: 'path' } }),
})
const sourceParams = goalParams.extend({
  sourceId: z.uuid().openapi({ param: { name: 'sourceId', in: 'path' } }),
})

openApiRegistry.registerPath({
  method: 'get',
  path: '/api/learner/goals/{goalId}/sources',
  description: 'Lists evidence sources owned by the learner for one goal.',
  request: { params: goalParams },
  responses: {
    200: response('Learning sources', learningSourcesResponseSchema),
    401: errorResponse('Valid session required'),
    404: errorResponse('Goal not found'),
    429: errorResponse('Rate limit exceeded'),
  },
})

openApiRegistry.registerPath({
  method: 'post',
  path: '/api/learner/goals/{goalId}/sources/text',
  description: 'Adds plain-text evidence to an owned goal.',
  request: {
    params: goalParams,
    body: {
      required: true,
      content: { 'application/json': { schema: textSourceFormSchema } },
    },
  },
  responses: {
    201: response('Created text source', learningSourceResponseSchema),
    400: errorResponse('Invalid source payload'),
    401: errorResponse('Valid session required'),
    404: errorResponse('Goal not found'),
    429: errorResponse('Rate limit exceeded'),
  },
})

openApiRegistry.registerPath({
  method: 'post',
  path: '/api/learner/goals/{goalId}/sources/pdf/prepare',
  description: 'Validates and uploads a PDF into private Supabase Storage.',
  request: {
    params: goalParams,
    body: {
      required: true,
      content: {
        'multipart/form-data': {
          schema: z.object({
            title: z.string().min(1).max(160),
            file: z.string().openapi({ type: 'string', format: 'binary' }),
          }),
        },
      },
    },
  },
  responses: {
    201: response('Uploaded PDF source', learningSourceResponseSchema),
    400: errorResponse('Invalid PDF upload'),
    401: errorResponse('Valid session required'),
    404: errorResponse('Goal not found'),
    429: errorResponse('Rate limit exceeded'),
  },
})

openApiRegistry.registerPath({
  method: 'post',
  path: '/api/learner/goals/{goalId}/sources/{sourceId}/process',
  description: 'Extracts readable text from an uploaded PDF source.',
  request: { params: sourceParams },
  responses: {
    200: response('Processed PDF source', learningSourceResponseSchema),
    400: errorResponse('Invalid source identifier'),
    401: errorResponse('Valid session required'),
    404: errorResponse('Source not found'),
    429: errorResponse('Rate limit exceeded'),
  },
})

openApiRegistry.registerPath({
  method: 'delete',
  path: '/api/learner/goals/{goalId}/sources/{sourceId}',
  description:
    'Deletes owned source metadata and its stored PDF, when present.',
  request: { params: sourceParams },
  responses: {
    200: response('Deleted learning source', learningSourceResponseSchema),
    400: errorResponse('Invalid source identifier'),
    401: errorResponse('Valid session required'),
    404: errorResponse('Source not found'),
    429: errorResponse('Rate limit exceeded'),
  },
})

function response(description: string, schema: z.ZodType) {
  return { description, content: { 'application/json': { schema } } }
}

function errorResponse(description: string) {
  return response(description, learnerApiErrorSchema)
}
