import {
  learningSourceResponseSchema,
  learningSourcesResponseSchema,
} from './schemas'
import { requestLearnerJson } from '../common/http'
import type { PdfSourceFormInput, TextSourceFormInput } from './schemas'

export async function listLearningSourcesRequest(goalId: string) {
  return requestLearnerJson(
    `/api/learner/goals/${encodeURIComponent(goalId)}/sources`,
    learningSourcesResponseSchema,
  )
}

export async function createTextLearningSourceRequest({
  goalId,
  input,
}: {
  goalId: string
  input: TextSourceFormInput
}) {
  return requestLearnerJson(
    `/api/learner/goals/${encodeURIComponent(goalId)}/sources/text`,
    learningSourceResponseSchema,
    { method: 'POST', body: JSON.stringify(input) },
  )
}

export async function uploadPdfLearningSourceRequest({
  goalId,
  input,
  onProgress,
}: {
  goalId: string
  input: PdfSourceFormInput
  onProgress?: (progress: number) => void
}) {
  const prepared = await uploadPdf(goalId, input, onProgress)
  return requestLearnerJson(
    `/api/learner/goals/${encodeURIComponent(goalId)}/sources/${prepared.source.id}/process`,
    learningSourceResponseSchema,
    { method: 'POST' },
  )
}

export async function deleteLearningSourceRequest({
  goalId,
  sourceId,
}: {
  goalId: string
  sourceId: string
}) {
  return requestLearnerJson(
    `/api/learner/goals/${encodeURIComponent(goalId)}/sources/${encodeURIComponent(sourceId)}`,
    learningSourceResponseSchema,
    { method: 'DELETE' },
  )
}

function uploadPdf(
  goalId: string,
  input: PdfSourceFormInput,
  onProgress?: (progress: number) => void,
) {
  return new Promise<ReturnType<typeof learningSourceResponseSchema.parse>>(
    (resolve, reject) => {
      const formData = new FormData()
      formData.set('title', input.title)
      formData.set('file', input.file)

      const request = new XMLHttpRequest()
      request.open(
        'POST',
        `/api/learner/goals/${encodeURIComponent(goalId)}/sources/pdf/prepare`,
      )
      request.responseType = 'json'
      request.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          onProgress?.(Math.round((event.loaded / event.total) * 100))
        }
      })
      request.addEventListener('load', () => {
        if (request.status < 200 || request.status >= 300) {
          reject(new Error('pdf_upload_failed'))
          return
        }
        try {
          resolve(learningSourceResponseSchema.parse(request.response))
        } catch (error) {
          reject(error)
        }
      })
      request.addEventListener('error', () =>
        reject(new Error('network_error')),
      )
      request.send(formData)
    },
  )
}
