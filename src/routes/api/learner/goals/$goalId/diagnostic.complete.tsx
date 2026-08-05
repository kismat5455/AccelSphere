import { createFileRoute } from '@tanstack/react-router'
import { goalPathParamsSchema } from '#/contracts/learning-path'
import { diagnosisResponseSchema } from '#/portals/learner/path/schemas'
import { completeDiagnostic } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute(
  '/api/learner/goals/$goalId/diagnostic/complete',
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
          path: '/api/learner/goals/:goalId/diagnostic/complete',
          method: 'POST',
          action: 'api.diagnostic.complete',
          requestSchema: goalPathParamsSchema,
          readInput: () => params,
          responseSchema: diagnosisResponseSchema,
          write: { action: 'diagnosis.create', resourceType: 'diagnosis' },
          execute: async (user, input) =>
            completeDiagnostic(
              user.id,
              goalPathParamsSchema.parse(input).goalId,
            ),
        }),
    },
  },
})
