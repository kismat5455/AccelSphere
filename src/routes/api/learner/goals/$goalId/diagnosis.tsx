import { createFileRoute } from '@tanstack/react-router'
import { goalPathParamsSchema } from '#/contracts/learning-path'
import { diagnosisResponseSchema } from '#/portals/learner/path/schemas'
import { getDiagnosis } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute('/api/learner/goals/$goalId/diagnosis')({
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
          path: '/api/learner/goals/:goalId/diagnosis',
          method: 'GET',
          action: 'api.diagnosis.get',
          requestSchema: goalPathParamsSchema,
          readInput: () => params,
          responseSchema: diagnosisResponseSchema,
          execute: async (user, input) =>
            getDiagnosis(user.id, goalPathParamsSchema.parse(input).goalId),
        }),
    },
  },
})
