import { isValidElement } from 'react'
import { Outlet } from '@tanstack/react-router'
import { describe, expect, it } from 'vitest'
import { GoalLayout } from '#/routes/app.goals.$goalId'

describe('goal route layout', () => {
  it('renders matched child routes instead of keeping the goal overview visible', () => {
    const layout = GoalLayout()

    expect(isValidElement(layout)).toBe(true)
    expect(layout.type).toBe(Outlet)
  })
})
