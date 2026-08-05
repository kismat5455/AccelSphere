import { json } from '@tanstack/react-start'
import type { z } from 'zod'
import { learnerApiErrorSchema } from '#/contracts/learner'
import { authenticateSupabaseRequest } from '#/lib/auth/server'
import type { CurrentUser } from '#/lib/auth/schemas'
import {
  addRequestId,
  createRequestContext,
  logBusinessEvent,
  logRequest,
} from '#/lib/observability/logging'
import { enforceRateLimit } from '#/lib/server/rate-limit'
import { applySecurityHeaders } from '#/lib/server/security'
import {
  LearnerConflictError,
  LearnerResourceNotFoundError,
  LearnerUpstreamError,
} from '#/portals/learner/common/server-errors'

type LearnerApiHandlerOptions = {
  path: string
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  action: string
  requestSchema?: z.ZodType
  readInput?: (request: Request) => Promise<unknown> | unknown
  responseSchema: z.ZodType
  successStatus?: 200 | 201
  write?: {
    action: string
    resourceType: string
    getResourceId?: (payload: unknown) => string | undefined
  }
  execute: (user: CurrentUser, input: unknown) => Promise<unknown>
  dependencies?: {
    authenticate?: typeof authenticateSupabaseRequest
    enforceRateLimit?: typeof enforceRateLimit
  }
}

export async function handleLearnerApiRequest(
  request: Request,
  options: LearnerApiHandlerOptions,
) {
  const context = createRequestContext({
    request,
    path: options.path,
    method: options.method,
  })
  const startedAt = Date.now()
  const headers = applySecurityHeaders()
  addRequestId(headers, context.requestId)
  const consumeRateLimit =
    options.dependencies?.enforceRateLimit ?? enforceRateLimit
  const authenticate =
    options.dependencies?.authenticate ?? authenticateSupabaseRequest
  const rateLimit = await consumeRateLimit(
    `learner:${options.path}:${context.ip ?? 'unknown'}`,
  )

  if (!rateLimit.allowed) {
    headers.set('retry-after', String(rateLimit.retryAfterSeconds))
    return errorResponse({
      context,
      headers,
      startedAt,
      action: `${options.action}.rate_limit`,
      error: 'rate_limited',
      status: 429,
    })
  }

  const authentication = await authenticate()
  if (authentication.status !== 'authenticated') {
    const unavailable = authentication.status === 'unavailable'
    return errorResponse({
      context,
      headers,
      startedAt,
      action: `${options.action}.${unavailable ? 'unavailable' : 'unauthorized'}`,
      error: unavailable ? 'service_unavailable' : 'unauthorized',
      status: unavailable ? 503 : 401,
    })
  }

  const actor = { id: authentication.user.id, role: 'learner' }
  const authenticatedContext = { ...context, actor }
  let input: unknown = undefined

  if (options.requestSchema) {
    try {
      input = options.requestSchema.parse(
        options.readInput
          ? await options.readInput(request)
          : await request.json(),
      )
    } catch (error) {
      return errorResponse({
        context: authenticatedContext,
        headers,
        startedAt,
        action: `${options.action}.invalid_request`,
        error: 'invalid_request',
        status: 400,
        cause: error,
      })
    }
  }

  try {
    const payload = options.responseSchema.parse(
      await options.execute(authentication.user, input),
    )
    const status = options.successStatus ?? 200

    logRequest({
      context: authenticatedContext,
      action: `${options.action}.success`,
      status,
      durationMs: Date.now() - startedAt,
    })
    if (options.write) {
      logBusinessEvent({
        requestId: context.requestId,
        action: options.write.action,
        actor,
        outcome: 'success',
        status,
        resource: {
          type: options.write.resourceType,
          id: options.write.getResourceId?.(payload),
        },
      })
    }

    return json(payload, { status, headers })
  } catch (error) {
    if (error instanceof LearnerResourceNotFoundError) {
      logRequest({
        context: authenticatedContext,
        action: `${options.action}.not_found`,
        status: 404,
        durationMs: Date.now() - startedAt,
      })
      if (options.write) {
        logBusinessEvent({
          requestId: context.requestId,
          action: options.write.action,
          actor,
          outcome: 'failure',
          status: 404,
          resource: { type: options.write.resourceType },
          error,
        })
      }

      return json(learnerApiErrorSchema.parse({ error: 'not_found' }), {
        status: 404,
        headers,
      })
    }

    if (
      error instanceof LearnerConflictError ||
      error instanceof LearnerUpstreamError
    ) {
      const status = error instanceof LearnerConflictError ? 409 : 502
      const code =
        error instanceof LearnerConflictError ? 'conflict' : 'upstream_error'
      logRequest({
        context: authenticatedContext,
        action: `${options.action}.${code}`,
        status,
        durationMs: Date.now() - startedAt,
        error,
      })
      return json(learnerApiErrorSchema.parse({ error: code }), {
        status,
        headers,
      })
    }

    logRequest({
      context: authenticatedContext,
      action: `${options.action}.failure`,
      status: 500,
      durationMs: Date.now() - startedAt,
      error,
    })
    if (options.write) {
      logBusinessEvent({
        requestId: context.requestId,
        action: options.write.action,
        actor,
        outcome: 'failure',
        status: 500,
        resource: { type: options.write.resourceType },
        error,
      })
    }

    return json(learnerApiErrorSchema.parse({ error: 'internal_error' }), {
      status: 500,
      headers,
    })
  }
}

function errorResponse({
  context,
  headers,
  startedAt,
  action,
  error,
  status,
  cause,
}: {
  context: ReturnType<typeof createRequestContext>
  headers: Headers
  startedAt: number
  action: string
  error: z.infer<typeof learnerApiErrorSchema>['error']
  status: 400 | 401 | 429 | 503
  cause?: unknown
}) {
  logRequest({
    context,
    action,
    status,
    durationMs: Date.now() - startedAt,
    error: cause,
  })

  return json(learnerApiErrorSchema.parse({ error }), { status, headers })
}
