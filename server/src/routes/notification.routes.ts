import { Router } from 'express'
import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { authenticate } from '../middleware/authenticate.js'
import {
  list,
  markAllRead,
  markRead,
  remove,
  unreadCount,
} from '../modules/notifications/notification.controller.js'

export const notificationRouter = Router()

const notificationMutationLimiter = rateLimit({
  windowMs: 60_000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (request) =>
    request.auth?.userId ?? (request.ip ? ipKeyGenerator(request.ip) : 'anonymous'),
})

notificationRouter.use(authenticate)
notificationRouter.get('/', list)
notificationRouter.get('/unread-count', unreadCount)
notificationRouter.patch('/read-all', notificationMutationLimiter, markAllRead)
notificationRouter.patch('/:notificationId/read', notificationMutationLimiter, markRead)
notificationRouter.delete('/:notificationId', notificationMutationLimiter, remove)
