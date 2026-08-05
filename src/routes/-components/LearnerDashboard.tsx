import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { learnerGoalsQueryOptions } from '#/portals/learner/goals/queries'
import { learnerProfileQueryOptions } from '#/portals/learner/profile/queries'
import { GoalForm } from './GoalForm'
import { LearnerProfileForm } from './LearnerProfileForm'

export function LearnerDashboard() {
  const profileQuery = useQuery(learnerProfileQueryOptions())
  const goalsQuery = useQuery({
    ...learnerGoalsQueryOptions(),
    enabled: Boolean(profileQuery.data?.profile),
  })
  const reduceMotion = useReducedMotion()

  if (profileQuery.isPending) {
    return <DashboardStatus label="Loading your learning workspace…" />
  }

  if (profileQuery.isError) {
    return (
      <DashboardStatus
        label="We couldn’t load your learner profile. Check the database setup and try again."
        retry={() => profileQuery.refetch()}
      />
    )
  }

  if (!profileQuery.data.profile) {
    return (
      <section className="dashboard-flow" aria-labelledby="profile-heading">
        <header className="dashboard-intro">
          <p className="eyebrow">Step 1 of 2</p>
          <h1 id="profile-heading">Shape your learner profile</h1>
          <p>
            Give Accel Sphere enough context to tailor explanations and fit the
            path into your real schedule.
          </p>
        </header>
        <LearnerProfileForm />
      </section>
    )
  }

  const goals = goalsQuery.data?.goals ?? []

  return (
    <section className="dashboard-flow" aria-labelledby="dashboard-heading">
      <header className="dashboard-intro">
        <p className="eyebrow">Your learning navigator</p>
        <h1 id="dashboard-heading">
          What are you trying to accomplish,{' '}
          {profileQuery.data.profile.displayName}?
        </h1>
        <p>
          Define a concrete outcome. The diagnostic and animated learning map
          will build from this foundation.
        </p>
      </header>

      <details className="profile-settings">
        <summary>Edit learner profile…</summary>
        <LearnerProfileForm profile={profileQuery.data.profile} />
      </details>

      <div className="dashboard-grid">
        <GoalForm />
        <section className="goal-list" aria-labelledby="goals-heading">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow">Learning paths</p>
              <h2 id="goals-heading">Your goals</h2>
            </div>
            <span className="count-badge">{goals.length}</span>
          </div>

          {goalsQuery.isPending ? (
            <p aria-live="polite">Loading your goals…</p>
          ) : goalsQuery.isError ? (
            <DashboardStatus
              label="We couldn’t load your goals."
              retry={() => goalsQuery.refetch()}
            />
          ) : goals.length === 0 ? (
            <div className="goal-empty">
              <h3>Your first path starts here</h3>
              <p>Create a goal to unlock context gathering and diagnosis.</p>
            </div>
          ) : (
            <motion.ul className="goal-cards" layout={!reduceMotion}>
              <AnimatePresence initial={false}>
                {goals.map((goal) => (
                  <motion.li
                    key={goal.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: reduceMotion ? 0 : 0.24 }}
                  >
                    <span className="goal-status">Draft</span>
                    <h3>
                      <Link
                        to="/app/goals/$goalId"
                        params={{ goalId: goal.id }}
                      >
                        {goal.title}
                      </Link>
                    </h3>
                    <p>{goal.successOutcome}</p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </section>
      </div>
    </section>
  )
}

function DashboardStatus({
  label,
  retry,
}: {
  label: string
  retry?: () => void
}) {
  return (
    <section className="dashboard-empty" aria-live="polite">
      <p>{label}</p>
      {retry ? (
        <button className="button-secondary" type="button" onClick={retry}>
          Try again
        </button>
      ) : null}
    </section>
  )
}
