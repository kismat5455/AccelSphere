import { createServerFn } from '@tanstack/react-start'
import { createSupabaseRequestClient } from '#/integrations/supabase/server'
import { hasSupabaseConfig } from '#/lib/env'
import {
  authCodeExchangeInputSchema,
  authCodeExchangeResponseSchema,
} from './schemas'
import {
  authenticateSupabaseRequest,
  setAuthenticatedResponseHeaders,
} from './server'

export const getCurrentUserServerFn = createServerFn({
  method: 'GET',
}).handler(async () => {
  const authentication = await authenticateSupabaseRequest()
  return authentication.status === 'authenticated' ? authentication.user : null
})

export const exchangeSupabaseAuthCodeServerFn = createServerFn({
  method: 'POST',
})
  .validator(authCodeExchangeInputSchema)
  .handler(async ({ data }) => {
    setAuthenticatedResponseHeaders()

    if (!hasSupabaseConfig()) {
      return authCodeExchangeResponseSchema.parse({
        ok: false,
        error: 'service_unavailable',
      })
    }

    try {
      const supabase = createSupabaseRequestClient()
      const { error } = await supabase.auth.exchangeCodeForSession(data.code)

      return authCodeExchangeResponseSchema.parse(
        error ? { ok: false, error: 'confirmation_failed' } : { ok: true },
      )
    } catch {
      return authCodeExchangeResponseSchema.parse({
        ok: false,
        error: 'service_unavailable',
      })
    }
  })
