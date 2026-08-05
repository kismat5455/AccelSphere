import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { Check, Eye, EyeOff, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { get, useForm } from 'react-hook-form'
import type { ReactNode } from 'react'
import type {
  Path,
  SubmitHandler,
  UseFormRegisterReturn,
  UseFormReturn,
} from 'react-hook-form'
import {
  useSignInPublicUserMutation,
  useSignUpPublicUserMutation,
} from '#/portals/public/auth/mutations'
import {
  publicSignInSchema,
  publicSignUpSchema,
} from '#/portals/public/auth/schemas'
import type {
  PublicSignInInput,
  PublicSignUpInput,
} from '#/portals/public/auth/schemas'
import type { SignInAuthError } from '#/lib/auth/schemas'

type AuthMode = 'signin' | 'signup'

interface AuthPageProps {
  authError?: SignInAuthError
  mode: AuthMode
  redirectTo?: '/app'
}

const benefits = [
  'Start with the outcome you want to achieve',
  'Focus only on the knowledge gaps that matter',
  'Follow a learning path that adapts with you',
]

export function AuthPage({
  authError,
  mode,
  redirectTo = '/app',
}: AuthPageProps) {
  const isSignUp = mode === 'signup'

  return (
    <section className="auth-page">
      <div className="auth-story" aria-labelledby="auth-story-heading">
        <span className="auth-mark" aria-hidden="true">
          A
        </span>
        <p className="eyebrow">Learning, intelligently mapped</p>
        <h1 id="auth-story-heading">Know exactly what to learn next.</h1>
        <p className="auth-story-copy">
          Accel Sphere understands your goal, what you already know, and what is
          standing in your way—then maps the most direct path forward.
        </p>
        <ul className="auth-benefits">
          {benefits.map((benefit) => (
            <li key={benefit}>
              <Check aria-hidden="true" size={18} strokeWidth={2.5} />
              <span>{benefit}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="auth-form-column">
        <div className="auth-card">
          <div className="auth-card-heading">
            <p className="eyebrow">
              {isSignUp ? 'Get started' : 'Welcome back'}
            </p>
            <h2>
              {isSignUp
                ? 'Create your learning profile'
                : 'Continue where you left off'}
            </h2>
            <p>
              {isSignUp
                ? 'Create an account to receive a learning path built around your goals.'
                : 'Sign in to see your progress and your next best step.'}
            </p>
          </div>

          {isSignUp ? (
            <SignUpForm />
          ) : (
            <SignInForm authError={authError} redirectTo={redirectTo} />
          )}

          <p className="auth-switch">
            {isSignUp ? 'Already have an account?' : 'New to Accel Sphere?'}{' '}
            <Link to={isSignUp ? '/signin' : '/signup'}>
              {isSignUp ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>

        <p className="auth-security-note">
          <ShieldCheck aria-hidden="true" size={16} />
          Secure, encrypted account access
        </p>
      </div>
    </section>
  )
}

function SignInForm({
  authError,
  redirectTo,
}: {
  authError?: SignInAuthError
  redirectTo: '/app'
}) {
  const navigate = useNavigate()
  const mutation = useSignInPublicUserMutation()
  const form = useForm<PublicSignInInput>({
    resolver: zodResolver(publicSignInSchema),
    defaultValues: { email: '', password: '' },
  })

  useUnsavedChangesWarning(form.formState.isDirty && !mutation.isSuccess)

  async function onSubmit(input: PublicSignInInput) {
    await mutation.mutateAsync(input)
    await navigate({ to: redirectTo })
  }

  return (
    <AuthFormShell
      formId="signin-form"
      form={form}
      isPending={mutation.isPending}
      mutationError={mutation.error}
      initialError={getCallbackErrorMessage(authError)}
      onSubmit={onSubmit}
      submitLabel="Sign in"
    />
  )
}

function SignUpForm() {
  const navigate = useNavigate()
  const mutation = useSignUpPublicUserMutation()
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(
    null,
  )
  const form = useForm<PublicSignUpInput>({
    resolver: zodResolver(publicSignUpSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  useUnsavedChangesWarning(form.formState.isDirty && !mutation.isSuccess)

  async function onSubmit(input: PublicSignUpInput) {
    const result = await mutation.mutateAsync(input)

    if (result.session) {
      await navigate({ to: '/app' })
      return
    }

    setConfirmationEmail(input.email)
  }

  if (confirmationEmail) {
    return (
      <div className="auth-success" role="status" aria-live="polite">
        <span className="auth-success-icon" aria-hidden="true">
          <Check size={24} strokeWidth={2.5} />
        </span>
        <h3>Check your inbox</h3>
        <p>
          We sent a confirmation link to <strong>{confirmationEmail}</strong>.
          Open it to finish creating your account.
        </p>
        <Link to="/signin" className="auth-secondary-link">
          Return to sign in
        </Link>
      </div>
    )
  }

  return (
    <AuthFormShell
      formId="signup-form"
      form={form}
      isPending={mutation.isPending}
      mutationError={mutation.error}
      onSubmit={onSubmit}
      submitLabel="Create account"
      passwordAutoComplete="new-password"
      beforeFields={
        <FormField
          autoComplete="name"
          error={form.formState.errors.fullName?.message}
          id="signup-form-name"
          label="Full name"
          placeholder="Alex Morgan"
          register={form.register('fullName')}
          type="text"
        />
      }
      afterFields={
        <FormField
          autoComplete="new-password"
          error={form.formState.errors.confirmPassword?.message}
          id="signup-form-confirm-password"
          label="Confirm password"
          placeholder="Re-enter your password"
          register={form.register('confirmPassword')}
          type="password"
        />
      }
    />
  )
}

interface AuthFormShellProps<T extends PublicSignInInput> {
  afterFields?: ReactNode
  beforeFields?: ReactNode
  formId: string
  form: UseFormReturn<T>
  initialError?: string
  isPending: boolean
  mutationError: Error | null
  onSubmit: SubmitHandler<T>
  passwordAutoComplete?: 'current-password' | 'new-password'
  submitLabel: string
}

function AuthFormShell<T extends PublicSignInInput>({
  afterFields,
  beforeFields,
  formId,
  form,
  initialError,
  isPending,
  mutationError,
  onSubmit,
  passwordAutoComplete = 'current-password',
  submitLabel,
}: AuthFormShellProps<T>) {
  const [showPassword, setShowPassword] = useState(false)
  const errors = form.formState.errors
  const emailError = get(errors, 'email.message') as string | undefined
  const passwordError = get(errors, 'password.message') as string | undefined

  useEffect(() => {
    const firstErrorName = Object.keys(errors)[0] as Path<T> | undefined
    if (firstErrorName) form.setFocus(firstErrorName)
  }, [errors, form])

  return (
    <form
      id={formId}
      className="auth-form"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      {beforeFields}

      <FormField
        autoComplete="email"
        error={emailError}
        id={`${formId}-email`}
        inputMode="email"
        label="Email address"
        placeholder="you@example.com"
        register={form.register('email' as Path<T>)}
        spellCheck={false}
        type="email"
      />

      <div className="form-field">
        <label htmlFor={`${formId}-password`}>Password</label>
        <div className="password-input-wrap">
          <input
            {...form.register('password' as Path<T>)}
            aria-describedby={
              passwordError ? `${formId}-password-error` : undefined
            }
            aria-invalid={Boolean(passwordError)}
            autoComplete={passwordAutoComplete}
            id={`${formId}-password`}
            placeholder={
              passwordAutoComplete === 'new-password'
                ? 'At least 8 characters'
                : 'Enter your password'
            }
            type={showPassword ? 'text' : 'password'}
          />
          <button
            type="button"
            className="password-toggle"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
          </button>
        </div>
        <FieldError id={`${formId}-password-error`} message={passwordError} />
      </div>

      {afterFields}

      {(mutationError || initialError) && (
        <p className="auth-form-error" role="alert">
          {mutationError ? getAuthErrorMessage(mutationError) : initialError}
        </p>
      )}

      <button className="auth-submit" disabled={isPending} type="submit">
        {isPending && (
          <LoaderCircle className="auth-spinner" aria-hidden="true" />
        )}
        <span>{submitLabel}</span>
      </button>
    </form>
  )
}

interface FormFieldProps {
  autoComplete: string
  error?: string
  id: string
  inputMode?: 'email'
  label: string
  placeholder: string
  register: UseFormRegisterReturn
  spellCheck?: boolean
  type: 'email' | 'password' | 'text'
}

function FormField({
  error,
  id,
  label,
  register,
  ...inputProps
}: FormFieldProps) {
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <input
        {...register}
        {...inputProps}
        aria-describedby={error ? `${id}-error` : undefined}
        aria-invalid={Boolean(error)}
        id={id}
      />
      <FieldError id={`${id}-error`} message={error} />
    </div>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p className="field-error" id={id} role="alert">
      {message}
    </p>
  )
}

function getAuthErrorMessage(error: Error) {
  const message = error.message.toLowerCase()

  if (message.includes('invalid login credentials')) {
    return 'The email or password you entered is incorrect.'
  }
  if (message.includes('email not confirmed')) {
    return 'Confirm your email address before signing in.'
  }
  if (
    message.includes('already registered') ||
    message.includes('already exists')
  ) {
    return 'An account with this email already exists. Try signing in instead.'
  }

  return 'We couldn’t complete that request. Please try again.'
}

function getCallbackErrorMessage(error?: SignInAuthError) {
  if (error === 'confirmation_failed') {
    return 'That confirmation link is invalid or has expired. Request a new link and try again.'
  }
  if (error === 'service_unavailable') {
    return 'Account confirmation is temporarily unavailable. Please try again.'
  }
  return undefined
}

function useUnsavedChangesWarning(shouldWarn: boolean) {
  useEffect(() => {
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      if (!shouldWarn) return
      event.preventDefault()
    }

    window.addEventListener('beforeunload', warnBeforeLeaving)
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving)
  }, [shouldWarn])
}
