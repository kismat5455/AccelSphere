import { z } from 'zod'

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email address.')
  .email('Enter a valid email address.')

const passwordSchema = z
  .string()
  .min(1, 'Enter your password.')
  .min(8, 'Password must be at least 8 characters.')

export const publicSignInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.'),
})

export const publicSignUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(1, 'Enter your name.')
      .max(80, 'Name must be 80 characters or fewer.'),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
  })
  .refine(({ confirmPassword, password }) => confirmPassword === password, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

export type PublicSignInInput = z.infer<typeof publicSignInSchema>
export type PublicSignUpInput = z.infer<typeof publicSignUpSchema>
