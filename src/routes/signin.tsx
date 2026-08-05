import { createFileRoute } from '@tanstack/react-router'
import { AuthPage } from './-components/AuthPage'

export const Route = createFileRoute('/signin')({
  head: () => ({ meta: [{ title: 'Sign in | Accel Sphere' }] }),
  component: SignInPage,
})

function SignInPage() {
  return <AuthPage mode="signin" />
}
