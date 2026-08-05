import { createFileRoute } from '@tanstack/react-router'
import { goalPathParamsSchema } from '#/contracts/learning-path'
import { diagnosticResponseSchema } from '#/portals/learner/path/schemas'
import { startDiagnostic } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute(
  '/api/learner/goals/$goalId/diagnostic/start',
)({
  server: {
    handlers: {
      POST: ({
        request,
        params,
      }: {
        request: Request
        params: { goalId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path: '/api/learner/goals/:goalId/diagnostic/start',
          method: 'POST',
          action: 'api.diagnostic.start',
          requestSchema: goalPathParamsSchema,
          readInput: () => params,
          responseSchema: diagnosticResponseSchema,
          write: {
            action: 'diagnostic.start',
            resourceType: 'diagnostic_session',
            getResourceId: (payload) =>
              diagnosticResponseSchema.parse(payload).session.id,
          },
          execute: async (user, input) =>
            startDiagnostic(user.id, goalPathParamsSchema.parse(input).goalId),
        }),
    },
  },
})
