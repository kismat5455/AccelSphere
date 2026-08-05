import { createFileRoute } from '@tanstack/react-router'
import { learnerProfileResponseSchema } from '#/contracts/learner'
import { learnerProfileFormSchema } from '#/portals/learner/profile/schemas'
import {
  getLearnerProfile,
  saveLearnerProfile,
} from '#/portals/learner/profile/server'
import { handleLearnerApiRequest } from './-server/learner-api-handler'

const path = '/api/learner/profile'

export const Route = createFileRoute('/api/learner/profile')({
  server: {
    handlers: {
      GET: ({ request }: { request: Request }) =>
        handleLearnerApiRequest(request, {
          path,
          method: 'GET',
          action: 'api.learner_profile.get',
          responseSchema: learnerProfileResponseSchema,
          execute: async (user) => ({
            profile: await getLearnerProfile(user.id),
          }),
        }),
      PUT: ({ request }: { request: Request }) =>
        handleLearnerApiRequest(request, {
          path,
          method: 'PUT',
          action: 'api.learner_profile.save',
          requestSchema: learnerProfileFormSchema,
          responseSchema: learnerProfileResponseSchema,
          write: {
            action: 'learner_profile.save',
            resourceType: 'learner_profile',
            getResourceId: (payload) =>
              learnerProfileResponseSchema.parse(payload).profile?.userId,
          },
          execute: async (user, input) => ({
            profile: await saveLearnerProfile(
              user.id,
              learnerProfileFormSchema.parse(input),
            ),
          }),
        }),
    },
  },
})
