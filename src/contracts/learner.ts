import { z } from 'zod'
import {
  learnerGoalFormSchema,
  learnerGoalSchema,
} from '#/portals/learner/goals/schemas'
import {
  learnerProfileFormSchema,
  learnerProfileSchema,
} from '#/portals/learner/profile/schemas'
import { openApiRegistry } from './openapi'

export const learnerApiErrorSchema = z.object({
  error: z.enum([
    'invalid_request',
    'unauthorized',
    'not_found',
    'conflict',
    'rate_limited',
    'service_unavailable',
    'upstream_error',
    'internal_error',
  ]),
})

export const learnerProfileResponseSchema = z.object({
  profile: learnerProfileSchema.nullable(),
})

export const learnerGoalsResponseSchema = z.object({
  goals: z.array(learnerGoalSchema),
})

export const learnerGoalResponseSchema = z.object({
  goal: learnerGoalSchema,
})

export const learnerGoalParamsSchema = z.object({
  goalId: z.uuid(),
})

registerProfilePaths()
registerGoalPaths()

function registerProfilePaths() {
  openApiRegistry.registerPath({
    method: 'get',
    path: '/api/learner/profile',
    description: 'Returns the authenticated learner profile, when one exists.',
    responses: {
      200: response('Learner profile', learnerProfileResponseSchema),
      401: errorResponse('Valid Supabase session required'),
      429: errorResponse('Rate limit exceeded'),
      503: errorResponse('Authentication or database is unavailable'),
    },
  })

  openApiRegistry.registerPath({
    method: 'put',
    path: '/api/learner/profile',
    description: 'Creates or replaces the authenticated learner profile.',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: learnerProfileFormSchema },
        },
      },
    },
    responses: {
      200: response('Saved learner profile', learnerProfileResponseSchema),
      400: errorResponse('Invalid profile payload'),
      401: errorResponse('Valid Supabase session required'),
      429: errorResponse('Rate limit exceeded'),
      503: errorResponse('Authentication or database is unavailable'),
    },
  })
}

function registerGoalPaths() {
  openApiRegistry.registerPath({
    method: 'get',
    path: '/api/learner/goals',
    description: 'Lists goals owned by the authenticated learner.',
    responses: {
      200: response('Learner goals', learnerGoalsResponseSchema),
      401: errorResponse('Valid Supabase session required'),
      429: errorResponse('Rate limit exceeded'),
      503: errorResponse('Authentication or database is unavailable'),
    },
  })

  openApiRegistry.registerPath({
    method: 'post',
    path: '/api/learner/goals',
    description: 'Creates a goal owned by the authenticated learner.',
    request: {
      body: {
        required: true,
        content: {
          'application/json': { schema: learnerGoalFormSchema },
        },
      },
    },
    responses: {
      201: response('Created learner goal', learnerGoalResponseSchema),
      400: errorResponse('Invalid goal payload'),
      401: errorResponse('Valid Supabase session required'),
      429: errorResponse('Rate limit exceeded'),
      503: errorResponse('Authentication or database is unavailable'),
    },
  })

  openApiRegistry.registerPath({
    method: 'get',
    path: '/api/learner/goals/{goalId}',
    description: 'Returns one goal owned by the authenticated learner.',
    request: {
      params: z.object({
        goalId: z.uuid().openapi({ param: { name: 'goalId', in: 'path' } }),
      }),
    },
    responses: {
      200: response('Learner goal', learnerGoalResponseSchema),
      400: errorResponse('Invalid goal identifier'),
      401: errorResponse('Valid Supabase session required'),
      404: errorResponse('Goal not found'),
      429: errorResponse('Rate limit exceeded'),
      503: errorResponse('Authentication or database is unavailable'),
    },
  })

  openApiRegistry.registerPath({
    method: 'patch',
    path: '/api/learner/goals/{goalId}',
    description: 'Updates the editable fields of an owned learner goal.',
    request: {
      params: z.object({
        goalId: z.uuid().openapi({ param: { name: 'goalId', in: 'path' } }),
      }),
      body: {
        required: true,
        content: { 'application/json': { schema: learnerGoalFormSchema } },
      },
    },
    responses: {
      200: response('Updated learner goal', learnerGoalResponseSchema),
      400: errorResponse('Invalid goal payload'),
      401: errorResponse('Valid Supabase session required'),
      404: errorResponse('Goal not found'),
      429: errorResponse('Rate limit exceeded'),
      503: errorResponse('Authentication or database is unavailable'),
    },
  })

  openApiRegistry.registerPath({
    method: 'post',
    path: '/api/learner/goals/{goalId}/archive',
    description: 'Archives a goal owned by the authenticated learner.',
    request: {
      params: z.object({
        goalId: z.uuid().openapi({ param: { name: 'goalId', in: 'path' } }),
      }),
    },
    responses: {
      200: response('Archived learner goal', learnerGoalResponseSchema),
      400: errorResponse('Invalid goal identifier'),
      401: errorResponse('Valid Supabase session required'),
      404: errorResponse('Goal not found'),
      429: errorResponse('Rate limit exceeded'),
      503: errorResponse('Authentication or database is unavailable'),
    },
  })
}

function response(description: string, schema: z.ZodType) {
  return {
    description,
    content: { 'application/json': { schema } },
  }
}

function errorResponse(description: string) {
  return response(description, learnerApiErrorSchema)
}
