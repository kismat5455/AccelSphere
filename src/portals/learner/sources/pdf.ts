import { MAX_PDF_BYTES, MAX_SOURCE_CHARACTERS } from './schemas'
import type { SourceFailureCode } from './schemas'

const PDF_SIGNATURE = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])
const MAX_PDF_PAGES = 200

export function validatePdfBytes(bytes: Uint8Array) {
  if (bytes.byteLength > MAX_PDF_BYTES) {
    throw new PdfProcessingError('TOO_LARGE', 'PDF must be 6 MB or smaller.')
  }

  const signatureMatches = PDF_SIGNATURE.every(
    (value, index) => bytes[index] === value,
  )
  if (!signatureMatches) {
    throw new PdfProcessingError('INVALID_PDF', 'File is not a valid PDF.')
  }
}

export async function extractPdfContent(bytes: Uint8Array) {
  validatePdfBytes(bytes)

  try {
    const { extractText, getDocumentProxy } = await import('unpdf')
    const document = await getDocumentProxy(bytes)
    if (document.numPages > MAX_PDF_PAGES) {
      throw new PdfProcessingError(
        'TOO_LARGE',
        `PDF cannot exceed ${MAX_PDF_PAGES} pages.`,
      )
    }

    const result = await extractText(document, { mergePages: true })
    const text = normalizeExtractedText(result.text)
    if (text.length < 20) {
      throw new PdfProcessingError(
        'IMAGE_ONLY',
        'This PDF has no readable text. OCR is not supported in the MVP.',
      )
    }

    return {
      text: text.slice(0, MAX_SOURCE_CHARACTERS),
      pageCount: result.totalPages,
    }
  } catch (error) {
    if (error instanceof PdfProcessingError) throw error
    const message = error instanceof Error ? error.message.toLowerCase() : ''
    if (message.includes('password') || message.includes('encrypted')) {
      throw new PdfProcessingError(
        'ENCRYPTED_PDF',
        'Password-protected PDFs are not supported.',
      )
    }
    throw new PdfProcessingError(
      'EXTRACTION_FAILED',
      'We could not extract text from this PDF.',
    )
  }
}

export function normalizeExtractedText(text: string) {
  return text
    .replaceAll('\u0000', '')
    .replace(/[^\S\r\n]+/g, ' ')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export class PdfProcessingError extends Error {
  constructor(
    readonly code: SourceFailureCode,
    message: string,
  ) {
    super(message)
    this.name = 'PdfProcessingError'
  }
}
