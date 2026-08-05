import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { AppShell } from './-components/AppShell'

export const Route = createFileRoute('/app')({
  beforeLoad: ({ context }) => {
    if (!context.currentUser) {
      throw redirect({
        to: '/signin',
        search: { redirect: '/app' },
      })
    }
  },
  component: AppLayout,
})

function AppLayout() {
  const { currentUser } = Route.useRouteContext()

  if (!currentUser) return null

  return (
    <AppShell currentUser={currentUser}>
      <Outlet />
    </AppShell>
  )
}
