import '@tanstack/react-start/server-only'
import { setResponseHeader } from '@tanstack/react-start/server'
import { createSupabaseRequestClient } from '#/integrations/supabase/server'
import { hasSupabaseConfig } from '#/lib/env'
import { currentUserSchema } from './schemas'
import type { CurrentUser } from './schemas'

type SupabaseAuthenticationResult =
  | { status: 'authenticated'; user: CurrentUser }
  | { status: 'unauthorized' }
  | { status: 'unavailable' }

export async function authenticateSupabaseRequest(): Promise<SupabaseAuthenticationResult> {
  setAuthenticatedResponseHeaders()

  if (!hasSupabaseConfig()) {
    return { status: 'unavailable' }
  }

  try {
    const supabase = createSupabaseRequestClient()
    const { data, error } = await supabase.auth.getUser()

    if (error) {
      return isAuthorizationError(error)
        ? { status: 'unauthorized' }
        : { status: 'unavailable' }
    }

    return {
      status: 'authenticated',
      user: currentUserSchema.parse({
        id: data.user.id,
        email: data.user.email ?? null,
        displayName: readDisplayName(data.user.user_metadata),
      }),
    }
  } catch {
    return { status: 'unavailable' }
  }
}

export function setAuthenticatedResponseHeaders() {
  setResponseHeader(
    'cache-control',
    'private, no-cache, no-store, must-revalidate, max-age=0',
  )
  setResponseHeader('pragma', 'no-cache')
  setResponseHeader('expires', '0')
  setResponseHeader('vary', 'Cookie, Authorization')
}

function readDisplayName(metadata: unknown) {
  if (!metadata || typeof metadata !== 'object') return null

  const fullName = Reflect.get(metadata, 'full_name')
  const result = currentUserSchema.shape.displayName.safeParse(fullName)
  return result.success ? result.data : null
}

function isAuthorizationError(error: { status?: number }) {
  return error.status === 400 || error.status === 401 || error.status === 403
}
