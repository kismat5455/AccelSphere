import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { LoaderCircle, LogOut } from 'lucide-react'
import { useSignOutLearnerMutation } from '#/portals/learner/auth/mutations'
import type { CurrentUser } from '#/lib/auth/schemas'

export function AccountNavigation({
  currentUser,
}: {
  currentUser: CurrentUser | null
}) {
  const navigate = useNavigate()
  const router = useRouter()
  const signOut = useSignOutLearnerMutation()

  if (!currentUser) {
    return (
      <nav className="site-nav" aria-label="Account">
        <Link
          to="/signin"
          className="nav-signin"
          activeProps={{ 'aria-current': 'page' }}
        >
          Sign in
        </Link>
        <Link
          to="/signup"
          className="nav-signup"
          activeProps={{ 'aria-current': 'page' }}
        >
          Get started
        </Link>
      </nav>
    )
  }

  async function handleSignOut() {
    try {
      await signOut.mutateAsync()
      await navigate({ to: '/signin' })
      await router.invalidate()
    } catch {
      // The mutation state renders the recoverable error next to the action.
    }
  }

  return (
    <nav className="site-nav" aria-label="Account">
      <Link to="/app" activeProps={{ 'aria-current': 'page' }}>
        Dashboard
      </Link>
      <button
        type="button"
        className="nav-signout"
        disabled={signOut.isPending}
        onClick={handleSignOut}
      >
        {signOut.isPending ? (
          <LoaderCircle className="auth-spinner" aria-hidden="true" />
        ) : (
          <LogOut aria-hidden="true" />
        )}
        <span>Sign out</span>
      </button>
      {signOut.isError && (
        <span className="nav-account-error" role="alert">
          Couldn’t sign out. Try again.
        </span>
      )}
    </nav>
  )
}
