import { createFileRoute } from '@tanstack/react-router'
import { LearnerDashboard } from './-components/LearnerDashboard'

export const Route = createFileRoute('/app/')({
  head: () => ({ meta: [{ title: 'Dashboard | Accel Sphere' }] }),
  component: LearnerDashboard,
})
