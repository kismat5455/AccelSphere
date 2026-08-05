import '@tanstack/react-start/server-only'
import { getPrismaClient } from '#/integrations/prisma/server'
import { createSupabaseRequestClient } from '#/integrations/supabase/server'
import { LearnerResourceNotFoundError } from '../common/server-errors'
import { getLearnerGoal } from '../goals/server'
import { extractPdfContent, PdfProcessingError, validatePdfBytes } from './pdf'
import { learningSourceSchema, pdfSourceMetadataSchema } from './schemas'
import type {
  PdfSourceMetadata,
  SourceFailureCode,
  TextSourceFormInput,
} from './schemas'

const LEARNING_SOURCES_BUCKET = 'learning-sources'

export async function listLearningSources(userId: string, goalId: string) {
  await getLearnerGoal(userId, goalId)
  const sources = await getPrismaClient().learningSource.findMany({
    where: { userId, goalId },
    orderBy: { createdAt: 'desc' },
  })
  return sources.map(serializeSource)
}

export async function createTextLearningSource(
  userId: string,
  goalId: string,
  input: TextSourceFormInput,
) {
  await getLearnerGoal(userId, goalId)
  const now = new Date()
  const source = await getPrismaClient().learningSource.create({
    data: {
      userId,
      goalId,
      kind: 'TEXT',
      status: 'READY',
      title: input.title,
      textContent: input.text,
      processedAt: now,
    },
  })
  return serializeSource(source)
}

export async function preparePdfLearningSource({
  userId,
  goalId,
  metadata,
  bytes,
}: {
  userId: string
  goalId: string
  metadata: PdfSourceMetadata
  bytes: Uint8Array
}) {
  const parsedMetadata = pdfSourceMetadataSchema.parse(metadata)
  validatePdfBytes(bytes)
  await getLearnerGoal(userId, goalId)

  const sourceId = crypto.randomUUID()
  const storagePath = [
    userId,
    goalId,
    sourceId,
    sanitizeFilename(parsedMetadata.filename),
  ].join('/')
  const storage = createSupabaseRequestClient().storage.from(
    LEARNING_SOURCES_BUCKET,
  )
  const upload = await storage.upload(storagePath, bytes, {
    contentType: 'application/pdf',
    upsert: false,
  })
  if (upload.error) throw new Error('PDF upload failed')

  try {
    const source = await getPrismaClient().learningSource.create({
      data: {
        id: sourceId,
        userId,
        goalId,
        kind: 'PDF',
        status: 'PROCESSING',
        title: parsedMetadata.title,
        originalFilename: parsedMetadata.filename,
        mimeType: parsedMetadata.mimeType,
        sizeBytes: parsedMetadata.sizeBytes,
        storagePath,
      },
    })
    return serializeSource(source)
  } catch (error) {
    await storage.remove([storagePath])
    throw error
  }
}

export async function processPdfLearningSource(
  userId: string,
  goalId: string,
  sourceId: string,
) {
  const current = await getPrismaClient().learningSource.findFirst({
    where: { id: sourceId, userId, goalId, kind: 'PDF' },
  })
  if (!current?.storagePath) {
    throw new LearnerResourceNotFoundError('PDF learning source')
  }
  if (current.status === 'READY') return serializeSource(current)

  const download = await createSupabaseRequestClient()
    .storage.from(LEARNING_SOURCES_BUCKET)
    .download(current.storagePath)
  if (download.error) throw new Error('PDF download failed')

  try {
    const bytes = new Uint8Array(await download.data.arrayBuffer())
    const extracted = await extractPdfContent(bytes)
    const source = await getPrismaClient().learningSource.update({
      where: { id: sourceId },
      data: {
        status: 'READY',
        extractedText: extracted.text,
        pageCount: extracted.pageCount,
        processedAt: new Date(),
      },
    })
    return serializeSource(source)
  } catch (error) {
    const failure = normalizePdfFailure(error)
    const source = await getPrismaClient().learningSource.update({
      where: { id: sourceId },
      data: {
        status: 'FAILED',
        failureCode: failure.code,
        failureMessage: failure.message,
        processedAt: new Date(),
      },
    })
    return serializeSource(source)
  }
}

export async function deleteLearningSource(
  userId: string,
  goalId: string,
  sourceId: string,
) {
  const source = await getPrismaClient().learningSource.findFirst({
    where: { id: sourceId, userId, goalId },
  })
  if (!source) throw new LearnerResourceNotFoundError('Learning source')

  if (source.storagePath) {
    const result = await createSupabaseRequestClient()
      .storage.from(LEARNING_SOURCES_BUCKET)
      .remove([source.storagePath])
    if (result.error) throw new Error('PDF removal failed')
  }

  await getPrismaClient().learningSource.delete({ where: { id: source.id } })
  return serializeSource(source)
}

function serializeSource(source: {
  id: string
  goalId: string
  kind: string
  status: string
  title: string
  originalFilename: string | null
  mimeType: string | null
  sizeBytes: number | null
  pageCount: number | null
  failureCode: string | null
  failureMessage: string | null
  processedAt: Date | null
  createdAt: Date
  updatedAt: Date
}) {
  return learningSourceSchema.parse({
    id: source.id,
    goalId: source.goalId,
    kind: source.kind,
    status: source.status,
    title: source.title,
    originalFilename: source.originalFilename ?? undefined,
    mimeType: source.mimeType ?? undefined,
    sizeBytes: source.sizeBytes ?? undefined,
    pageCount: source.pageCount ?? undefined,
    failureCode: source.failureCode ?? undefined,
    failureMessage: source.failureMessage ?? undefined,
    processedAt: source.processedAt?.toISOString(),
    createdAt: source.createdAt.toISOString(),
    updatedAt: source.updatedAt.toISOString(),
  })
}

function sanitizeFilename(filename: string) {
  const sanitized = filename
    .normalize('NFKC')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180)
  return sanitized.toLowerCase().endsWith('.pdf')
    ? sanitized
    : `${sanitized || 'source'}.pdf`
}

function normalizePdfFailure(error: unknown): {
  code: SourceFailureCode
  message: string
} {
  if (error instanceof PdfProcessingError) {
    return { code: error.code, message: error.message }
  }
  return {
    code: 'EXTRACTION_FAILED',
    message: 'We could not extract text from this PDF.',
  }
}
