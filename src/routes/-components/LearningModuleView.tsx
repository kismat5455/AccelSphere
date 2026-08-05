import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  activitySubmissionsQueryOptions,
  learningModuleQueryOptions,
} from '#/portals/learner/path/queries'
import { useSubmitActivityMutation } from '#/portals/learner/path/mutations'
import { useUnsavedChangesWarning } from './use-unsaved-changes-warning'
import type { LearningModule } from '#/portals/learner/path/schemas'
import { ArtifactFeedback } from './ArtifactFeedback'

function ActivityForm({
  activity,
}: {
  activity: LearningModule['activities'][number]
}) {
  const [responseText, setResponseText] = useState('')
  const mutation = useSubmitActivityMutation(activity.id)
  const attempts = useQuery(activitySubmissionsQueryOptions(activity.id))
  useUnsavedChangesWarning(Boolean(responseText.trim()) && !mutation.isPending)
  return (
    <article className="activity-card">
      <span>{activity.type.replaceAll('_', ' ')}</span>
      <h3>{activity.title}</h3>
      <p>{activity.prompt}</p>
      <details>
        <summary>Evaluation rubric</summary>
        <ul>
          {activity.rubric.map((criterion) => (
            <li key={criterion}>{criterion}</li>
          ))}
        </ul>
      </details>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const value = responseText.trim()
          if (!value) return
          mutation.mutate(
            { responseText: value, idempotencyKey: crypto.randomUUID() },
            { onSuccess: () => setResponseText('') },
          )
        }}
      >
        <label htmlFor={`activity-${activity.id}`}>Your response</label>
        <textarea
          id={`activity-${activity.id}`}
          name="response"
          value={responseText}
          onChange={(event) => setResponseText(event.target.value)}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter')
              event.currentTarget.form?.requestSubmit()
          }}
          rows={7}
          placeholder="Write your response…"
        />
        <button type="submit" disabled={mutation.isPending}>
          {mutation.isPending
            ? 'Evaluating against rubric…'
            : 'Submit response'}
        </button>
      </form>
      {mutation.data ? (
        <div className="feedback-panel" aria-live="polite">
          <h4>
            {mutation.data.submission.result === 'DEMONSTRATED'
              ? 'Demonstrated'
              : 'Revise and try again'}
          </h4>
          <p>{mutation.data.submission.evaluation?.summary}</p>
          <p>
            <strong>Next:</strong>{' '}
            {mutation.data.submission.evaluation?.nextStep}
          </p>
        </div>
      ) : null}
      {mutation.isError ? (
        <p role="alert">
          The submission was not evaluated. Your text remains here.
        </p>
      ) : null}
      {attempts.data?.submissions.length ? (
        <details>
          <summary>
            Attempt history ({attempts.data.submissions.length})
          </summary>
          <ol>
            {attempts.data.submissions.map((attempt) => (
              <li key={attempt.id}>
                Attempt {attempt.attempt}: {attempt.result} —{' '}
                {attempt.evaluation?.summary}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </article>
  )
}

export function LearningModuleView({
  goalId,
  moduleId,
}: {
  goalId: string
  moduleId: string
}) {
  const query = useQuery(learningModuleQueryOptions(goalId, moduleId))
  if (query.isPending) return <p aria-live="polite">Loading module…</p>
  if (query.isError)
    return (
      <section className="path-empty">
        <h1>Module unavailable</h1>
        <Link
          className="button-link"
          to="/app/goals/$goalId/map"
          params={{ goalId }}
        >
          Return to map
        </Link>
      </section>
    )
  const module = query.data.module
  return (
    <article className="module-page">
      <header>
        <p className="eyebrow">{module.status}</p>
        <h1>{module.title}</h1>
        <p>{module.purpose}</p>
      </header>
      <section>
        <h2>What you’ll be able to do</h2>
        <ul>
          {module.outcomes.map((outcome) => (
            <li key={outcome}>{outcome}</li>
          ))}
        </ul>
      </section>
      {module.sections.map((section, index) => (
        <section
          key={`${section.heading}-${index}`}
          className={`content-section ${section.type.toLowerCase()}`}
        >
          <span>{section.type}</span>
          <h2>{section.heading}</h2>
          <p>{section.body}</p>
        </section>
      ))}
      <section>
        <h2>Practice and reflect</h2>
        <div className="activity-list">
          {module.activities.map((activity) => (
            <ActivityForm key={activity.id} activity={activity} />
          ))}
        </div>
      </section>
      <ArtifactFeedback artifact="module" />
    </article>
  )
}
