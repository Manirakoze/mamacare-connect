import { env } from '../../lib/env.js'

export const reviewPolicy = {
  submissionPeriodDays: env.REVIEW_SUBMISSION_PERIOD_DAYS,
  editWindowMinutes: env.REVIEW_EDIT_WINDOW_MINUTES,
} as const
