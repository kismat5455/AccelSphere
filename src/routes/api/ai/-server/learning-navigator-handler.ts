import {
  learningNavigatorErrorSchema,
  learningNavigatorRequestSchema,
  learningNavigatorResponseSchema,
} from '#/contracts/learning-navigator'
import { addRequestId, createRequestContext } from '#/lib/observability/logging'
import type { logRequest } from '#/lib/observability/logging'
import { applySecurityHeaders } from '#/lib/server/security'

type AuthenticationResult =
  | { status: 'authenticated'; userId: string }
  | { status: 'unauthorized' }
  | { status: 'unavailable' }

type RateLimitResult = {
  allowed: boolean
  retryAfterSeconds: number
}

export type LearningNavigatorEndpointDependencies = {
  authenticate: () => Promise<AuthenticationResult>
  enforceRateLimit: (userId: string) => Promise<RateLimitResult>
  hasAiConfig: () => boolean
  generate: (
    messages: { role: 'user' | 'assistant'; content: string }[],
  ) => Promise<{ text: string }>
  log: typeof logRequest
}

export async function handleLearningNavigatorRequest(
  request: Request,
  dependencies: LearningNavigatorEndpointDependencies,
) {
  const context = createRequestContext({
    request,
    path: '/api/ai/learning-navigator',
    method: 'POST',
  })
  const headers = applySecurityHeaders()
  addRequestId(headers, context.requestId)
  const startedAt = Date.now()
  let activeContext = context

  try {
    const authentication = await dependencies.authenticate()

    if (authentication.status === 'unavailable') {
      return errorResponse({
        context,
        headers,
        startedAt,
        status: 503,
        error: 'service_unavailable',
        action: 'api.ai.learning_navigator.auth_unavailable',
        log: dependencies.log,
      })
    }

    if (authentication.status === 'unauthorized') {
      return errorResponse({
        context,
        headers,
        startedAt,
        status: 401,
        error: 'unauthorized',
        action: 'api.ai.learning_navigator.unauthorized',
        log: dependencies.log,
      })
    }

    const actorContext = {
      ...context,
      actor: { id: authentication.userId },
    }
    activeContext = actorContext
    const rateLimit = await dependencies.enforceRateLimit(authentication.userId)

    if (!rateLimit.allowed) {
      headers.set('retry-after', String(rateLimit.retryAfterSeconds))
      return errorResponse({
        context: actorContext,
        headers,
        startedAt,
        status: 429,
        error: 'rate_limited',
        action: 'api.ai.learning_navigator.rate_limit',
        log: dependencies.log,
      })
    }

    if (!dependencies.hasAiConfig()) {
      return errorResponse({
        context: actorContext,
        headers,
        startedAt,
        status: 503,
        error: 'service_unavailable',
        action: 'api.ai.learning_navigator.ai_unavailable',
        log: dependencies.log,
      })
    }

    let body: unknown

    try {
      body = await request.json()
    } catch {
      return errorResponse({
        context: actorContext,
        headers,
        startedAt,
        status: 400,
        error: 'invalid_request',
        action: 'api.ai.learning_navigator.validation_failure',
        log: dependencies.log,
      })
    }

    const parsedRequest = learningNavigatorRequestSchema.safeParse(body)

    if (!parsedRequest.success) {
      return errorResponse({
        context: actorContext,
        headers,
        startedAt,
        status: 400,
        error: 'invalid_request',
        action: 'api.ai.learning_navigator.validation_failure',
        metadata: { issueCount: parsedRequest.error.issues.length },
        log: dependencies.log,
      })
    }

    const result = await dependencies.generate(parsedRequest.data.messages)
    const payload = learningNavigatorResponseSchema.parse(result)
    const response = Response.json(payload, { headers })

    dependencies.log({
      context: actorContext,
      action: 'api.ai.learning_navigator.success',
      status: response.status,
      durationMs: Date.now() - startedAt,
      metadata: {
        messageCount: parsedRequest.data.messages.length,
        totalCharacters: parsedRequest.data.messages.reduce(
          (total, message) => total + message.content.length,
          0,
        ),
      },
    })

    return response
  } catch {
    return errorResponse({
      context: activeContext,
      headers,
      startedAt,
      status: 500,
      error: 'internal_error',
      action: 'api.ai.learning_navigator.failure',
      caughtError: new Error('Learning navigator request failed.'),
      log: dependencies.log,
    })
  }
}

function errorResponse({
  context,
  headers,
  startedAt,
  status,
  error,
  action,
  metadata,
  caughtError,
  log,
}: {
  context: ReturnType<typeof createRequestContext>
  headers: Headers
  startedAt: number
  status: 400 | 401 | 429 | 500 | 503
  error:
    | 'invalid_request'
    | 'unauthorized'
    | 'rate_limited'
    | 'service_unavailable'
    | 'internal_error'
  action: string
  metadata?: Record<string, unknown>
  caughtError?: unknown
  log: typeof logRequest
}) {
  const payload = learningNavigatorErrorSchema.parse({ error })
  const response = Response.json(payload, { status, headers })

  log({
    context,
    action,
    status,
    durationMs: Date.now() - startedAt,
    metadata,
    error: caughtError,
  })

  return response
}
