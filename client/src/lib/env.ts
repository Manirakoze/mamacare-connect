import { z } from 'zod'

const clientEnvSchema = z.object({
  VITE_API_URL: z.string().url().default('http://localhost:5000/api'),
  VITE_NOTIFICATION_POLL_MS: z.coerce.number().int().min(15_000).max(300_000).default(30_000),
})

const parsedClientEnv = clientEnvSchema.safeParse(import.meta.env)

if (!parsedClientEnv.success) {
  const details = parsedClientEnv.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ')

  throw new Error(`Invalid frontend environment variables: ${details}`)
}

export const clientEnv = parsedClientEnv.data
