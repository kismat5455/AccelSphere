import { createFileRoute } from '@tanstack/react-router'
import {
  learnerGoalResponseSchema,
  learnerGoalsResponseSchema,
} from '#/contracts/learner'
import { learnerGoalFormSchema } from '#/portals/learner/goals/schemas'
import {
  createLearnerGoal,
  listLearnerGoals,
} from '#/portals/learner/goals/server'
import { handleLearnerApiRequest } from './-server/learner-api-handler'

const path = '/api/learner/goals'

export const Route = createFileRoute('/api/learner/goals')({
  server: {
    handlers: {
      GET: ({ request }: { request: Request }) =>
        handleLearnerApiRequest(request, {
          path,
          method: 'GET',
          action: 'api.learner_goals.list',
          responseSchema: learnerGoalsResponseSchema,
          execute: async (user) => ({ goals: await listLearnerGoals(user.id) }),
        }),
      POST: ({ request }: { request: Request }) =>
        handleLearnerApiRequest(request, {
          path,
          method: 'POST',
          action: 'api.learner_goals.create',
          requestSchema: learnerGoalFormSchema,
          responseSchema: learnerGoalResponseSchema,
          successStatus: 201,
          write: {
            action: 'learning_goal.create',
            resourceType: 'learning_goal',
            getResourceId: (payload) =>
              learnerGoalResponseSchema.parse(payload).goal.id,
          },
          execute: async (user, input) => ({
            goal: await createLearnerGoal(
              user.id,
              learnerGoalFormSchema.parse(input),
            ),
          }),
        }),
    },
  },
})
