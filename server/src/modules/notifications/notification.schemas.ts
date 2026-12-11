import { z } from 'zod'

export const internalApplicationRouteSchema = z
  .string()
  .min(1)
  .max(500)
  .refine(
    (value) => {
      if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return false
      if ([...value].some((character) => { const code = character.charCodeAt(0); return code <= 31 || code === 127 })) return false
      try {
        return new URL(value, 'https://mamacare.local').origin === 'https://mamacare.local'
      } catch {
        return false
      }
    },
    'Notification link must be an internal application route.',
  )

export const createNotificationSchema = z.object({
  userId: z.string().min(1).max(255),
  type: z.enum([
    'BOOKING_REQUESTED',
    'BOOKING_ACCEPTED',
    'BOOKING_DECLINED',
    'BOOKING_CANCELLED',
    'BOOKING_STARTED',
    'BOOKING_COMPLETED',
    'NEW_MESSAGE',
    'REVIEW_RECEIVED',
    'INCIDENT_SUBMITTED',
    'DISPUTE_UPDATED',
    'SYSTEM',
  ]),
  title: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(2_000),
  link: internalApplicationRouteSchema.optional(),
}).strict()

export const notificationListSchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  unreadOnly: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
}).strict()

export type NotificationListInput = z.infer<typeof notificationListSchema>
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>
