import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Archive } from 'lucide-react'
import { getGoalNextAction } from '#/portals/learner/goals/next-action'
import { useArchiveLearnerGoalMutation } from '#/portals/learner/goals/mutations'
import { learnerGoalQueryOptions } from '#/portals/learner/goals/queries'
import { GoalForm } from './GoalForm'
import { SourceManager } from './SourceManager'

export function GoalOverview({ goalId }: { goalId: string }) {
  const query = useQuery(learnerGoalQueryOptions(goalId))
  const archive = useArchiveLearnerGoalMutation()
  const navigate = useNavigate()

  if (query.isPending) return <p aria-live="polite">Loading goal…</p>
  if (query.isError) {
    return (
      <section className="dashboard-empty">
        <h1>Goal unavailable</h1>
        <p>
          This goal may have been archived, removed, or belong to another
          learner.
        </p>
        <Link className="button-link" to="/app">
          Return to dashboard
        </Link>
      </section>
    )
  }

  const goal = query.data.goal
  const nextAction = getGoalNextAction(goal.status)

  return (
    <section className="goal-overview" aria-labelledby="goal-heading">
      <header className="goal-overview-header">
        <div>
          <p className="eyebrow">{goal.status.replaceAll('_', ' ')}</p>
          <h1 id="goal-heading">{goal.title}</h1>
          <p>{goal.successOutcome}</p>
        </div>
        <div className="goal-overview-actions">
          <span className="next-action-label">Next: {nextAction.label}</span>
          {goal.status !== 'ARCHIVED' ? (
            <button
              className="danger-button"
              type="button"
              disabled={archive.isPending}
              onClick={() => {
                if (!window.confirm('Archive this learning goal?')) return
                archive.mutate(goal.id, {
                  onSuccess: () => void navigate({ to: '/app' }),
                })
              }}
            >
              <Archive aria-hidden="true" />
              {archive.isPending ? 'Archiving…' : 'Archive goal…'}
            </button>
          ) : null}
        </div>
      </header>

      {archive.isError ? (
        <p className="form-error" role="alert">
          We couldn’t archive this goal.
        </p>
      ) : null}
      <GoalForm goal={goal} />
      <SourceManager goalId={goal.id} />
      {goal.status !== 'ARCHIVED' ? (
        <section className="path-launcher">
          <p className="eyebrow">Personalized path</p>
          <h2>Turn your evidence into a learning route</h2>
          <p>
            Run the adaptive diagnostic, inspect the root cause, then watch your
            generated route unfold.
          </p>
          <Link
            className="button-link"
            to="/app/goals/$goalId/diagnostic"
            params={{ goalId: goal.id }}
          >
            {goal.status === 'DRAFT' || goal.status === 'CONTEXT_GATHERING'
              ? 'Start diagnostic'
              : 'Continue learning path'}
          </Link>
        </section>
      ) : null}
    </section>
  )
}
