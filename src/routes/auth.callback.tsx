import { createFileRoute, redirect } from '@tanstack/react-router'
import { exchangeSupabaseAuthCodeServerFn } from '#/lib/auth/functions'
import { authCallbackSearchSchema } from '#/lib/auth/schemas'

export const Route = createFileRoute('/auth/callback')({
  validateSearch: authCallbackSearchSchema,
  beforeLoad: async ({ search }) => {
    if (!search.code) {
      throw redirect({
        to: '/signin',
        search: {
          redirect: '/app',
          authError: 'confirmation_failed',
        },
      })
    }

    const result = await exchangeSupabaseAuthCodeServerFn({
      data: { code: search.code },
    })

    if (!result.ok) {
      throw redirect({
        to: '/signin',
        search: {
          redirect: '/app',
          authError: result.error ?? 'confirmation_failed',
        },
      })
    }

    throw redirect({ to: search.next })
  },
  component: AuthCallbackPage,
})

function AuthCallbackPage() {
  return (
    <section className="page-shell empty-state" aria-live="polite">
      <p className="eyebrow">Account confirmation</p>
      <h1>Finishing your sign in…</h1>
    </section>
  )
}
