import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import {
  useCreateLearnerGoalMutation,
  useUpdateLearnerGoalMutation,
} from '#/portals/learner/goals/mutations'
import { learnerGoalFormSchema } from '#/portals/learner/goals/schemas'
import type {
  LearnerGoal,
  LearnerGoalFormInput,
  LearnerGoalFormValues,
} from '#/portals/learner/goals/schemas'
import { useUnsavedChangesWarning } from './use-unsaved-changes-warning'
import {
  FormField,
  MutationFeedback,
  optionalNumber,
  submitTextareaOnShortcut,
} from './LearnerProfileForm'

export function GoalForm({ goal }: { goal?: LearnerGoal }) {
  const createMutation = useCreateLearnerGoalMutation()
  const updateMutation = useUpdateLearnerGoalMutation()
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<LearnerGoalFormValues, unknown, LearnerGoalFormInput>({
    resolver: zodResolver(learnerGoalFormSchema),
    defaultValues: {
      title: goal?.title ?? '',
      originalStatement: goal?.originalStatement ?? '',
      successOutcome: goal?.successOutcome ?? '',
      motivation: goal?.motivation,
      targetDate: goal?.targetDate,
      weeklyMinutes: goal?.weeklyMinutes,
      currentContext: goal?.currentContext,
    },
  })
  const pending = createMutation.isPending || updateMutation.isPending
  const failed = createMutation.isError || updateMutation.isError
  useUnsavedChangesWarning(isDirty && !pending)

  const submit = (input: LearnerGoalFormInput) => {
    if (goal) {
      updateMutation.mutate(
        { goalId: goal.id, input },
        { onSuccess: ({ goal: updated }) => reset(updated) },
      )
      return
    }

    createMutation.mutate(input, { onSuccess: () => reset() })
  }

  return (
    <form
      className="learner-form goal-form"
      onSubmit={handleSubmit(submit)}
      noValidate
    >
      <div className="section-heading-row">
        <div>
          <p className="eyebrow">{goal ? 'Goal settings' : 'Step 2 of 2'}</p>
          <h2>{goal ? 'Edit goal' : 'Define a goal'}</h2>
        </div>
      </div>
      <FormField label="Short title" error={errors.title?.message}>
        <input
          {...register('title')}
          aria-invalid={Boolean(errors.title)}
          placeholder="e.g. Backend engineering…"
        />
      </FormField>
      <FormField
        label="Why does this matter?"
        error={errors.motivation?.message}
      >
        <textarea
          {...register('motivation')}
          aria-invalid={Boolean(errors.motivation)}
          placeholder="e.g. This will let me qualify for backend roles…"
          onKeyDown={submitTextareaOnShortcut}
        />
      </FormField>
      <FormField
        label="Relevant context"
        error={errors.currentContext?.message}
      >
        <textarea
          {...register('currentContext')}
          aria-invalid={Boolean(errors.currentContext)}
          placeholder="e.g. I have built small React applications…"
          onKeyDown={submitTextareaOnShortcut}
        />
      </FormField>
      <FormField
        label="What do you want to accomplish?"
        error={errors.originalStatement?.message}
      >
        <textarea
          {...register('originalStatement')}
          aria-invalid={Boolean(errors.originalStatement)}
          placeholder="e.g. I want to become confident building backend services…"
          onKeyDown={submitTextareaOnShortcut}
        />
      </FormField>
      <FormField
        label="What will success look like?"
        error={errors.successOutcome?.message}
      >
        <textarea
          {...register('successOutcome')}
          aria-invalid={Boolean(errors.successOutcome)}
          placeholder="e.g. I can design, secure, test, and deploy an API…"
          onKeyDown={submitTextareaOnShortcut}
        />
      </FormField>
      <div className="form-columns">
        <FormField label="Target date" error={errors.targetDate?.message}>
          <input
            {...register('targetDate')}
            aria-invalid={Boolean(errors.targetDate)}
            type="date"
          />
        </FormField>
        <FormField
          label="Minutes per week"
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
      </div>
      <MutationFeedback
        pending={pending}
        error={
          failed
            ? `We couldn’t ${goal ? 'update' : 'create'} this goal.`
            : undefined
        }
        label={goal ? 'Save changes' : 'Create learning goal'}
      />
    </form>
  )
}
