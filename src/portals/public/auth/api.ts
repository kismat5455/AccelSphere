import { getSupabaseBrowserClient } from '#/integrations/supabase/client'
import { publicSignInSchema, publicSignUpSchema } from './schemas'
import type { PublicSignInInput, PublicSignUpInput } from './schemas'

export async function signInPublicUser(input: PublicSignInInput) {
  const credentials = publicSignInSchema.parse(input)
  const { data, error } =
    await getSupabaseBrowserClient().auth.signInWithPassword(credentials)

  if (error) throw error

  return data
}

export async function signUpPublicUser(input: PublicSignUpInput) {
  const credentials = publicSignUpSchema.parse(input)
  const emailRedirectTo = new URL(
    '/auth/callback?next=/app',
    window.location.origin,
  ).toString()
  const { data, error } = await getSupabaseBrowserClient().auth.signUp({
    email: credentials.email,
    password: credentials.password,
    options: {
      emailRedirectTo,
      data: {
        full_name: credentials.fullName,
      },
    },
  })

  if (error) throw error

  return data
}
