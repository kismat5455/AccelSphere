import { createFileRoute } from '@tanstack/react-router'
import { DiagnosisReview } from './-components/DiagnosisReview'

export const Route = createFileRoute('/app/goals/$goalId/diagnosis')({
  head: () => ({ meta: [{ title: 'Learning diagnosis | Accel Sphere' }] }),
  component: Page,
})
function Page() {
  return <DiagnosisReview goalId={Route.useParams().goalId} />
}
