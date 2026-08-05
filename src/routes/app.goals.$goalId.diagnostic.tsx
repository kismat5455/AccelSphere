import { createFileRoute } from '@tanstack/react-router'
import { DiagnosticThread } from './-components/DiagnosticThread'

export const Route = createFileRoute('/app/goals/$goalId/diagnostic')({
  head: () => ({ meta: [{ title: 'Adaptive diagnostic | Accel Sphere' }] }),
  component: Page,
})
function Page() {
  return <DiagnosticThread goalId={Route.useParams().goalId} />
}
