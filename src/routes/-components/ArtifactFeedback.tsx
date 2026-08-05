import { useState } from 'react'
import { captureLearningEvent } from '#/integrations/analytics/posthog'

export function ArtifactFeedback({ artifact }: { artifact: 'map' | 'module' }) {
  const [sent, setSent] = useState(false)
  if (sent)
    return (
      <p className="artifact-feedback" aria-live="polite">
        Thanks — feedback recorded.
      </p>
    )
  const record = (useful: boolean) => {
    captureLearningEvent('learning_artifact_feedback', { artifact, useful })
    setSent(true)
  }
  return (
    <aside className="artifact-feedback" aria-label={`${artifact} feedback`}>
      <span>Was this {artifact} useful?</span>
      <button type="button" onClick={() => record(true)}>
        Yes
      </button>
      <button type="button" onClick={() => record(false)}>
        Not yet
      </button>
    </aside>
  )
}
