import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  learnerGoalParamsSchema,
  learnerGoalResponseSchema,
} from '#/contracts/learner'
import { learnerGoalFormSchema } from '#/portals/learner/goals/schemas'
import {
  getLearnerGoal,
  updateLearnerGoal,
} from '#/portals/learner/goals/server'
import { handleLearnerApiRequest } from '../-server/learner-api-handler'

const path = '/api/learner/goals/:goalId'
const updateRequestSchema = z.object({
  goalId: z.uuid(),
  body: learnerGoalFormSchema,
})

export const Route = createFileRoute('/api/learner/goals/$goalId')({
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
          action: 'api.learner_goal.get',
          requestSchema: learnerGoalParamsSchema,
          readInput: () => params,
          responseSchema: learnerGoalResponseSchema,
          execute: async (user, input) => ({
            goal: await getLearnerGoal(
              user.id,
              learnerGoalParamsSchema.parse(input).goalId,
            ),
          }),
        }),
      PATCH: ({
        request,
        params,
      }: {
        request: Request
        params: { goalId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path,
          method: 'PATCH',
          action: 'api.learner_goal.update',
          requestSchema: updateRequestSchema,
          readInput: async () => ({
            goalId: params.goalId,
            body: await request.json(),
          }),
          responseSchema: learnerGoalResponseSchema,
          write: {
            action: 'learning_goal.update',
            resourceType: 'learning_goal',
            getResourceId: (payload) =>
              learnerGoalResponseSchema.parse(payload).goal.id,
          },
          execute: async (user, input) => {
            const parsed = updateRequestSchema.parse(input)
            return {
              goal: await updateLearnerGoal(
                user.id,
                parsed.goalId,
                parsed.body,
              ),
            }
          },
        }),
    },
  },
})
