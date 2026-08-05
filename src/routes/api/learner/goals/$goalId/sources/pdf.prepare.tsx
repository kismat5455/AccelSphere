import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import {
  learningSourceResponseSchema,
  pdfSourceMetadataSchema,
} from '#/portals/learner/sources/schemas'
import { preparePdfLearningSource } from '#/portals/learner/sources/server'
import { handleLearnerApiRequest } from '#/routes/api/learner/-server/learner-api-handler'

const path = '/api/learner/goals/:goalId/sources/pdf/prepare'
const requestSchema = z.object({
  goalId: z.uuid(),
  metadata: pdfSourceMetadataSchema,
  file: z.custom<File>((value) => value instanceof File),
})

export const Route = createFileRoute(
  '/api/learner/goals/$goalId/sources/pdf/prepare',
)({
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
          action: 'api.learning_source.pdf_prepare',
          requestSchema,
          readInput: async () => {
            const formData = await request.formData()
            const file = formData.get('file')
            return {
              goalId: params.goalId,
              metadata: {
                title: formData.get('title'),
                filename: file instanceof File ? file.name : '',
                mimeType: file instanceof File ? file.type : '',
                sizeBytes: file instanceof File ? file.size : 0,
              },
              file,
            }
          },
          responseSchema: learningSourceResponseSchema,
          successStatus: 201,
          write: {
            action: 'learning_source.pdf_prepare',
            resourceType: 'learning_source',
            getResourceId: (payload) =>
              learningSourceResponseSchema.parse(payload).source.id,
          },
          execute: async (user, input) => {
            const parsed = requestSchema.parse(input)
            return {
              source: await preparePdfLearningSource({
                userId: user.id,
                goalId: parsed.goalId,
                metadata: parsed.metadata,
                bytes: new Uint8Array(await parsed.file.arrayBuffer()),
              }),
            }
          },
        }),
    },
  },
})
