import { describe, expect, test } from 'vitest'
import {
  authCallbackSearchSchema,
  authCodeExchangeInputSchema,
  authCodeExchangeResponseSchema,
  currentUserSchema,
  signInSearchSchema,
} from '../../src/lib/auth/schemas'

describe('authenticated session schemas', () => {
  test('accepts the safe current-user projection', () => {
    expect(
      currentUserSchema.parse({
        id: '11111111-1111-4111-8111-111111111111',
        email: 'learner@example.com',
        displayName: 'Alex Morgan',
      }),
    ).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'learner@example.com',
      displayName: 'Alex Morgan',
    })
  })

  test('rejects unsafe or malformed user projections', () => {
    expect(
      currentUserSchema.safeParse({
        id: 'not-a-user-id',
        email: 'not-an-email',
        displayName: 'a'.repeat(81),
      }).success,
    ).toBe(false)
  })

  test('defaults auth navigation to the internal dashboard', () => {
    expect(
      authCallbackSearchSchema.parse({ code: 'confirmation-code' }),
    ).toEqual({
      code: 'confirmation-code',
      next: '/app',
    })
    expect(signInSearchSchema.parse({})).toEqual({ redirect: '/app' })
  })

  test('rejects external redirect targets', () => {
    expect(
      authCallbackSearchSchema.safeParse({
        code: 'confirmation-code',
        next: 'https://attacker.example',
      }).success,
    ).toBe(false)
    expect(
      signInSearchSchema.safeParse({
        redirect: '//attacker.example',
      }).success,
    ).toBe(false)
  })

  test('bounds auth codes and validates exchange responses', () => {
    expect(
      authCodeExchangeInputSchema.safeParse({ code: 'a'.repeat(2_049) })
        .success,
    ).toBe(false)
    expect(
      authCodeExchangeResponseSchema.parse({
        ok: false,
        error: 'confirmation_failed',
      }),
    ).toEqual({ ok: false, error: 'confirmation_failed' })
  })
})
