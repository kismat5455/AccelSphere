import { createFileRoute } from '@tanstack/react-router'
import { LearningMapView } from './-components/LearningMapView'

export const Route = createFileRoute('/app/goals/$goalId/map')({
  head: () => ({ meta: [{ title: 'Learning map | Accel Sphere' }] }),
  component: Page,
})
function Page() {
  return <LearningMapView goalId={Route.useParams().goalId} />
}
