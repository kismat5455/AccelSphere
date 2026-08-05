import { createFileRoute } from '@tanstack/react-router'
import {
  activityParamsSchema,
  submissionRequestSchema,
} from '#/contracts/learning-path'
import {
  submissionResponseSchema,
  submissionsResponseSchema,
} from '#/portals/learner/path/schemas'
import { listSubmissions, submitActivity } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../-server/learner-api-handler'

export const Route = createFileRoute(
  '/api/learner/activities/$activityId/submissions',
)({
  server: {
    handlers: {
      GET: ({
        request,
        params,
      }: {
        request: Request
        params: { activityId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path: '/api/learner/activities/:activityId/submissions',
          method: 'GET',
          action: 'api.submission.list',
          requestSchema: activityParamsSchema,
          readInput: () => params,
          responseSchema: submissionsResponseSchema,
          execute: async (user, input) =>
            listSubmissions(
              user.id,
              activityParamsSchema.parse(input).activityId,
            ),
        }),
      POST: ({
        request,
        params,
      }: {
        request: Request
        params: { activityId: string }
      }) =>
        handleLearnerApiRequest(request, {
          path: '/api/learner/activities/:activityId/submissions',
          method: 'POST',
          action: 'api.submission.create',
          requestSchema: submissionRequestSchema,
          readInput: async () => ({
            activityId: params.activityId,
            body: await request.json(),
          }),
          responseSchema: submissionResponseSchema,
          successStatus: 201,
          write: {
            action: 'activity_submission.create',
            resourceType: 'activity_submission',
            getResourceId: (payload) =>
              submissionResponseSchema.parse(payload).submission.id,
          },
          execute: async (user, input) => {
            const parsed = submissionRequestSchema.parse(input)
            return submitActivity(user.id, parsed.activityId, parsed.body)
          },
        }),
    },
  },
})
