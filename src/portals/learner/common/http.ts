import { z } from 'zod'

const apiErrorSchema = z.object({ error: z.string() })

export async function requestLearnerJson<T>(
  path: string,
  responseSchema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  const payload: unknown = await response.json()

  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(payload)
    throw new Error(parsed.success ? parsed.data.error : 'request_failed')
  }

  return responseSchema.parse(payload)
}
