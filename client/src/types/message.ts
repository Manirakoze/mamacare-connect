export type Message = {
  id: string
  bookingId: string
  senderId: string
  receiverId: string
  content: string
  readAt: string | null
  editedAt: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export type MessagePage = {
  messages: Message[]
  nextCursor: string | null
}
