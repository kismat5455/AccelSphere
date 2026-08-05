import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { z } from 'zod'

config({ path: '.env' })
config({ path: '.env.local', override: true })

const env = z
  .object({
    VITE_SUPABASE_URL: z.string().url(),
    SUPABASE_SECRET_KEY: z.string().min(1),
  })
  .parse(process.env)

const supabase = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const bucketId = 'learning-sources'
const { data: buckets, error: listError } = await supabase.storage.listBuckets()
if (listError) throw listError

if (buckets.some((bucket) => bucket.id === bucketId)) {
  console.log(`Supabase Storage bucket "${bucketId}" already exists.`)
  process.exit(0)
}

const { error: createError } = await supabase.storage.createBucket(bucketId, {
  public: false,
  fileSizeLimit: 6 * 1024 * 1024,
  allowedMimeTypes: ['application/pdf'],
})
if (createError) throw createError

console.log(`Created private Supabase Storage bucket "${bucketId}".`)
