import type { ReactNode } from 'react'
import type { CurrentUser } from '#/lib/auth/schemas'

export function AppShell({
  children,
  currentUser,
}: {
  children: ReactNode
  currentUser: CurrentUser
}) {
  const learnerName = currentUser.displayName ?? currentUser.email ?? 'Learner'

  return (
    <div className="app-shell">
      <aside className="app-sidebar" aria-label="Learning workspace">
        <div>
          <p className="eyebrow">Workspace</p>
          <p className="app-learner-name">{learnerName}</p>
        </div>
        <p className="app-sidebar-note">
          Your goals, learning maps, and next actions will live here.
        </p>
      </aside>
      <div className="app-content">{children}</div>
    </div>
  )
}
