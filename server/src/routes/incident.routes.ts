import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { detail, listMine, respond } from '../modules/incidents/incident.controller.js'
import { incidentMutationLimiter } from '../modules/incidents/incident.rate-limit.js'

export const incidentRouter = Router()

incidentRouter.use(authenticate)
incidentRouter.get('/me', listMine)
incidentRouter.get('/:incidentId', detail)
incidentRouter.post('/:incidentId/responses', respond, incidentMutationLimiter)
