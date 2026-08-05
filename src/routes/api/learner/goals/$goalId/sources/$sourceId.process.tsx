import { createFileRoute } from '@tanstack/react-router'
import { learningSourceParamsSchema } from '#/contracts/sources'
import { learningSourceResponseSchema } from '#/portals/learner/sources/schemas'
import { processPdfLearningSource } from '#/portals/learner/sources/server'
import { handleLearnerApiRequest } from '#/routes/api/learner/-server/learner-api-handler'

const path = '/api/learner/goals/:goalId/sources/:sourceId/process'

export const Route = createFileRoute(
  '/api/learner/goals/$goalId/sources/$sourceId/process',
)({
  server: {
    handlers: {
      POST: ({
        request,
        params,
      }: {
        request: Request
        params: { goalId: string; sourceId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path,
          method: 'POST',
          action: 'api.learning_source.process',
          requestSchema: learningSourceParamsSchema,
          readInput: () => params,
          responseSchema: learningSourceResponseSchema,
          write: {
            action: 'learning_source.process',
            resourceType: 'learning_source',
            getResourceId: (payload) =>
              learningSourceResponseSchema.parse(payload).source.id,
          },
          execute: async (user, input) => {
            const parsed = learningSourceParamsSchema.parse(input)
            return {
              source: await processPdfLearningSource(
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
