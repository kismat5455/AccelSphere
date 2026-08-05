// @vitest-environment jsdom

import { createElement } from 'react'
import type { ReactNode } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LearningModuleView } from '#/routes/-components/LearningModuleView'

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: (options: { kind: string }) =>
    options.kind === 'module'
      ? {
          isPending: false,
          isError: false,
          data: {
            module: {
              id: '00000000-0000-4000-8000-000000000001',
              goalId: '00000000-0000-4000-8000-000000000002',
              mapNodeId: '00000000-0000-4000-8000-000000000003',
              status: 'READY',
              title: 'Build a dependable API',
              purpose: 'Turn core concepts into a repeatable workflow.',
              prerequisites: ['JavaScript fundamentals'],
              outcomes: ['Design a validated HTTP endpoint'],
              sections: [
                {
                  type: 'EXPLANATION',
                  heading: 'Start with boundaries',
                  body: 'Validate input before executing business logic.',
                },
              ],
              activities: [
                {
                  id: '00000000-0000-4000-8000-000000000004',
                  type: 'EXERCISE',
                  title: 'Design an endpoint',
                  prompt: 'Describe the request and response contract.',
                  rubric: ['Includes runtime validation'],
                  required: true,
                  position: 0,
                },
              ],
            },
          },
        }
      : { data: { submissions: [] } },
}))
vi.mock('@tanstack/react-router', async () => {
  const { createElement: createLinkElement } = await import('react')
  return {
    Link: ({ children }: { children: ReactNode }) =>
      createLinkElement('a', { href: '#map' }, children),
  }
})
vi.mock('#/portals/learner/path/queries', () => ({
  learningModuleQueryOptions: () => ({ kind: 'module' }),
  activitySubmissionsQueryOptions: () => ({ kind: 'attempts' }),
}))
vi.mock('#/portals/learner/path/mutations', () => ({
  useSubmitActivityMutation: () => ({
    isPending: false,
    isError: false,
    data: undefined,
    mutate: mocks.mutate,
  }),
}))
vi.mock('#/routes/-components/use-unsaved-changes-warning', () => ({
  useUnsavedChangesWarning: vi.fn(),
}))
vi.mock('#/routes/-components/ArtifactFeedback', () => ({
  ArtifactFeedback: () => null,
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('learning module experience', () => {
  it('renders a guided lesson hierarchy and validates practice submissions', () => {
    render(
      createElement(LearningModuleView, {
        goalId: '00000000-0000-4000-8000-000000000002',
        moduleId: '00000000-0000-4000-8000-000000000001',
      }),
    )

    expect(screen.getByText('Back to learning map')).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'Build a dependable API' }),
    ).toBeTruthy()
    expect(
      screen.getByRole('heading', { name: 'What you’ll be able to do' }),
    ).toBeTruthy()

    const submit = screen.getByRole('button', { name: 'Submit response' })
    expect(submit.classList.contains('activity-submit')).toBe(true)

    fireEvent.click(submit)
    expect(screen.getByRole('alert').textContent).toContain(
      'Write a response before submitting.',
    )
    expect(mocks.mutate).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Your response'), {
      target: { value: 'I would validate the payload with Zod.' },
    })
    fireEvent.click(submit)

    expect(mocks.mutate).toHaveBeenCalledOnce()
  })
})
