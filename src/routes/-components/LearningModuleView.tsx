import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  BookOpenText,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Lightbulb,
  ListChecks,
  Send,
  Sparkles,
  Target,
} from 'lucide-react'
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
  const [validationError, setValidationError] = useState<string>()
  const responseRef = useRef<HTMLTextAreaElement>(null)
  const mutation = useSubmitActivityMutation(activity.id)
  const attempts = useQuery(activitySubmissionsQueryOptions(activity.id))
  useUnsavedChangesWarning(Boolean(responseText.trim()) && !mutation.isPending)
  return (
    <article className="activity-card">
      <header className="activity-card-header">
        <span className="activity-type">
          <ClipboardCheck aria-hidden="true" />
          {activity.type.replaceAll('_', ' ')}
        </span>
        {activity.required ? (
          <span className="activity-required">Required</span>
        ) : null}
      </header>
      <h3>{activity.title}</h3>
      <p className="activity-prompt">{activity.prompt}</p>
      <details className="activity-rubric">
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
          if (!value) {
            setValidationError('Write a response before submitting.')
            queueMicrotask(() => responseRef.current?.focus())
            return
          }
          setValidationError(undefined)
          mutation.mutate(
            { responseText: value, idempotencyKey: crypto.randomUUID() },
            { onSuccess: () => setResponseText('') },
          )
        }}
      >
        <label htmlFor={`activity-${activity.id}`}>Your response</label>
        <p
          className="activity-response-hint"
          id={`activity-hint-${activity.id}`}
        >
          Use the rubric above to shape your answer. Press Ctrl/⌘ + Enter to
          submit.
        </p>
        <textarea
          ref={responseRef}
          id={`activity-${activity.id}`}
          name="response"
          value={responseText}
          aria-invalid={Boolean(validationError)}
          aria-describedby={`activity-hint-${activity.id}${validationError ? ` activity-error-${activity.id}` : ''}`}
          onChange={(event) => {
            setResponseText(event.target.value)
            if (event.target.value.trim()) setValidationError(undefined)
          }}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter')
              event.currentTarget.form?.requestSubmit()
          }}
          rows={7}
          placeholder="Write your response…"
        />
        {validationError ? (
          <p
            className="activity-form-error"
            id={`activity-error-${activity.id}`}
            role="alert"
          >
            {validationError}
          </p>
        ) : null}
        <button
          className="activity-submit"
          type="submit"
          aria-busy={mutation.isPending}
          disabled={mutation.isPending}
        >
          {mutation.isPending ? (
            <span className="button-spinner" aria-hidden="true" />
          ) : (
            <Send aria-hidden="true" />
          )}
          <span>Submit response</span>
        </button>
        {mutation.isPending ? (
          <span className="activity-submit-status" aria-live="polite">
            Evaluating against the rubric…
          </span>
        ) : null}
      </form>
      {mutation.data ? (
        <div
          className={`feedback-panel ${mutation.data.submission.result.toLowerCase()}`}
          aria-live="polite"
        >
          <CheckCircle2 aria-hidden="true" />
          <div>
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
        </div>
      ) : null}
      {mutation.isError ? (
        <p className="activity-form-error" role="alert">
          The submission was not evaluated. Your text remains here.
        </p>
      ) : null}
      {attempts.data?.submissions.length ? (
        <details className="activity-history">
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
      <nav className="module-breadcrumb" aria-label="Module navigation">
        <Link to="/app/goals/$goalId/map" params={{ goalId }}>
          <ArrowLeft aria-hidden="true" />
          Back to learning map
        </Link>
      </nav>
      <header className="module-hero">
        <div className="module-status">
          <Sparkles aria-hidden="true" />
          {module.status === 'READY' ? 'Ready to learn' : module.status}
        </div>
        <h1>{module.title}</h1>
        <p className="module-purpose">{module.purpose}</p>
        <dl className="module-stats">
          <div>
            <dt>Outcomes</dt>
            <dd>{new Intl.NumberFormat().format(module.outcomes.length)}</dd>
          </div>
          <div>
            <dt>Lesson sections</dt>
            <dd>{new Intl.NumberFormat().format(module.sections.length)}</dd>
          </div>
          <div>
            <dt>Activities</dt>
            <dd>{new Intl.NumberFormat().format(module.activities.length)}</dd>
          </div>
        </dl>
      </header>
      {module.prerequisites.length ? (
        <aside className="module-prerequisites">
          <BookOpenText aria-hidden="true" />
          <div>
            <h2>Before you start</h2>
            <p>{module.prerequisites.join(' · ')}</p>
          </div>
        </aside>
      ) : null}
      <section
        className="module-outcomes"
        aria-labelledby="module-outcomes-title"
      >
        <div className="module-section-heading">
          <span className="module-section-icon">
            <Target aria-hidden="true" />
          </span>
          <div>
            <p className="eyebrow">Your destination</p>
            <h2 id="module-outcomes-title">What you’ll be able to do</h2>
          </div>
        </div>
        <ul className="module-outcome-list">
          {module.outcomes.map((outcome) => (
            <li key={outcome}>
              <Check aria-hidden="true" />
              <span>{outcome}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="module-lesson" aria-labelledby="module-lesson-title">
        <div className="module-section-heading">
          <span className="module-section-icon">
            <BookOpenText aria-hidden="true" />
          </span>
          <div>
            <p className="eyebrow">Core lesson</p>
            <h2 id="module-lesson-title">Learn the concepts</h2>
          </div>
        </div>
        <div className="module-section-list">
          {module.sections.map((section, index) => {
            const SectionIcon =
              section.type === 'EXAMPLE'
                ? Code2
                : section.type === 'CHECKPOINT'
                  ? ListChecks
                  : Lightbulb
            return (
              <article
                key={`${section.heading}-${index}`}
                className={`content-section ${section.type.toLowerCase()}`}
              >
                <header className="content-section-header">
                  <span className="content-section-icon">
                    <SectionIcon aria-hidden="true" />
                  </span>
                  <span>
                    {String(index + 1).padStart(2, '0')} ·{' '}
                    {section.type.replaceAll('_', ' ')}
                  </span>
                </header>
                <h3>{section.heading}</h3>
                <p>{section.body}</p>
              </article>
            )
          })}
        </div>
      </section>
      <section
        className="module-practice"
        aria-labelledby="module-practice-title"
      >
        <div className="module-section-heading">
          <span className="module-section-icon">
            <ClipboardCheck aria-hidden="true" />
          </span>
          <div>
            <p className="eyebrow">Put it into practice</p>
            <h2 id="module-practice-title">Practice and reflect</h2>
          </div>
        </div>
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
