import { z } from 'zod'

export const MAX_PDF_BYTES = 6 * 1024 * 1024
export const MAX_SOURCE_CHARACTERS = 200_000

const sourceKindSchema = z.enum(['TEXT', 'PDF'])
const sourceStatusSchema = z.enum(['PROCESSING', 'READY', 'FAILED'])
export const sourceFailureCodeSchema = z.enum([
  'INVALID_PDF',
  'ENCRYPTED_PDF',
  'IMAGE_ONLY',
  'TOO_LARGE',
  'EXTRACTION_FAILED',
])

export const textSourceFormSchema = z.object({
  title: z.string().trim().min(1, 'Enter a source title.').max(160),
  text: z
    .string()
    .trim()
    .min(20, 'Add at least 20 characters of useful context.')
    .max(MAX_SOURCE_CHARACTERS),
})

export const pdfSourceMetadataSchema = z.object({
  title: z.string().trim().min(1).max(160),
  filename: z.string().trim().min(1).max(255),
  mimeType: z.literal('application/pdf'),
  sizeBytes: z.number().int().positive().max(MAX_PDF_BYTES),
})

export const pdfSourceFormSchema = z.object({
  title: z.string().trim().min(1, 'Enter a source title.').max(160),
  file: z
    .custom<File>(
      (value) => typeof File !== 'undefined' && value instanceof File,
      'Choose a PDF file.',
    )
    .refine((file) => file.type === 'application/pdf', 'Choose a PDF file.')
    .refine(
      (file) => file.size <= MAX_PDF_BYTES,
      'PDF must be 6 MB or smaller.',
    ),
})

export const learningSourceSchema = z.object({
  id: z.uuid(),
  goalId: z.uuid(),
  kind: sourceKindSchema,
  status: sourceStatusSchema,
  title: z.string(),
  originalFilename: z.string().optional(),
  mimeType: z.string().optional(),
  sizeBytes: z.number().int().nonnegative().optional(),
  pageCount: z.number().int().positive().optional(),
  failureCode: sourceFailureCodeSchema.optional(),
  failureMessage: z.string().optional(),
  processedAt: z.iso.datetime().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export const learningSourcesResponseSchema = z.object({
  sources: z.array(learningSourceSchema),
})

export const learningSourceResponseSchema = z.object({
  source: learningSourceSchema,
})

export type TextSourceFormInput = z.infer<typeof textSourceFormSchema>
export type PdfSourceMetadata = z.infer<typeof pdfSourceMetadataSchema>
export type PdfSourceFormInput = z.infer<typeof pdfSourceFormSchema>
export type LearningSource = z.infer<typeof learningSourceSchema>
export type SourceFailureCode = z.infer<typeof sourceFailureCodeSchema>
