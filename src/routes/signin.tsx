import { createFileRoute } from '@tanstack/react-router'
import { signInSearchSchema } from '#/lib/auth/schemas'
import { AuthPage } from './-components/AuthPage'

export const Route = createFileRoute('/signin')({
  validateSearch: signInSearchSchema,
  head: () => ({ meta: [{ title: 'Sign in | Accel Sphere' }] }),
  component: SignInPage,
})

function SignInPage() {
  const { authError, redirect } = Route.useSearch()
  return <AuthPage mode="signin" authError={authError} redirectTo={redirect} />
}
