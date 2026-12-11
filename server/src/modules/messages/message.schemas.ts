import { z } from 'zod'

export const createMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty.')
    .max(2000, 'Message cannot exceed 2,000 characters.'),
}).strict()

export const messageListQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
}).strict()

export type CreateMessageInput = z.infer<typeof createMessageSchema>
export type MessageListQuery = z.infer<typeof messageListQuerySchema>
