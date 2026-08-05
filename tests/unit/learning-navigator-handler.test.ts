import { beforeEach, describe, expect, test, vi } from 'vitest'
import { handleLearningNavigatorRequest } from '../../src/routes/api/ai/-server/learning-navigator-handler'
import type { LearningNavigatorEndpointDependencies } from '../../src/routes/api/ai/-server/learning-navigator-handler'

const logRequest = vi.fn()

const validBody = {
  messages: [{ role: 'user' as const, content: 'Help me learn TypeScript.' }],
}

function request(body: unknown = validBody) {
  return new Request('https://example.com/api/ai/learning-navigator', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-request-id': 'test-request-id',
    },
    body: JSON.stringify(body),
  })
}

function dependencies(
  overrides: Partial<LearningNavigatorEndpointDependencies> = {},
): LearningNavigatorEndpointDependencies {
  return {
    authenticate: async () => ({
      status: 'authenticated',
      userId: 'user-123',
    }),
    enforceRateLimit: async () => ({
      allowed: true,
      retryAfterSeconds: 0,
    }),
    hasAiConfig: () => true,
    generate: async () => ({ text: 'Start with the TypeScript handbook.' }),
    log: logRequest,
    ...overrides,
  }
}

describe('learning navigator endpoint handler', () => {
  beforeEach(() => {
    logRequest.mockClear()
  })

  test('returns a validated response with security and request headers', async () => {
    const response = await handleLearningNavigatorRequest(
      request(),
      dependencies(),
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({
      text: 'Start with the TypeScript handbook.',
    })
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('x-request-id')).toBe('test-request-id')
    expect(response.headers.get('x-correlation-id')).toBe('test-request-id')
    expect(logRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'api.ai.learning_navigator.success',
        metadata: { messageCount: 1, totalCharacters: 25 },
      }),
    )
    expect(JSON.stringify(logRequest.mock.calls)).not.toContain(
      'Help me learn TypeScript',
    )
  })

  test('rejects an unauthenticated request', async () => {
    const response = await handleLearningNavigatorRequest(
      request(),
      dependencies({ authenticate: async () => ({ status: 'unauthorized' }) }),
    )

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'unauthorized' })
  })

  test('returns 429 and retry-after when rate limited', async () => {
    const response = await handleLearningNavigatorRequest(
      request(),
      dependencies({
        enforceRateLimit: async () => ({
          allowed: false,
          retryAfterSeconds: 42,
        }),
      }),
    )

    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('42')
  })

  test('returns 503 when OpenAI is not configured', async () => {
    const generate = vi.fn()
    const response = await handleLearningNavigatorRequest(
      request(),
      dependencies({ hasAiConfig: () => false, generate }),
    )

    expect(response.status).toBe(503)
    expect(generate).not.toHaveBeenCalled()
  })

  test('returns 400 for an invalid request', async () => {
    const response = await handleLearningNavigatorRequest(
      request({ messages: [] }),
      dependencies(),
    )

    expect(response.status).toBe(400)
  })

  test('returns a sanitized 500 when generation fails', async () => {
    const response = await handleLearningNavigatorRequest(
      request(),
      dependencies({
        generate: async () => {
          throw new Error('provider secret failure')
        },
      }),
    )

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'internal_error' })
  })

  test('returns 500 when the generated response fails validation', async () => {
    const response = await handleLearningNavigatorRequest(
      request(),
      dependencies({ generate: async () => ({ text: '' }) }),
    )

    expect(response.status).toBe(500)
  })
})
