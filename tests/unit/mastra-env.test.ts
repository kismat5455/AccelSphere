import { describe, expect, test } from 'vitest'
import {
  DEFAULT_MASTRA_MODEL,
  mastraServerEnvSchema,
} from '../../src/lib/env.server'

describe('Mastra server environment', () => {
  test('uses the approved default model', () => {
    expect(mastraServerEnvSchema.parse({}).MASTRA_MODEL).toBe(
      DEFAULT_MASTRA_MODEL,
    )
  })

  test('accepts an OpenAI key and model-router ID', () => {
    expect(
      mastraServerEnvSchema.parse({
        OPENAI_API_KEY: 'test-key',
        MASTRA_MODEL: 'openai/gpt-5-mini',
      }),
    ).toEqual({
      OPENAI_API_KEY: 'test-key',
      MASTRA_MODEL: 'openai/gpt-5-mini',
    })
  })

  test('allows a missing OpenAI key', () => {
    expect(mastraServerEnvSchema.parse({}).OPENAI_API_KEY).toBeUndefined()
  })

  test('rejects a non-OpenAI model-router ID', () => {
    expect(() =>
      mastraServerEnvSchema.parse({ MASTRA_MODEL: 'anthropic/claude' }),
    ).toThrow()
  })
})
