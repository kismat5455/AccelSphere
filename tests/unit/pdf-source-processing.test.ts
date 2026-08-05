import { describe, expect, test } from 'vitest'
import {
  normalizeExtractedText,
  PdfProcessingError,
  validatePdfBytes,
} from '../../src/portals/learner/sources/pdf'
import { MAX_PDF_BYTES } from '../../src/portals/learner/sources/schemas'

describe('PDF source boundaries', () => {
  test('accepts a PDF signature and normalizes extracted text', () => {
    expect(() =>
      validatePdfBytes(new TextEncoder().encode('%PDF-1.7 body')),
    ).not.toThrow()
    expect(
      normalizeExtractedText('  First\u0000  line\r\n\r\n\r\nSecond  '),
    ).toBe('First line\n\nSecond')
  })

  test('rejects a spoofed PDF', () => {
    expect(() =>
      validatePdfBytes(new TextEncoder().encode('not a pdf')),
    ).toThrow(PdfProcessingError)
  })

  test('rejects files above the MVP limit before parsing', () => {
    const bytes = new Uint8Array(MAX_PDF_BYTES + 1)
    bytes.set(new TextEncoder().encode('%PDF-'))
    expect(() => validatePdfBytes(bytes)).toThrow('6 MB or smaller')
  })
})
