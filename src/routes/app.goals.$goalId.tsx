import { createFileRoute } from '@tanstack/react-router'
import { GoalOverview } from './-components/GoalOverview'

export const Route = createFileRoute('/app/goals/$goalId')({
  head: () => ({ meta: [{ title: 'Learning goal | Accel Sphere' }] }),
  component: GoalRoute,
})

function GoalRoute() {
  const { goalId } = Route.useParams()
  return <GoalOverview goalId={goalId} />
}
