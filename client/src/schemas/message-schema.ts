import { z } from 'zod'
export const messageSchema = z.object({
  content: z.string().trim().min(1, 'Enter a message.').max(2_000),
})
export type MessageInput = z.infer<typeof messageSchema>
