import { createFileRoute } from '@tanstack/react-router'
import { hasMastraConfig } from '#/lib/env.server'
import { authenticateSupabaseRequest } from '#/lib/auth/server'
import { logRequest } from '#/lib/observability/logging'
import { enforceAiRateLimit } from '#/lib/server/rate-limit'
import { learningNavigatorAgent } from '#/mastra'
import { handleLearningNavigatorRequest } from './-server/learning-navigator-handler'

export const Route = createFileRoute('/api/ai/learning-navigator')({
  server: {
    handlers: {
      POST: ({ request }: { request: Request }) =>
        handleLearningNavigatorRequest(request, {
          authenticate: authenticateSupabaseUser,
          enforceRateLimit: (userId) =>
            enforceAiRateLimit(`learning-navigator:${userId}`),
          hasAiConfig: hasMastraConfig,
          log: logRequest,
          generate: async (messages) => {
            const mastraMessages = messages.map((message) =>
              message.role === 'user'
                ? { role: 'user' as const, content: message.content }
                : { role: 'assistant' as const, content: message.content },
            )
            const result = await learningNavigatorAgent.generate(mastraMessages)
            return { text: result.text }
          },
        }),
    },
  },
})

async function authenticateSupabaseUser() {
  const authentication = await authenticateSupabaseRequest()

  return authentication.status === 'authenticated'
    ? {
        status: 'authenticated' as const,
        userId: authentication.user.id,
      }
    : authentication
}
