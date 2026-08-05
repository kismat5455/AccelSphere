import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useSaveLearnerProfileMutation } from '#/portals/learner/profile/mutations'
import { learnerProfileFormSchema } from '#/portals/learner/profile/schemas'
import type {
  LearnerProfile,
  LearnerProfileFormInput,
  LearnerProfileFormValues,
} from '#/portals/learner/profile/schemas'
import { useUnsavedChangesWarning } from './use-unsaved-changes-warning'

export function LearnerProfileForm({ profile }: { profile?: LearnerProfile }) {
  const mutation = useSaveLearnerProfileMutation()
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<LearnerProfileFormValues, unknown, LearnerProfileFormInput>({
    resolver: zodResolver(learnerProfileFormSchema),
    defaultValues: {
      displayName: profile?.displayName ?? '',
      experienceSummary: profile?.experienceSummary,
      weeklyMinutes: profile?.weeklyMinutes,
      explanationPreference: profile?.explanationPreference,
      constraints: profile?.constraints,
    },
  })
  useUnsavedChangesWarning(isDirty && !mutation.isSuccess)

  return (
    <form
      className="learner-form"
      onSubmit={handleSubmit((input) =>
        mutation.mutate(input, {
          onSuccess: ({ profile: saved }) => {
            if (saved) reset(saved)
          },
        }),
      )}
      noValidate
    >
      <FormField
        label="What should we call you?"
        error={errors.displayName?.message}
      >
        <input
          {...register('displayName')}
          aria-invalid={Boolean(errors.displayName)}
          autoComplete="name"
          placeholder="e.g. Alex…"
        />
      </FormField>
      <FormField
        label="What experience are you bringing?"
        error={errors.experienceSummary?.message}
      >
        <textarea
          {...register('experienceSummary')}
          aria-invalid={Boolean(errors.experienceSummary)}
          placeholder="e.g. I know basic JavaScript but have not built a backend…"
          onKeyDown={submitTextareaOnShortcut}
        />
      </FormField>
      <FormField
        label="Minutes available each week"
        error={errors.weeklyMinutes?.message}
      >
        <input
          {...register('weeklyMinutes', { setValueAs: optionalNumber })}
          aria-invalid={Boolean(errors.weeklyMinutes)}
          type="number"
          inputMode="numeric"
          min={15}
          max={10080}
          placeholder="e.g. 300…"
        />
      </FormField>
      <FormField
        label="How do you like concepts explained?"
        error={errors.explanationPreference?.message}
      >
        <textarea
          {...register('explanationPreference')}
          aria-invalid={Boolean(errors.explanationPreference)}
          placeholder="e.g. Show me a worked example before the theory…"
          onKeyDown={submitTextareaOnShortcut}
        />
      </FormField>
      <FormField label="Any constraints?" error={errors.constraints?.message}>
        <textarea
          {...register('constraints')}
          aria-invalid={Boolean(errors.constraints)}
          placeholder="e.g. Mobile only on weekdays…"
          onKeyDown={submitTextareaOnShortcut}
        />
      </FormField>
      <MutationFeedback
        pending={mutation.isPending}
        error={mutation.isError ? 'We couldn’t save your profile.' : undefined}
        label="Save profile"
      />
    </form>
  )
}

export function FormField({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {children}
      {error ? <small className="field-error">{error}</small> : null}
    </label>
  )
}

export function MutationFeedback({
  pending,
  error,
  label,
}: {
  pending: boolean
  error?: string
  label: string
}) {
  return (
    <div className="form-actions">
      <button className="button-link" type="submit" disabled={pending}>
        {pending ? (
          <span className="button-spinner" aria-hidden="true" />
        ) : null}
        {label}
      </button>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function optionalNumber(value: unknown) {
  return value === '' || value === null ? undefined : Number(value)
}

export function submitTextareaOnShortcut(
  event: React.KeyboardEvent<HTMLTextAreaElement>,
) {
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
    event.currentTarget.form?.requestSubmit()
  }
}
