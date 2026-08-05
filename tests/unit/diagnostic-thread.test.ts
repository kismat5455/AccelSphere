// @vitest-environment jsdom

import { createElement } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DiagnosticThread } from '#/routes/-components/DiagnosticThread'

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    isPending: false,
    isError: true,
  }),
}))

vi.mock('@tanstack/react-router', () => ({
  Link: 'a',
}))

vi.mock('motion/react', () => ({
  motion: { li: 'li' },
  useReducedMotion: () => true,
}))

vi.mock('#/portals/learner/path/queries', () => ({
  diagnosticQueryOptions: vi.fn(),
}))

vi.mock('#/portals/learner/path/mutations', () => ({
  useStartDiagnosticMutation: () => ({
    isPending: false,
    isError: false,
    mutate: mocks.start,
  }),
  useAnswerDiagnosticMutation: () => ({
    isPending: false,
    isError: false,
    mutate: vi.fn(),
  }),
  useCompleteDiagnosticMutation: () => ({
    isPending: false,
    isError: false,
    mutate: vi.fn(),
  }),
}))

vi.mock('#/routes/-components/use-unsaved-changes-warning', () => ({
  useUnsavedChangesWarning: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('diagnostic introduction', () => {
  it('renders a clear starting state and starts the diagnostic', () => {
    render(
      createElement(DiagnosticThread, {
        goalId: '00000000-0000-4000-8000-000000000001',
      }),
    )

    expect(
      screen.getByRole('heading', { name: 'Discover your starting point' }),
    ).toBeTruthy()
    expect(screen.getByRole('list', { name: 'What to expect' })).toBeTruthy()

    const action = screen.getByRole('button', { name: 'Start diagnostic' })
    expect(action.classList.contains('diagnostic-primary-action')).toBe(true)

    fireEvent.click(action)
    expect(mocks.start).toHaveBeenCalledOnce()
  })
})
