import { createFileRoute } from '@tanstack/react-router'
import { LearningModuleView } from './-components/LearningModuleView'

export const Route = createFileRoute('/app/goals/$goalId/modules/$moduleId')({
  head: () => ({ meta: [{ title: 'Learning module | Accel Sphere' }] }),
  component: Page,
})
function Page() {
  const { goalId, moduleId } = Route.useParams()
  return <LearningModuleView goalId={goalId} moduleId={moduleId} />
}
