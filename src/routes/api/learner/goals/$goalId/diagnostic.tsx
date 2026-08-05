import { createFileRoute } from '@tanstack/react-router'
import { goalPathParamsSchema } from '#/contracts/learning-path'
import { diagnosticResponseSchema } from '#/portals/learner/path/schemas'
import { getDiagnostic } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute('/api/learner/goals/$goalId/diagnostic')({
  server: {
    handlers: {
      GET: ({
        request,
        params,
      }: {
        request: Request
        params: { goalId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path: '/api/learner/goals/:goalId/diagnostic',
          method: 'GET',
          action: 'api.diagnostic.get',
          requestSchema: goalPathParamsSchema,
          readInput: () => params,
          responseSchema: diagnosticResponseSchema,
          execute: async (user, input) =>
            getDiagnostic(user.id, goalPathParamsSchema.parse(input).goalId),
        }),
    },
  },
})
