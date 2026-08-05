// @vitest-environment jsdom

import { createElement } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DiagnosisReview } from '#/routes/-components/DiagnosisReview'

const mocks = vi.hoisted(() => ({
  generate: vi.fn(),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    isPending: false,
    isError: false,
    data: {
      summary:
        'You have a strong foundation and need more production practice.',
      findings: [
        {
          kind: 'STRENGTH',
          conceptKey: 'full-stack-foundation',
          label: 'Strong full-stack foundation',
          explanation: 'You can reliably build and deploy product features.',
          confidence: 90,
          importance: 80,
          evidenceRefs: [],
        },
        {
          kind: 'ROOT_CAUSE',
          conceptKey: 'decision-paralysis',
          label: 'Decision paralysis',
          explanation: 'Research often replaces implementation.',
          confidence: 95,
          importance: 95,
          evidenceRefs: [],
        },
      ],
    },
  }),
}))

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, className }: React.ComponentProps<'a'>) =>
    createElement('a', { className, href: '#' }, children),
}))

vi.mock('#/portals/learner/path/queries', () => ({
  diagnosisQueryOptions: vi.fn(),
}))

vi.mock('#/portals/learner/path/mutations', () => ({
  useGenerateLearningMapMutation: () => ({
    isPending: false,
    isSuccess: false,
    isError: false,
    mutate: mocks.generate,
  }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('diagnosis review', () => {
  it('presents findings and generates a learning path', () => {
    render(
      createElement(DiagnosisReview, {
        goalId: '00000000-0000-4000-8000-000000000001',
      }),
    )

    expect(
      screen.getByRole('heading', { name: 'Your learning diagnosis' }),
    ).toBeTruthy()
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getByText('2 findings')).toBeTruthy()
    expect(screen.getAllByText('Confidence')).toHaveLength(2)

    fireEvent.click(
      screen.getByRole('button', { name: 'Generate learning path' }),
    )
    expect(mocks.generate).toHaveBeenCalledOnce()
  })
})
