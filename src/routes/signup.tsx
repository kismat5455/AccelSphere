import { createFileRoute } from '@tanstack/react-router'
import { AuthPage } from './-components/AuthPage'

export const Route = createFileRoute('/signup')({
  head: () => ({ meta: [{ title: 'Create account | Accel Sphere' }] }),
  component: SignUpPage,
})

function SignUpPage() {
  return <AuthPage mode="signup" />
}
