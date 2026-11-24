import { z } from 'zod'

const clientEnvSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default('http://localhost:4000/api'),
})

const parsedClientEnv = clientEnvSchema.safeParse(import.meta.env)

if (!parsedClientEnv.success) {
  const details = parsedClientEnv.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ')

  throw new Error(`Invalid frontend environment variables: ${details}`)
}

export const clientEnv = parsedClientEnv.data
