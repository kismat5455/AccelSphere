import { createFileRoute } from '@tanstack/react-router'
import { learnerGoalParamsSchema } from '#/contracts/learner'
import { learningSourcesResponseSchema } from '#/portals/learner/sources/schemas'
import { listLearningSources } from '#/portals/learner/sources/server'
import { handleLearnerApiRequest } from '#/routes/api/learner/-server/learner-api-handler'

const path = '/api/learner/goals/:goalId/sources'

export const Route = createFileRoute('/api/learner/goals/$goalId/sources')({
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
          path,
          method: 'GET',
          action: 'api.learning_sources.list',
          requestSchema: learnerGoalParamsSchema,
          readInput: () => params,
          responseSchema: learningSourcesResponseSchema,
          execute: async (user, input) => ({
            sources: await listLearningSources(
              user.id,
              learnerGoalParamsSchema.parse(input).goalId,
            ),
          }),
        }),
    },
  },
})
