import { describe, expect, test } from 'vitest'
import {
  publicSignInSchema,
  publicSignUpSchema,
} from '../../src/portals/public/auth/schemas'

describe('public auth schemas', () => {
  test('normalizes valid sign-in credentials', () => {
    expect(
      publicSignInSchema.parse({
        email: '  person@example.com  ',
        password: 'secret',
      }),
    ).toEqual({ email: 'person@example.com', password: 'secret' })
  })

  test('rejects an invalid email address', () => {
    const result = publicSignInSchema.safeParse({
      email: 'not-an-email',
      password: 'secret',
    })

    expect(result.success).toBe(false)
  })

  test('requires matching passwords with a minimum length', () => {
    const shortPassword = publicSignUpSchema.safeParse({
      fullName: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'short',
      confirmPassword: 'short',
    })
    const mismatchedPassword = publicSignUpSchema.safeParse({
      fullName: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'long-enough',
      confirmPassword: 'different',
    })

    expect(shortPassword.success).toBe(false)
    expect(mismatchedPassword.success).toBe(false)
  })
})
