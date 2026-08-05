import { createFileRoute } from '@tanstack/react-router'
import { learningSourceParamsSchema } from '#/contracts/sources'
import { learningSourceResponseSchema } from '#/portals/learner/sources/schemas'
import { deleteLearningSource } from '#/portals/learner/sources/server'
import { handleLearnerApiRequest } from '#/routes/api/learner/-server/learner-api-handler'

const path = '/api/learner/goals/:goalId/sources/:sourceId'

export const Route = createFileRoute(
  '/api/learner/goals/$goalId/sources/$sourceId',
)({
  server: {
    handlers: {
      DELETE: ({
        request,
        params,
      }: {
        request: Request
        params: { goalId: string; sourceId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path,
          method: 'DELETE',
          action: 'api.learning_source.delete',
          requestSchema: learningSourceParamsSchema,
          readInput: () => params,
          responseSchema: learningSourceResponseSchema,
          write: {
            action: 'learning_source.delete',
            resourceType: 'learning_source',
            getResourceId: (payload) =>
              learningSourceResponseSchema.parse(payload).source.id,
          },
          execute: async (user, input) => {
            const parsed = learningSourceParamsSchema.parse(input)
            return {
              source: await deleteLearningSource(
                user.id,
                parsed.goalId,
                parsed.sourceId,
              ),
            }
          },
        }),
    },
  },
})
