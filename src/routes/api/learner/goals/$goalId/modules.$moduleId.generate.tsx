import { createFileRoute } from '@tanstack/react-router'
import { goalModuleParamsSchema } from '#/contracts/learning-path'
import { learningModuleResponseSchema } from '#/portals/learner/path/schemas'
import { generateModuleForNode } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute(
  '/api/learner/goals/$goalId/modules/$moduleId/generate',
)({
  server: {
    handlers: {
      POST: ({
        request,
        params,
      }: {
        request: Request
        params: { goalId: string; moduleId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path: '/api/learner/goals/:goalId/modules/:moduleId/generate',
          method: 'POST',
          action: 'api.module.generate',
          requestSchema: goalModuleParamsSchema,
          readInput: () => params,
          responseSchema: learningModuleResponseSchema,
          write: {
            action: 'learning_module.generate',
            resourceType: 'learning_module',
            getResourceId: (payload) =>
              learningModuleResponseSchema.parse(payload).module.id,
          },
          execute: async (user, input) => {
            const parsed = goalModuleParamsSchema.parse(input)
            return generateModuleForNode(
              user.id,
              parsed.goalId,
              parsed.moduleId,
            )
          },
        }),
    },
  },
})
