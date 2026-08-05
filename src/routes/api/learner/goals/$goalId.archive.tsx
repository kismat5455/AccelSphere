import { createFileRoute } from '@tanstack/react-router'
import {
  learnerGoalParamsSchema,
  learnerGoalResponseSchema,
} from '#/contracts/learner'
import { archiveLearnerGoal } from '#/portals/learner/goals/server'
import { handleLearnerApiRequest } from '../-server/learner-api-handler'

const path = '/api/learner/goals/:goalId/archive'

export const Route = createFileRoute('/api/learner/goals/$goalId/archive')({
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
          path,
          method: 'POST',
          action: 'api.learner_goal.archive',
          requestSchema: learnerGoalParamsSchema,
          readInput: () => params,
          responseSchema: learnerGoalResponseSchema,
          write: {
            action: 'learning_goal.archive',
            resourceType: 'learning_goal',
            getResourceId: (payload) =>
              learnerGoalResponseSchema.parse(payload).goal.id,
          },
          execute: async (user, input) => ({
            goal: await archiveLearnerGoal(
              user.id,
              learnerGoalParamsSchema.parse(input).goalId,
            ),
          }),
        }),
    },
  },
})
