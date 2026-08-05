import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowRight, LockKeyhole, Sparkles } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { learningMapQueryOptions } from '#/portals/learner/path/queries'
import { useGenerateLearningModuleMutation } from '#/portals/learner/path/mutations'
import type { LearningMap } from '#/portals/learner/path/schemas'
import { ArtifactFeedback } from './ArtifactFeedback'

const MIN_WIDTH = 860,
  X_GAP = 190,
  Y_GAP = 105
const point = (node: LearningMap['nodes'][number]) => ({
  x: 90 + node.layer * X_GAP,
  y: 70 + node.orderInLayer * Y_GAP,
})

export function LearningMapView({ goalId }: { goalId: string }) {
  const query = useQuery(learningMapQueryOptions(goalId))
  const generateModule = useGenerateLearningModuleMutation(goalId)
  const navigate = useNavigate()
  const reduced = useReducedMotion()
  if (query.isPending) return <p aria-live="polite">Loading learning map…</p>
  if (query.isError)
    return (
      <section className="path-empty">
        <h1>Map not generated yet</h1>
        <Link
          className="button-link"
          to="/app/goals/$goalId/diagnosis"
          params={{ goalId }}
        >
          Review diagnosis
        </Link>
      </section>
    )
  const map = query.data.map
  const byKey = new Map(map.nodes.map((node) => [node.nodeKey, node]))
  const width = Math.max(
    MIN_WIDTH,
    ...map.nodes.map((node) => point(node).x + 90),
  )
  const height = Math.max(280, ...map.nodes.map((node) => point(node).y + 80))
  const openNode = (node: LearningMap['nodes'][number]) => {
    if (node.moduleId)
      void navigate({
        to: '/app/goals/$goalId/modules/$moduleId',
        params: { goalId, moduleId: node.moduleId },
      })
    else {
      generateModule.reset()
      generateModule.mutate(node.id, {
        onSuccess: ({ module }) =>
          void navigate({
            to: '/app/goals/$goalId/modules/$moduleId',
            params: { goalId, moduleId: module.id },
          }),
      })
    }
  }
  return (
    <section className="map-page">
      <header>
        <p className="eyebrow">Animated learning path</p>
        <h1>Your route to the goal</h1>
        <p>{map.summary}</p>
        <p>
          {new Intl.NumberFormat().format(map.estimatedMinutes)} estimated
          minutes
        </p>
      </header>
      <div className="map-canvas" aria-hidden="true">
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
          <g>
            {map.edges.map((edge, index) => {
              const source = byKey.get(edge.sourceNodeKey),
                target = byKey.get(edge.targetNodeKey)
              if (!source || !target) return null
              const a = point(source),
                b = point(target)
              return (
                <motion.path
                  key={edge.id}
                  d={`M ${a.x + 62} ${a.y} C ${a.x + 110} ${a.y}, ${b.x - 110} ${b.y}, ${b.x - 62} ${b.y}`}
                  className="map-edge"
                  initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ delay: reduced ? 0 : index * 0.08 }}
                />
              )
            })}
          </g>
          <g>
            {map.nodes.map((node, index) => {
              const p = point(node)
              return (
                <g
                  key={node.id}
                  transform={`translate(${p.x - 62} ${p.y - 34})`}
                  className={`map-node ${node.nodeKey === map.recommendedNodeKey ? 'recommended' : ''}`}
                >
                  <motion.g
                    initial={reduced ? false : { opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: reduced ? 0 : index * 0.09 }}
                  >
                    <rect width="124" height="68" rx="16" />
                    <text x="62" y="27" textAnchor="middle">
                      {node.label.slice(0, 18)}
                    </text>
                    <text
                      x="62"
                      y="48"
                      textAnchor="middle"
                      className="map-node-status"
                    >
                      {node.status}
                    </text>
                  </motion.g>
                </g>
              )
            })}
          </g>
        </svg>
      </div>
      <div className="map-outline">
        <h2>Accessible ordered path</h2>
        <ol>
          {map.nodes.map((node) => {
            const isGenerating =
              generateModule.isPending && generateModule.variables === node.id
            const hasGenerationError =
              generateModule.isError && generateModule.variables === node.id

            return (
              <li key={node.id}>
                <article
                  className={
                    node.nodeKey === map.recommendedNodeKey
                      ? 'map-path-card recommended'
                      : 'map-path-card'
                  }
                >
                  <div className="map-path-copy">
                    <span className="map-node-badge" data-status={node.status}>
                      {node.type} · {node.status}
                    </span>
                    <h3>{node.label}</h3>
                    <p>{node.purpose}</p>
                    <p className="map-node-rationale">
                      <strong>Why:</strong> {node.rationale}
                    </p>
                  </div>
                  <div className="map-node-action">
                    {node.status !== 'LOCKED' ? (
                      <button
                        className={
                          node.moduleId
                            ? 'map-action-button secondary'
                            : 'map-action-button'
                        }
                        type="button"
                        aria-busy={isGenerating}
                        aria-describedby={
                          hasGenerationError
                            ? `map-node-error-${node.id}`
                            : undefined
                        }
                        disabled={isGenerating}
                        onClick={() => openNode(node)}
                      >
                        {isGenerating ? (
                          <span className="button-spinner" aria-hidden="true" />
                        ) : node.moduleId ? (
                          <ArrowRight aria-hidden="true" />
                        ) : (
                          <Sparkles aria-hidden="true" />
                        )}
                        <span>
                          {node.moduleId ? 'Open module' : 'Generate module'}
                        </span>
                      </button>
                    ) : (
                      <span className="map-node-locked">
                        <LockKeyhole aria-hidden="true" />
                        Complete earlier steps first
                      </span>
                    )}
                    {hasGenerationError ? (
                      <p
                        className="map-node-error"
                        id={`map-node-error-${node.id}`}
                        role="alert"
                      >
                        Module generation failed. Please try again.
                      </p>
                    ) : null}
                  </div>
                </article>
              </li>
            )
          })}
        </ol>
      </div>
      <ArtifactFeedback artifact="map" />
    </section>
  )
}
