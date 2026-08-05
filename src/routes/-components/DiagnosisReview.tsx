import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  CircleHelp,
  Layers3,
  LoaderCircle,
  Sparkles,
  Target,
} from 'lucide-react'
import { diagnosisQueryOptions } from '#/portals/learner/path/queries'
import { useGenerateLearningMapMutation } from '#/portals/learner/path/mutations'

const findingPresentation = {
  ROOT_CAUSE: { label: 'Root cause', Icon: BrainCircuit },
  SURFACE_GAP: { label: 'Skill gap', Icon: Target },
  PREREQUISITE: { label: 'Prerequisite', Icon: Layers3 },
  STRENGTH: { label: 'Strength', Icon: CheckCircle2 },
  UNCERTAINTY: { label: 'Needs validation', Icon: CircleHelp },
} as const

export function DiagnosisReview({ goalId }: { goalId: string }) {
  const query = useQuery(diagnosisQueryOptions(goalId))
  const generate = useGenerateLearningMapMutation(goalId)

  if (query.isPending) {
    return (
      <section className="diagnosis-state" aria-live="polite">
        <LoaderCircle className="diagnosis-spinner" aria-hidden="true" />
        <div>
          <p className="eyebrow">Root-cause analysis</p>
          <h1>Loading your diagnosis…</h1>
          <p>We’re bringing your findings together.</p>
        </div>
      </section>
    )
  }

  if (query.isError) {
    return (
      <section className="diagnosis-state diagnosis-state-error">
        <CircleHelp aria-hidden="true" />
        <div>
          <p className="eyebrow">Something went wrong</p>
          <h1>Diagnosis unavailable</h1>
          <p>Your diagnostic answers are safe. Return and try again.</p>
          <Link
            className="button-link"
            to="/app/goals/$goalId/diagnostic"
            params={{ goalId }}
          >
            Return to diagnostic
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="diagnosis-review">
      <Link
        className="diagnosis-back-link"
        to="/app/goals/$goalId"
        params={{ goalId }}
      >
        <ArrowLeft aria-hidden="true" />
        Back to goal
      </Link>

      <header className="diagnosis-hero">
        <div className="diagnosis-hero-icon" aria-hidden="true">
          <BrainCircuit />
        </div>
        <div className="diagnosis-hero-copy">
          <p className="eyebrow">Root-cause analysis</p>
          <h1>Your learning diagnosis</h1>
          <p>{query.data.summary}</p>
        </div>
      </header>

      <div className="diagnosis-section-heading">
        <div>
          <p className="eyebrow">What we found</p>
          <h2>Signals shaping your path</h2>
        </div>
        <p>{query.data.findings.length} findings</p>
      </div>

      <div className="finding-grid">
        {query.data.findings.map((finding) => {
          const { label, Icon } = findingPresentation[finding.kind]

          return (
            <article
              key={`${finding.kind}-${finding.conceptKey}`}
              className="finding-card"
              data-kind={finding.kind}
            >
              <div className="finding-card-heading">
                <span className="finding-card-icon" aria-hidden="true">
                  <Icon />
                </span>
                <span className="finding-kind">{label}</span>
              </div>
              <h3>{finding.label}</h3>
              <p>{finding.explanation}</p>
              <dl className="finding-scores">
                <div>
                  <dt>Confidence</dt>
                  <dd>{finding.confidence}%</dd>
                  <span aria-hidden="true">
                    <i style={{ width: `${finding.confidence}%` }} />
                  </span>
                </div>
                <div>
                  <dt>Importance</dt>
                  <dd>{finding.importance}%</dd>
                  <span aria-hidden="true">
                    <i style={{ width: `${finding.importance}%` }} />
                  </span>
                </div>
              </dl>
            </article>
          )
        })}
      </div>

      <footer className="diagnosis-next-step">
        <div className="diagnosis-next-step-icon" aria-hidden="true">
          <Sparkles />
        </div>
        <div>
          <p className="eyebrow">Your next step</p>
          <h2>Turn these insights into a learning path</h2>
          <p>
            We’ll sequence the right concepts and practical work around the
            gaps, strengths, and constraints above.
          </p>
        </div>
        <div className="diagnosis-actions">
          <button
            className="diagnosis-generate-button"
            type="button"
            disabled={generate.isPending}
            onClick={() => generate.mutate()}
          >
            {generate.isPending ? (
              <LoaderCircle className="diagnosis-spinner" aria-hidden="true" />
            ) : (
              <Sparkles aria-hidden="true" />
            )}
            <span>
              {generate.isPending
                ? 'Generating path…'
                : 'Generate learning path'}
            </span>
            {!generate.isPending ? <ArrowRight aria-hidden="true" /> : null}
          </button>
          {generate.isSuccess ? (
            <Link
              className="diagnosis-map-link"
              to="/app/goals/$goalId/map"
              params={{ goalId }}
            >
              Open your learning map
              <ArrowRight aria-hidden="true" />
            </Link>
          ) : null}
          {generate.isError ? (
            <p className="diagnosis-action-error" role="alert">
              We couldn’t generate the map. Your diagnosis is safe—please try
              again.
            </p>
          ) : null}
        </div>
      </footer>
    </section>
  )
}
