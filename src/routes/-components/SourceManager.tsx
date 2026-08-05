import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  LoaderCircle,
  Trash2,
} from 'lucide-react'
import {
  useCreateTextLearningSourceMutation,
  useDeleteLearningSourceMutation,
  useUploadPdfLearningSourceMutation,
} from '#/portals/learner/sources/mutations'
import { learningSourcesQueryOptions } from '#/portals/learner/sources/queries'
import {
  pdfSourceFormSchema,
  textSourceFormSchema,
} from '#/portals/learner/sources/schemas'
import type {
  LearningSource,
  PdfSourceFormInput,
  TextSourceFormInput,
} from '#/portals/learner/sources/schemas'
import {
  FormField,
  MutationFeedback,
  submitTextareaOnShortcut,
} from './LearnerProfileForm'
import { useUnsavedChangesWarning } from './use-unsaved-changes-warning'

export function SourceManager({ goalId }: { goalId: string }) {
  const query = useQuery(learningSourcesQueryOptions(goalId))
  const reduceMotion = useReducedMotion()

  return (
    <section className="source-manager" aria-labelledby="sources-heading">
      <header className="source-manager-header">
        <div>
          <p className="eyebrow">Learning evidence</p>
          <h2 id="sources-heading">Add what you already know</h2>
          <p>
            Paste notes or upload a readable PDF. Accel Sphere will use this
            evidence during diagnosis.
          </p>
        </div>
      </header>

      <div className="source-form-grid">
        <TextSourceForm goalId={goalId} />
        <PdfSourceForm goalId={goalId} />
      </div>

      {query.isPending ? (
        <p aria-live="polite">Loading evidence…</p>
      ) : query.isError ? (
        <div className="source-error" role="alert">
          <p>We couldn’t load your evidence.</p>
          <button type="button" onClick={() => query.refetch()}>
            Try again
          </button>
        </div>
      ) : query.data.sources.length === 0 ? (
        <div className="source-empty">
          <FileText aria-hidden="true" />
          <p>
            No evidence yet. You can continue with just your goal if needed.
          </p>
        </div>
      ) : (
        <motion.ul className="source-list" layout={!reduceMotion}>
          <AnimatePresence initial={false}>
            {query.data.sources.map((source) => (
              <SourceCard
                key={source.id}
                goalId={goalId}
                source={source}
                reduceMotion={Boolean(reduceMotion)}
              />
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </section>
  )
}

function TextSourceForm({ goalId }: { goalId: string }) {
  const mutation = useCreateTextLearningSourceMutation(goalId)
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<TextSourceFormInput>({
    resolver: zodResolver(textSourceFormSchema),
    defaultValues: { title: '', text: '' },
  })
  useUnsavedChangesWarning(isDirty && !mutation.isPending)

  return (
    <form
      className="source-form"
      onSubmit={handleSubmit((input) =>
        mutation.mutate({ goalId, input }, { onSuccess: () => reset() }),
      )}
      noValidate
    >
      <h3>Paste text</h3>
      <FormField label="Source title" error={errors.title?.message}>
        <input
          {...register('title')}
          aria-invalid={Boolean(errors.title)}
          placeholder="e.g. My project notes…"
        />
      </FormField>
      <FormField label="Notes or document text" error={errors.text?.message}>
        <textarea
          {...register('text')}
          aria-invalid={Boolean(errors.text)}
          placeholder="Paste the material that should inform your path…"
          onKeyDown={submitTextareaOnShortcut}
        />
      </FormField>
      <MutationFeedback
        pending={mutation.isPending}
        error={mutation.isError ? 'We couldn’t add this text.' : undefined}
        label="Add text evidence"
      />
    </form>
  )
}

function PdfSourceForm({ goalId }: { goalId: string }) {
  const [progress, setProgress] = useState(0)
  const mutation = useUploadPdfLearningSourceMutation(goalId)
  const {
    register,
    setValue,
    reset,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<PdfSourceFormInput>({
    resolver: zodResolver(pdfSourceFormSchema),
    defaultValues: { title: '' },
  })
  useUnsavedChangesWarning(isDirty && !mutation.isPending)

  return (
    <form
      className="source-form"
      onSubmit={handleSubmit((input) => {
        setProgress(0)
        mutation.mutate(
          { goalId, input, onProgress: setProgress },
          {
            onSuccess: () => {
              reset()
              setProgress(0)
            },
          },
        )
      })}
      noValidate
    >
      <h3>Upload PDF</h3>
      <FormField label="Source title" error={errors.title?.message}>
        <input
          {...register('title')}
          aria-invalid={Boolean(errors.title)}
          placeholder="e.g. Course handbook…"
        />
      </FormField>
      <label className="form-field file-field">
        <span>PDF file, up to 6 MB</span>
        <input
          name="sourcePdf"
          type="file"
          accept="application/pdf,.pdf"
          aria-invalid={Boolean(errors.file)}
          onChange={(event) => {
            const file = event.currentTarget.files?.[0]
            if (file)
              setValue('file', file, {
                shouldDirty: true,
                shouldValidate: true,
              })
          }}
        />
        {errors.file?.message ? (
          <small className="field-error">{errors.file.message}</small>
        ) : null}
      </label>
      {mutation.isPending ? (
        <div className="upload-progress" aria-live="polite">
          <span>
            {progress < 100 ? `Uploading ${progress}%` : 'Extracting text…'}
          </span>
          <progress max={100} value={progress} />
        </div>
      ) : null}
      <MutationFeedback
        pending={mutation.isPending}
        error={mutation.isError ? 'We couldn’t process this PDF.' : undefined}
        label="Upload PDF evidence"
      />
    </form>
  )
}

function SourceCard({
  goalId,
  source,
  reduceMotion,
}: {
  goalId: string
  source: LearningSource
  reduceMotion: boolean
}) {
  const remove = useDeleteLearningSourceMutation(goalId)
  const status = sourceStatus(source)

  return (
    <motion.li
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
    >
      <div
        className={`source-status source-status-${source.status.toLowerCase()}`}
      >
        {status.icon}
        <span>{status.label}</span>
      </div>
      <div className="source-card-copy">
        <h3>{source.title}</h3>
        <p>
          {source.kind === 'TEXT'
            ? 'Plain text'
            : `${source.originalFilename ?? 'PDF'}${source.pageCount ? ` · ${source.pageCount} pages` : ''}`}
        </p>
        {source.failureMessage ? (
          <small className="field-error">{source.failureMessage}</small>
        ) : null}
      </div>
      <button
        className="icon-button-danger"
        type="button"
        aria-label={`Remove ${source.title}`}
        disabled={remove.isPending}
        onClick={() => {
          if (!window.confirm(`Remove “${source.title}”?`)) return
          remove.mutate({ goalId, sourceId: source.id })
        }}
      >
        <Trash2 aria-hidden="true" />
      </button>
    </motion.li>
  )
}

function sourceStatus(source: LearningSource) {
  if (source.status === 'READY') {
    return { label: 'Ready', icon: <CheckCircle2 aria-hidden="true" /> }
  }
  if (source.status === 'FAILED') {
    return {
      label: 'Needs attention',
      icon: <AlertCircle aria-hidden="true" />,
    }
  }
  return { label: 'Processing', icon: <LoaderCircle aria-hidden="true" /> }
}
