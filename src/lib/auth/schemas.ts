import { z } from 'zod'

export const currentUserSchema = z.object({
  id: z.uuid(),
  email: z.email().nullable(),
  displayName: z.string().trim().min(1).max(80).nullable(),
})

export const authCallbackSearchSchema = z.object({
  code: z.string().trim().min(1).max(2_048).optional(),
  next: z.literal('/app').default('/app'),
})

export const signInSearchSchema = z.object({
  redirect: z.literal('/app').default('/app'),
  authError: z.enum(['confirmation_failed', 'service_unavailable']).optional(),
})

export const authCodeExchangeInputSchema = z.object({
  code: z.string().trim().min(1).max(2_048),
})

export const authCodeExchangeResponseSchema = z.object({
  ok: z.boolean(),
  error: z.enum(['confirmation_failed', 'service_unavailable']).optional(),
})

export type CurrentUser = z.infer<typeof currentUserSchema>
export type SignInAuthError = z.infer<typeof signInSearchSchema>['authError']
