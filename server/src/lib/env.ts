import { config } from 'dotenv'
import { z } from 'zod'

config()

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .refine((value) => value.startsWith('postgresql://') || value.startsWith('postgres://'), {
      message: 'DATABASE_URL must start with postgresql:// or postgres://',
    }),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters long'),
  JWT_ACCESS_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, 'JWT_ACCESS_EXPIRES_IN must use a duration such as 15m or 1h')
    .default('15m'),
  AUTH_COOKIE_NAME: z
    .string()
    .regex(/^[A-Za-z0-9_.-]+$/, 'AUTH_COOKIE_NAME contains invalid characters')
    .default('mamacare_access_token'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().max(90).default(7),
  CLIENT_URL: z.string().url('CLIENT_URL must be a valid URL'),
  HELPER_HOURLY_RATE_MAX: z.coerce.number().positive().max(10000).default(1000),
  BOOKING_MINIMUM_NOTICE_HOURS: z.coerce.number().int().positive().max(168).default(4),
  BOOKING_MIN_DURATION_MINUTES: z.coerce.number().int().positive().max(720).default(120),
  BOOKING_MAX_DURATION_MINUTES: z.coerce.number().int().positive().max(720).default(720),
  BOOKING_MAX_ADVANCE_DAYS: z.coerce.number().int().positive().max(365).default(90),
  BOOKING_PLATFORM_FEE_RATE: z.coerce.number().min(0).max(1).default(0.1),
  BOOKING_TIME_ZONE: z.string().refine((value) => {
    try { new Intl.DateTimeFormat('en-CA', { timeZone: value }).format(); return true }
    catch { return false }
  }, 'BOOKING_TIME_ZONE must be a valid IANA time zone').default('America/Edmonton'),
  MESSAGE_SUBMISSION_LIMIT: z.coerce.number().int().positive().max(1000).default(30),
  MESSAGE_SUBMISSION_WINDOW_MS: z.coerce.number().int().positive().max(3_600_000).default(60_000),
  MESSAGE_EDIT_WINDOW_MINUTES: z.coerce.number().int().positive().max(10_080).default(15),
  REVIEW_SUBMISSION_LIMIT: z.coerce.number().int().positive().max(1000).default(10),
  REVIEW_SUBMISSION_WINDOW_MS: z.coerce.number().int().positive().max(3_600_000).default(120_000),
  REVIEW_SUBMISSION_PERIOD_DAYS: z.coerce.number().int().positive().max(365).default(30),
  REVIEW_EDIT_WINDOW_MINUTES: z.coerce.number().int().positive().max(10_080).default(30),
  INCIDENT_SUBMISSION_LIMIT: z.coerce.number().int().positive().max(1000).default(10),
  INCIDENT_SUBMISSION_WINDOW_MS: z.coerce.number().int().positive().max(3_600_000).default(120_000),
  DISPUTE_SUBMISSION_PERIOD_DAYS: z.coerce.number().int().positive().max(365).default(30),
  DISPUTE_SUBMISSION_LIMIT: z.coerce.number().int().positive().max(1000).default(10),
  DISPUTE_SUBMISSION_WINDOW_MS: z.coerce.number().int().positive().max(3_600_000).default(120_000),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ')

  throw new Error(`Invalid server environment variables: ${details}`)
}

export const env = parsed.data
