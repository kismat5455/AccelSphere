import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowRight, Check, Compass, LoaderCircle } from 'lucide-react'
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

  if (query.isPending)
    return (
      <section className="diagnostic-loading" aria-live="polite">
        <span className="diagnostic-loading-icon" aria-hidden="true">
          <LoaderCircle />
        </span>
        <div>
          <p className="eyebrow">Adaptive diagnostic</p>
          <h1>Finding your place…</h1>
          <p>Loading your diagnostic conversation.</p>
        </div>
      </section>
    )
  if (query.isError)
    return (
      <section
        className="diagnostic-intro"
        aria-labelledby="diagnostic-intro-heading"
      >
        <div className="diagnostic-intro-mark" aria-hidden="true">
          <Compass />
        </div>
        <div className="diagnostic-intro-copy">
          <p className="eyebrow">Adaptive diagnostic</p>
          <h1 id="diagnostic-intro-heading">Discover your starting point</h1>
          <p>
            The navigator will ask up to eight focused questions about your
            skills, confidence, motivation, support, and learning routines.
          </p>
          <ul className="diagnostic-benefits" aria-label="What to expect">
            <li>
              <Check aria-hidden="true" /> One focused question at a time
            </li>
            <li>
              <Check aria-hidden="true" /> A path shaped around your answers
            </li>
            <li>
              <Check aria-hidden="true" /> About five minutes to complete
            </li>
          </ul>
          <button
            className="diagnostic-primary-action"
            type="button"
            disabled={start.isPending}
            onClick={() => start.mutate()}
          >
            {start.isPending ? (
              <>
                <LoaderCircle
                  className="diagnostic-action-spinner"
                  aria-hidden="true"
                />
                <span>Preparing first question…</span>
              </>
            ) : (
              <>
                <span>Start diagnostic</span>
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </button>
          {start.isError ? (
            <p className="diagnostic-error" role="alert">
              The first question could not be prepared. Try again.
            </p>
          ) : null}
        </div>
      </section>
    )

  const session = query.data.session
  const ready = session.status === 'READY' || session.status === 'COMPLETED'
  return (
    <section className="diagnostic-shell" aria-labelledby="diagnostic-heading">
      <header className="diagnostic-header">
        <p className="eyebrow">
          Question {Math.min(session.questionCount + 1, 8)} of up to 8
        </p>
        <h1 id="diagnostic-heading">Adaptive diagnostic</h1>
        <p>
          Each question helps separate knowledge gaps from practical or personal
          barriers so your path starts in the right place.
        </p>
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
          <button
            className="diagnostic-primary-action"
            type="submit"
            disabled={answer.isPending}
          >
            {answer.isPending ? (
              <>
                <LoaderCircle
                  className="diagnostic-action-spinner"
                  aria-hidden="true"
                />
                <span>Adapting next question…</span>
              </>
            ) : (
              <>
                <span>Send answer</span>
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </button>
          {answer.isError ? (
            <p className="diagnostic-error" role="alert">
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
              className="diagnostic-primary-action"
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
