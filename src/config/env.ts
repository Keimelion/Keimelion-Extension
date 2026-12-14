import { z } from 'zod'

const envSchema = z.object({
  WXT_API_URL: z.url(),
})

export const env = envSchema.parse(import.meta.env)
