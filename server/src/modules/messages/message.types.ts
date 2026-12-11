import type { Message } from '@prisma/client'

export type MessageRecord = Pick<
  Message,
  | 'id'
  | 'bookingId'
  | 'senderId'
  | 'receiverId'
  | 'content'
  | 'readAt'
  | 'editedAt'
  | 'deletedAt'
  | 'createdAt'
  | 'updatedAt'
>

export type SerializedMessage = Omit<MessageRecord, 'content'> & {
  content: string
}

export type MessagePage = {
  messages: SerializedMessage[]
  nextCursor: string | null
}
