import { createFileRoute } from '@tanstack/react-router'
import {
  deleteCookie,
  getCookies,
  setCookie,
} from '@tanstack/react-start/server'
import { hasSupabaseConfig } from '#/lib/env'
import { hasMastraConfig } from '#/lib/env.server'
import { createSupabaseServerClient } from '#/integrations/supabase/server'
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
  if (!hasSupabaseConfig()) {
    return { status: 'unavailable' as const }
  }

  const supabase = createSupabaseServerClient({
    getAll: () =>
      Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
    set: (name, value, options) => setCookie(name, value, options),
    remove: (name, options) => deleteCookie(name, options),
  })
  const { data } = await supabase.auth.getUser()

  if (!data.user) {
    return { status: 'unauthorized' as const }
  }

  return { status: 'authenticated' as const, userId: data.user.id }
}
