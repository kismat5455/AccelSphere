import '@tanstack/react-start/server-only'
import { createServerClient } from '@supabase/ssr'
import {
  deleteCookie,
  getCookies,
  setCookie,
  setResponseHeader,
} from '@tanstack/react-start/server'
import type { CookieOptions } from '@supabase/ssr'
import { env, hasSupabaseConfig } from '#/lib/env'

interface CookieValue {
  name: string
  value: string
  options: CookieOptions
}

interface CookieAdapter {
  getAll: () => { name: string; value: string }[]
  setAll: (
    cookies: CookieValue[],
    responseHeaders: Record<string, string>,
  ) => void
}

function createSupabaseServerClient(cookies: CookieAdapter) {
  if (!hasSupabaseConfig()) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
    )
  }

  return createServerClient(
    env.VITE_SUPABASE_URL as string,
    env.VITE_SUPABASE_PUBLISHABLE_KEY as string,
    {
      cookies: {
        getAll: () => cookies.getAll(),
        setAll: (cookieList, responseHeaders) =>
          cookies.setAll(cookieList, responseHeaders),
      },
    },
  )
}

export function createSupabaseRequestClient() {
  return createSupabaseServerClient({
    getAll: () =>
      Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
    setAll: (cookieList, responseHeaders) => {
      for (const cookie of cookieList) {
        if (cookie.value) {
          setCookie(cookie.name, cookie.value, cookie.options)
        } else {
          deleteCookie(cookie.name, cookie.options)
        }
      }

      for (const [name, value] of Object.entries(responseHeaders)) {
        setResponseHeader(name, value)
      }
    },
  })
}
