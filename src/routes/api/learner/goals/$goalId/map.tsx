import { createFileRoute } from '@tanstack/react-router'
import { goalPathParamsSchema } from '#/contracts/learning-path'
import { learningMapResponseSchema } from '#/portals/learner/path/schemas'
import { getLearningMap } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute('/api/learner/goals/$goalId/map')({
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
          path: '/api/learner/goals/:goalId/map',
          method: 'GET',
          action: 'api.map.get',
          requestSchema: goalPathParamsSchema,
          readInput: () => params,
          responseSchema: learningMapResponseSchema,
          execute: async (user, input) =>
            getLearningMap(user.id, goalPathParamsSchema.parse(input).goalId),
        }),
    },
  },
})
