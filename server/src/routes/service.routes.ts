import { Router } from 'express'
import { listServices } from '../modules/services/service.controller.js'

export const serviceRouter = Router()

serviceRouter.get('/', listServices)
