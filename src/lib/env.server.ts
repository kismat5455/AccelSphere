import { createEnv } from '@t3-oss/env-core'
import { z } from 'zod'

export const envServer = createEnv({
  server: {
    DATABASE_URL: z.url().optional(),
    DIRECT_URL: z.url().optional(),
    SUPABASE_SECRET_KEY: z.string().min(1).optional(),
    REDIS_URL: z.url().optional(),
    DO_SPACES_ENDPOINT: z.url().optional(),
    DO_SPACES_REGION: z.string().trim().min(1).optional(),
    DO_SPACES_BUCKET: z.string().trim().min(1).optional(),
    DO_SPACES_KEY: z.string().trim().min(1).optional(),
    DO_SPACES_SECRET: z.string().trim().min(1).optional(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
})

export function hasPrismaConfig() {
  return Boolean(envServer.DATABASE_URL)
}

export function hasDigitalOceanSpacesConfig() {
  return Boolean(
    envServer.DO_SPACES_ENDPOINT &&
    envServer.DO_SPACES_REGION &&
    envServer.DO_SPACES_BUCKET &&
    envServer.DO_SPACES_KEY &&
    envServer.DO_SPACES_SECRET,
  )
}
