import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import { markRead, remove, update } from '../modules/messages/message.controller.js'

export const messageRouter = Router()

messageRouter.use(authenticate)
messageRouter.patch('/:messageId/read', authorize('FAMILY', 'HELPER'), markRead)
messageRouter.patch('/:messageId', authorize('FAMILY', 'HELPER'), update)
messageRouter.delete('/:messageId', authorize('FAMILY', 'HELPER'), remove)
