import { z } from 'zod'
import { openApiRegistry } from './openapi'

const learningNavigatorMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(4_000),
})

export const learningNavigatorRequestSchema = z
  .object({
    messages: z.array(learningNavigatorMessageSchema).min(1).max(20),
  })
  .superRefine(({ messages }, context) => {
    const totalCharacters = messages.reduce(
      (total, message) => total + message.content.length,
      0,
    )

    if (totalCharacters > 12_000) {
      context.addIssue({
        code: 'custom',
        path: ['messages'],
        message: 'Conversation content must not exceed 12,000 characters.',
      })
    }

    if (messages.at(-1)?.role !== 'user') {
      context.addIssue({
        code: 'custom',
        path: ['messages'],
        message: 'The final message must be from the user.',
      })
    }
  })

export const learningNavigatorResponseSchema = z.object({
  text: z.string().trim().min(1),
})

export const learningNavigatorErrorSchema = z.object({
  error: z.enum([
    'invalid_request',
    'unauthorized',
    'rate_limited',
    'service_unavailable',
    'internal_error',
  ]),
})

openApiRegistry.registerPath({
  method: 'post',
  path: '/api/ai/learning-navigator',
  description:
    'Generates stateless learning guidance for an authenticated Supabase user.',
  request: {
    body: {
      required: true,
      content: {
        'application/json': { schema: learningNavigatorRequestSchema },
      },
    },
  },
  responses: {
    200: {
      description: 'Learning navigator response',
      content: {
        'application/json': { schema: learningNavigatorResponseSchema },
      },
    },
    400: errorResponse('Invalid request payload'),
    401: errorResponse('Valid Supabase session required'),
    429: errorResponse('Per-user AI rate limit exceeded'),
    500: errorResponse('AI generation failed'),
    503: errorResponse('AI or authentication service is not configured'),
  },
})

function errorResponse(description: string) {
  return {
    description,
    content: {
      'application/json': { schema: learningNavigatorErrorSchema },
    },
  }
}
