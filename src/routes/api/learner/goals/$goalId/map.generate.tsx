import { createFileRoute } from '@tanstack/react-router'
import { goalPathParamsSchema } from '#/contracts/learning-path'
import { learningMapResponseSchema } from '#/portals/learner/path/schemas'
import { generateLearningMap } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute('/api/learner/goals/$goalId/map/generate')(
  {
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
            path: '/api/learner/goals/:goalId/map/generate',
            method: 'POST',
            action: 'api.map.generate',
            requestSchema: goalPathParamsSchema,
            readInput: () => params,
            responseSchema: learningMapResponseSchema,
            write: {
              action: 'learning_map.generate',
              resourceType: 'learning_map',
              getResourceId: (payload) =>
                learningMapResponseSchema.parse(payload).map.id,
            },
            execute: async (user, input) =>
              generateLearningMap(
                user.id,
                goalPathParamsSchema.parse(input).goalId,
              ),
          }),
      },
    },
  },
)
