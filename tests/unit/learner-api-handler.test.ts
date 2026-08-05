import { describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { handleLearnerApiRequest } from '../../src/routes/api/learner/-server/learner-api-handler'

const responseSchema = z.object({ value: z.string() })
const requestSchema = z.object({ value: z.string().min(1) })
const authenticated = vi.fn(async () => ({
  status: 'authenticated' as const,
  user: {
    id: '950a4609-bfaf-4d1f-a782-6a3f92e17cff',
    email: 'learner@example.com',
    displayName: 'Learner',
  },
}))
const allowed = vi.fn(async () => ({
  allowed: true,
  retryAfterSeconds: 0,
}))

describe('learner API boundary', () => {
  test('rejects an unauthenticated request with correlation headers', async () => {
    const response = await handleLearnerApiRequest(
      new Request('http://localhost/api/learner/profile'),
      {
        path: '/api/learner/profile',
        method: 'GET',
        action: 'test.profile',
        responseSchema,
        execute: vi.fn(),
        dependencies: {
          enforceRateLimit: allowed,
          authenticate: vi.fn(async () => ({
            status: 'unauthorized' as const,
          })),
        },
      },
    )

    expect(response.status).toBe(401)
    expect(response.headers.get('x-request-id')).toBeTruthy()
    expect(response.headers.get('x-correlation-id')).toBe(
      response.headers.get('x-request-id'),
    )
    await expect(response.json()).resolves.toEqual({ error: 'unauthorized' })
  })

  test('does not run a mutation when its JSON payload is invalid', async () => {
    const execute = vi.fn()
    const response = await handleLearnerApiRequest(
      new Request('http://localhost/api/learner/goals', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ value: '' }),
      }),
      {
        path: '/api/learner/goals',
        method: 'POST',
        action: 'test.goals',
        requestSchema,
        responseSchema,
        execute,
        dependencies: {
          enforceRateLimit: allowed,
          authenticate: authenticated,
        },
      },
    )

    expect(response.status).toBe(400)
    expect(execute).not.toHaveBeenCalled()
  })

  test('validates and returns a successful payload', async () => {
    const response = await handleLearnerApiRequest(
      new Request('http://localhost/api/learner/goals', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ value: 'goal' }),
      }),
      {
        path: '/api/learner/goals',
        method: 'POST',
        action: 'test.goals',
        requestSchema,
        responseSchema,
        successStatus: 201,
        execute: async (_user, input) => requestSchema.parse(input),
        dependencies: {
          enforceRateLimit: allowed,
          authenticate: authenticated,
        },
      },
    )

    expect(response.status).toBe(201)
    await expect(response.json()).resolves.toEqual({ value: 'goal' })
  })
})
