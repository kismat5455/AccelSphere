import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  learningSourceResponseSchema,
  textSourceFormSchema,
} from '#/portals/learner/sources/schemas'
import { createTextLearningSource } from '#/portals/learner/sources/server'
import { handleLearnerApiRequest } from '#/routes/api/learner/-server/learner-api-handler'

const path = '/api/learner/goals/:goalId/sources/text'
const requestSchema = z.object({ goalId: z.uuid(), body: textSourceFormSchema })

export const Route = createFileRoute('/api/learner/goals/$goalId/sources/text')(
  {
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
            action: 'api.learning_source.text_create',
            requestSchema,
            readInput: async () => ({
              goalId: params.goalId,
              body: await request.json(),
            }),
            responseSchema: learningSourceResponseSchema,
            successStatus: 201,
            write: {
              action: 'learning_source.create',
              resourceType: 'learning_source',
              getResourceId: (payload) =>
                learningSourceResponseSchema.parse(payload).source.id,
            },
            execute: async (user, input) => {
              const parsed = requestSchema.parse(input)
              return {
                source: await createTextLearningSource(
                  user.id,
                  parsed.goalId,
                  parsed.body,
                ),
              }
            },
          }),
      },
    },
  },
)
