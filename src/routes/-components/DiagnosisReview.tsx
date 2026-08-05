import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { diagnosisQueryOptions } from '#/portals/learner/path/queries'
import { useGenerateLearningMapMutation } from '#/portals/learner/path/mutations'

export function DiagnosisReview({ goalId }: { goalId: string }) {
  const query = useQuery(diagnosisQueryOptions(goalId))
  const generate = useGenerateLearningMapMutation(goalId)
  if (query.isPending) return <p aria-live="polite">Loading diagnosis…</p>
  if (query.isError)
    return (
      <section className="path-empty">
        <h1>Diagnosis unavailable</h1>
        <Link
          className="button-link"
          to="/app/goals/$goalId/diagnostic"
          params={{ goalId }}
        >
          Return to diagnostic
        </Link>
      </section>
    )
  return (
    <section className="diagnosis-review">
      <header>
        <p className="eyebrow">Root-cause analysis</p>
        <h1>Your learning diagnosis</h1>
        <p>{query.data.summary}</p>
      </header>
      <div className="finding-grid">
        {query.data.findings.map((finding) => (
          <article
            key={`${finding.kind}-${finding.conceptKey}`}
            className="finding-card"
          >
            <span>{finding.kind.replaceAll('_', ' ')}</span>
            <h2>{finding.label}</h2>
            <p>{finding.explanation}</p>
            <small>
              Confidence {finding.confidence}% · Importance {finding.importance}
              %
            </small>
          </article>
        ))}
      </div>
      <button
        type="button"
        disabled={generate.isPending}
        onClick={() => generate.mutate()}
      >
        {generate.isPending
          ? 'Generating and animating your path…'
          : 'Generate learning path'}
      </button>
      {generate.isSuccess ? (
        <Link
          className="button-link"
          to="/app/goals/$goalId/map"
          params={{ goalId }}
        >
          Open animated map
        </Link>
      ) : null}
      {generate.isError ? (
        <p role="alert">
          Map generation failed safely. Your diagnosis remains available.
        </p>
      ) : null}
    </section>
  )
}
