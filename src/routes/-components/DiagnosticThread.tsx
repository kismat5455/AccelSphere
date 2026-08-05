import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { diagnosticQueryOptions } from '#/portals/learner/path/queries'
import {
  useAnswerDiagnosticMutation,
  useCompleteDiagnosticMutation,
  useStartDiagnosticMutation,
} from '#/portals/learner/path/mutations'
import { useUnsavedChangesWarning } from './use-unsaved-changes-warning'

export function DiagnosticThread({ goalId }: { goalId: string }) {
  const query = useQuery(diagnosticQueryOptions(goalId))
  const start = useStartDiagnosticMutation(goalId)
  const answer = useAnswerDiagnosticMutation(goalId)
  const complete = useCompleteDiagnosticMutation(goalId)
  const [value, setValue] = useState('')
  const reduced = useReducedMotion()
  useUnsavedChangesWarning(Boolean(value.trim()) && !answer.isPending)

  if (query.isPending) return <p aria-live="polite">Loading diagnostic…</p>
  if (query.isError)
    return (
      <section className="path-empty">
        <h1>Discover your starting point</h1>
        <p>
          The navigator will ask one focused question at a time, up to eight.
        </p>
        <button
          type="button"
          disabled={start.isPending}
          onClick={() => start.mutate()}
        >
          {start.isPending ? 'Preparing first question…' : 'Start diagnostic'}
        </button>
        {start.isError ? (
          <p role="alert">
            The first question could not be prepared. Try again.
          </p>
        ) : null}
      </section>
    )

  const session = query.data.session
  const ready = session.status === 'READY' || session.status === 'COMPLETED'
  return (
    <section className="diagnostic-shell" aria-labelledby="diagnostic-heading">
      <header>
        <p className="eyebrow">
          Question {Math.min(session.questionCount + 1, 8)} of up to 8
        </p>
        <h1 id="diagnostic-heading">Adaptive diagnostic</h1>
        <p>Each question reduces uncertainty about the best place to begin.</p>
      </header>
      <ol className="diagnostic-thread" aria-live="polite">
        {session.messages.map((message) => (
          <motion.li
            key={message.id}
            className={`diagnostic-message ${message.role.toLowerCase()}`}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <strong>
              {message.role === 'ASSISTANT' ? 'Navigator' : 'You'}
            </strong>
            <p>{message.content}</p>
          </motion.li>
        ))}
      </ol>
      {!ready ? (
        <form
          className="diagnostic-composer"
          onSubmit={(event) => {
            event.preventDefault()
            const answerText = value.trim()
            if (!answerText) return
            answer.mutate(
              {
                answer: answerText,
                idempotencyKey: crypto.randomUUID(),
                expectedVersion: session.version,
              },
              { onSuccess: () => setValue('') },
            )
          }}
        >
          <label htmlFor="diagnostic-answer">Your answer</label>
          <textarea
            id="diagnostic-answer"
            name="answer"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter')
                event.currentTarget.form?.requestSubmit()
            }}
            rows={5}
            placeholder="Describe what you would try and why…"
          />
          <button type="submit" disabled={answer.isPending}>
            {answer.isPending ? 'Adapting next question…' : 'Send answer'}
          </button>
          {answer.isError ? (
            <p role="alert">
              Your answer was not saved. Reload if another tab updated this
              diagnostic.
            </p>
          ) : null}
        </form>
      ) : (
        <div className="readiness-card">
          <h2>Ready to build your diagnosis</h2>
          <p>
            The navigator has enough evidence to identify likely root causes and
            a focused path.
          </p>
          {session.status === 'COMPLETED' ? (
            <Link
              className="button-link"
              to="/app/goals/$goalId/diagnosis"
              params={{ goalId }}
            >
              Review diagnosis
            </Link>
          ) : (
            <button
              type="button"
              disabled={complete.isPending}
              onClick={() => complete.mutate()}
            >
              {complete.isPending
                ? 'Analyzing root causes…'
                : 'Complete diagnostic'}
            </button>
          )}
          {complete.isError ? (
            <p role="alert">
              Diagnosis generation failed safely. Your conversation is still
              saved.
            </p>
          ) : null}
        </div>
      )}
    </section>
  )
}
