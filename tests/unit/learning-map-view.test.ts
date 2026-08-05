// @vitest-environment jsdom

import { createElement } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LearningMapView } from '#/routes/-components/LearningMapView'

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  navigate: vi.fn(),
  reset: vi.fn(),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    isPending: false,
    isError: false,
    data: {
      map: {
        id: '00000000-0000-4000-8000-000000000001',
        goalId: '00000000-0000-4000-8000-000000000002',
        version: 1,
        status: 'READY',
        summary: 'A focused learning path',
        estimatedMinutes: 30,
        recommendedNodeKey: 'javascript-basics',
        nodes: [
          {
            id: '00000000-0000-4000-8000-000000000003',
            nodeKey: 'javascript-basics',
            type: 'CURRENT',
            status: 'MASTERED',
            label: 'JavaScript basics',
            purpose: 'Build the foundation.',
            rationale: 'This skill unlocks the next step.',
            priority: 100,
            estimatedMinutes: 30,
            layer: 0,
            orderInLayer: 0,
          },
          {
            id: '00000000-0000-4000-8000-000000000004',
            nodeKey: 'deployed-api',
            type: 'GOAL',
            status: 'LOCKED',
            label: 'Deployed API',
            purpose: 'Ship the final project.',
            rationale: 'This is the target outcome.',
            priority: 50,
            estimatedMinutes: 30,
            layer: 5,
            orderInLayer: 0,
          },
        ],
        edges: [
          {
            id: '00000000-0000-4000-8000-000000000005',
            sourceNodeKey: 'javascript-basics',
            targetNodeKey: 'deployed-api',
          },
        ],
      },
    },
  }),
}))
vi.mock('@tanstack/react-router', () => ({
  Link: 'a',
  useNavigate: () => mocks.navigate,
}))
vi.mock('motion/react', async () => {
  const { createElement: createMotionElement } = await import('react')
  const motionElement = (tag: 'g' | 'path') =>
    function MockMotionElement({
      initial: _initial,
      animate: _animate,
      transition: _transition,
      ...props
    }: Record<string, unknown>) {
      return createMotionElement(tag, props)
    }

  return {
    motion: { g: motionElement('g'), path: motionElement('path') },
    useReducedMotion: () => true,
  }
})
vi.mock('#/portals/learner/path/queries', () => ({
  learningMapQueryOptions: vi.fn(),
}))
vi.mock('#/portals/learner/path/mutations', () => ({
  useGenerateLearningModuleMutation: () => ({
    isPending: false,
    isError: false,
    variables: undefined,
    mutate: mocks.mutate,
    reset: mocks.reset,
  }),
}))
vi.mock('#/routes/-components/ArtifactFeedback', () => ({
  ArtifactFeedback: () => null,
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('learning map actions', () => {
  it('keeps node positions separate from animation and fits every layer', () => {
    const { container } = render(
      createElement(LearningMapView, {
        goalId: '00000000-0000-4000-8000-000000000002',
      }),
    )

    const svg = container.querySelector('.map-canvas svg')
    const nodes = [...container.querySelectorAll('.map-node')]

    expect(svg?.getAttribute('viewBox')).toBe('0 0 1130 280')
    expect(nodes.map((node) => node.getAttribute('transform'))).toEqual([
      'translate(28 36)',
      'translate(978 36)',
    ])
    expect(nodes.every((node) => node.firstElementChild?.tagName === 'g')).toBe(
      true,
    )
  })

  it('renders a visible module action and starts generation when clicked', () => {
    render(
      createElement(LearningMapView, {
        goalId: '00000000-0000-4000-8000-000000000002',
      }),
    )

    const action = screen.getByRole('button', { name: 'Generate module' })

    expect(action.classList.contains('map-action-button')).toBe(true)
    expect((action as HTMLButtonElement).disabled).toBe(false)

    fireEvent.click(action)

    expect(mocks.reset).toHaveBeenCalledOnce()
    expect(mocks.mutate).toHaveBeenCalledWith(
      '00000000-0000-4000-8000-000000000003',
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })
})
