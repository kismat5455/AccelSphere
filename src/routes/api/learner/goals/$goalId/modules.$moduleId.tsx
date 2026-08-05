import { createFileRoute } from '@tanstack/react-router'
import { goalModuleParamsSchema } from '#/contracts/learning-path'
import { learningModuleResponseSchema } from '#/portals/learner/path/schemas'
import { getModule } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute(
  '/api/learner/goals/$goalId/modules/$moduleId',
)({
  server: {
    handlers: {
      GET: ({
        request,
        params,
      }: {
        request: Request
        params: { goalId: string; moduleId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path: '/api/learner/goals/:goalId/modules/:moduleId',
          method: 'GET',
          action: 'api.module.get',
          requestSchema: goalModuleParamsSchema,
          readInput: () => params,
          responseSchema: learningModuleResponseSchema,
          execute: async (user, input) => {
            const parsed = goalModuleParamsSchema.parse(input)
            return getModule(user.id, parsed.goalId, parsed.moduleId)
          },
        }),
    },
  },
})
