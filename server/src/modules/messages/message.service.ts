import type { Message, Prisma } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { env } from '../../lib/env.js'
import { prisma } from '../../lib/prisma.js'
import type { CreateMessageInput, MessageListQuery } from './message.schemas.js'
import type { MessagePage, SerializedMessage } from './message.types.js'
import { createNotification } from '../notifications/notification.service.js'

const messageSelect = {
  id: true,
  bookingId: true,
  senderId: true,
  receiverId: true,
  content: true,
  readAt: true,
  editedAt: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.MessageSelect

type MessageRecord = Pick<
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

const DELETED_MESSAGE_PLACEHOLDER = '[Message deleted]'

function serializeMessage(message: MessageRecord): SerializedMessage {
  return {
    ...message,
    content: message.deletedAt ? DELETED_MESSAGE_PLACEHOLDER : message.content,
  }
}

async function requireBookingParticipant(
  bookingId: string,
  userId: string,
  client: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const booking = await client.booking.findUnique({
    where: { id: bookingId },
    select: { familyId: true, helperId: true },
  })

  if (!booking || (booking.familyId !== userId && booking.helperId !== userId)) {
    throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
  }

  return booking
}

export async function listBookingMessages(
  bookingId: string,
  userId: string,
  query: MessageListQuery,
): Promise<MessagePage> {
  await requireBookingParticipant(bookingId, userId)
  if (query.cursor) {
    const cursor = await prisma.message.findFirst({
      where: { id: query.cursor, bookingId },
      select: { id: true },
    })
    if (!cursor) throw new AppError('Message cursor is invalid.', 400, 'INVALID_MESSAGE_CURSOR')
  }
  const records = await prisma.message.findMany({
    where: { bookingId },
    select: messageSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    ...(query.cursor ? { cursor: { id: query.cursor }, skip: 1 } : {}),
    take: query.limit + 1,
  })
  const hasMore = records.length > query.limit
  const page = hasMore ? records.slice(0, query.limit) : records

  return {
    messages: page.map(serializeMessage),
    nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
  }
}

export async function createBookingMessage(
  bookingId: string,
  senderId: string,
  input: CreateMessageInput,
) {
  return prisma.$transaction(async (transaction) => {
    const booking = await requireBookingParticipant(bookingId, senderId, transaction)
    const receiverId = booking.familyId === senderId ? booking.helperId : booking.familyId
    const message = await transaction.message.create({
      data: { bookingId, senderId, receiverId, content: input.content },
      select: messageSelect,
    })

    await createNotification(
      {
        userId: receiverId,
        type: 'NEW_MESSAGE',
        title: 'New booking message',
        message: 'You have a new message about your booking.',
        link: `/bookings/${bookingId}/messages`,
      },
      transaction,
    )

    return serializeMessage(message)
  })
}

async function requireOwnedMessage(
  messageId: string,
  userId: string,
  ownership: 'sender' | 'receiver',
  client: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const message = await client.message.findUnique({ where: { id: messageId }, select: messageSelect })
  const ownerId = ownership === 'sender' ? message?.senderId : message?.receiverId

  if (!message || ownerId !== userId) {
    throw new AppError('Message not found.', 404, 'MESSAGE_NOT_FOUND')
  }
  if (message.deletedAt) {
    throw new AppError('Message is deleted.', 409, 'MESSAGE_DELETED')
  }

  return message
}

export async function markMessageRead(messageId: string, userId: string) {
  return prisma.$transaction(async (transaction) => {
    const message = await requireOwnedMessage(messageId, userId, 'receiver', transaction)
    if (message.readAt) return serializeMessage(message)

    const updated = await transaction.message.update({
      where: { id: messageId },
      data: { readAt: new Date() },
      select: messageSelect,
    })
    return serializeMessage(updated)
  })
}

function requireMutationWindow(message: MessageRecord): void {
  const deadline = message.createdAt.getTime() + env.MESSAGE_EDIT_WINDOW_MINUTES * 60_000
  if (Date.now() > deadline) {
    throw new AppError(
      'The message can no longer be changed.',
      409,
      'MESSAGE_MUTATION_WINDOW_EXPIRED',
    )
  }
}

export async function editMessage(messageId: string, userId: string, input: CreateMessageInput) {
  return prisma.$transaction(async (transaction) => {
    const message = await requireOwnedMessage(messageId, userId, 'sender', transaction)
    requireMutationWindow(message)
    const updated = await transaction.message.update({
      where: { id: messageId },
      data: { content: input.content, editedAt: new Date() },
      select: messageSelect,
    })
    return serializeMessage(updated)
  })
}

export async function deleteMessage(messageId: string, userId: string) {
  return prisma.$transaction(async (transaction) => {
    const message = await requireOwnedMessage(messageId, userId, 'sender', transaction)
    requireMutationWindow(message)
    const deleted = await transaction.message.update({
      where: { id: messageId },
      data: { deletedAt: new Date() },
      select: messageSelect,
    })
    return serializeMessage(deleted)
  })
}
