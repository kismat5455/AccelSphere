import { mapOutputSchema } from './schemas'
import type { z } from 'zod'

type MapDraft = z.infer<typeof mapOutputSchema>

export function validateLearningMapGraph(input: unknown): MapDraft {
  const graph = mapOutputSchema.parse(input)
  const keys = new Set(graph.nodes.map((node) => node.nodeKey))
  if (!keys.has(graph.recommendedNodeKey))
    throw new Error('Recommended node is missing.')
  if (
    graph.nodes.find((node) => node.nodeKey === graph.recommendedNodeKey)
      ?.status !== 'READY'
  ) {
    throw new Error('Recommended node must be ready.')
  }
  const goals = graph.nodes.filter((node) => node.type === 'GOAL')
  if (goals.length !== 1)
    throw new Error('Map must contain exactly one goal node.')

  const adjacency = new Map<string, string[]>()
  for (const node of graph.nodes) adjacency.set(node.nodeKey, [])
  for (const edge of graph.edges) {
    if (!keys.has(edge.sourceNodeKey) || !keys.has(edge.targetNodeKey)) {
      throw new Error('Map edge references an unknown node.')
    }
    adjacency.get(edge.sourceNodeKey)?.push(edge.targetNodeKey)
  }

  const visiting = new Set<string>()
  const visited = new Set<string>()
  const assertAcyclic = (key: string) => {
    if (visiting.has(key)) throw new Error('Learning map must be acyclic.')
    if (visited.has(key)) return
    visiting.add(key)
    for (const next of adjacency.get(key) ?? []) assertAcyclic(next)
    visiting.delete(key)
    visited.add(key)
  }
  for (const key of keys) assertAcyclic(key)

  const reachable = new Set<string>()
  const pending = [graph.recommendedNodeKey]
  while (pending.length) {
    const key = pending.pop()!
    if (reachable.has(key)) continue
    reachable.add(key)
    pending.push(...(adjacency.get(key) ?? []))
  }
  if (!reachable.has(goals[0].nodeKey)) {
    throw new Error('Recommended node must lead to the goal.')
  }
  return graph
}
