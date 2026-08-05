import { Outlet, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/app/goals/$goalId')({
  component: GoalLayout,
})

export function GoalLayout() {
  return <Outlet />
}
