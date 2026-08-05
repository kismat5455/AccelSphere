import { createFileRoute } from '@tanstack/react-router'
import { diagnosticAnswerRequestSchema } from '#/contracts/learning-path'
import { diagnosticResponseSchema } from '#/portals/learner/path/schemas'
import { answerDiagnostic } from '#/portals/learner/path/server'
import { handleLearnerApiRequest } from '../../-server/learner-api-handler'

export const Route = createFileRoute(
  '/api/learner/goals/$goalId/diagnostic/messages',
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
          path: '/api/learner/goals/:goalId/diagnostic/messages',
          method: 'POST',
          action: 'api.diagnostic.answer',
          requestSchema: diagnosticAnswerRequestSchema,
          readInput: async () => ({
            goalId: params.goalId,
            body: await request.json(),
          }),
          responseSchema: diagnosticResponseSchema,
          write: {
            action: 'diagnostic.answer',
            resourceType: 'diagnostic_session',
          },
          execute: async (user, input) => {
            const parsed = diagnosticAnswerRequestSchema.parse(input)
            return answerDiagnostic(user.id, parsed.goalId, parsed.body)
          },
        }),
    },
  },
})
