import '@tanstack/react-start/server-only'
import type { z } from 'zod'
import { learningNavigatorAgent } from './agents/learning-navigator-agent'
import { sharedLearningPathRules } from './prompts/learning-path'

export async function generateStructured<T extends z.ZodType>(
  operation: string,
  prompt: string,
  schema: T,
): Promise<z.infer<T>> {
  let failure: unknown
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await learningNavigatorAgent.generate(
        `${sharedLearningPathRules}\n\nOperation: ${operation}\n\n${prompt}${attempt ? '\n\nYour prior output was invalid. Correct it against the schema.' : ''}`,
        { structuredOutput: { schema } },
      )
      return schema.parse(result.object)
    } catch (error) {
      failure = error
    }
  }
  throw new LearningPathAiError('AI_OUTPUT_INVALID', { cause: failure })
}

class LearningPathAiError extends Error {
  constructor(
    public readonly code: 'AI_OUTPUT_INVALID',
    options?: ErrorOptions,
  ) {
    super('The learning path could not be generated safely.', options)
    this.name = 'LearningPathAiError'
  }
}
