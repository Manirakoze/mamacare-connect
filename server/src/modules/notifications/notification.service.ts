import type { Prisma } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import type { NotificationListInput } from './notification.schemas.js'
import { createNotificationSchema } from './notification.schemas.js'
import type { CreateNotificationInput, NotificationPage, PublicNotification } from './notification.types.js'

const notificationSelect = {
  id: true,
  userId: true,
  type: true,
  title: true,
  message: true,
  link: true,
  readAt: true,
  createdAt: true,
} satisfies Prisma.NotificationSelect

export async function createNotification(
  input: CreateNotificationInput,
  client: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<PublicNotification> {
  const data = createNotificationSchema.parse(input)
  const notification = await client.notification.create({
    data: {
      userId: data.userId,
      type: data.type,
      title: data.title,
      message: data.message,
      ...(data.link ? { link: data.link } : {}),
    },
    select: notificationSelect,
  })
  return serializeNotification(notification)
}

function serializeNotification(notification: Prisma.NotificationGetPayload<{
  select: typeof notificationSelect
}>): PublicNotification {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    message: notification.message,
    link: notification.link,
    readAt: notification.readAt,
    createdAt: notification.createdAt,
  }
}

export async function listNotifications(
  userId: string,
  input: NotificationListInput,
): Promise<NotificationPage> {
  if (input.cursor) {
    const cursor = await prisma.notification.findFirst({
      where: { id: input.cursor, userId, deletedAt: null },
      select: { id: true },
    })
    if (!cursor) throw new AppError('Notification cursor is invalid.', 400, 'INVALID_NOTIFICATION_CURSOR')
  }
  const records = await prisma.notification.findMany({
    where: {
      userId,
      deletedAt: null,
      ...(input.unreadOnly ? { readAt: null } : {}),
    },
    select: notificationSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    take: input.limit + 1,
  })
  const hasMore = records.length > input.limit
  const page = hasMore ? records.slice(0, input.limit) : records

  return {
    notifications: page.map(serializeNotification),
    nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
  }
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null, deletedAt: null } })
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
): Promise<PublicNotification> {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId, deletedAt: null },
    select: notificationSelect,
  })
  if (!notification) {
    throw new AppError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND')
  }
  if (notification.readAt) return serializeNotification(notification)

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
    select: notificationSelect,
  })
  return serializeNotification(updated)
}

export async function markAllNotificationsRead(userId: string): Promise<number> {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null, deletedAt: null },
    data: { readAt: new Date() },
  })
  return result.count
}

export async function deleteNotification(notificationId: string, userId: string): Promise<void> {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId, deletedAt: null },
    select: { id: true },
  })
  if (!notification) {
    throw new AppError('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND')
  }

  await prisma.notification.update({
    where: { id: notificationId },
    data: { deletedAt: new Date() },
  })
}
