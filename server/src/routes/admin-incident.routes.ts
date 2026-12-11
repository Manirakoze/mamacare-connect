import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { Router } from 'express'
import { authenticate } from '../middleware/authenticate.js'
import { authorize } from '../middleware/authorize.js'
import {
  assign,
  detail,
  list,
  priority,
  resolve,
  respond,
  notes,
  status,
} from '../modules/incidents/incident.admin.controller.js'

const adminIncidentMutationLimiter = rateLimit({
  windowMs: 60_000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (request) =>
    request.auth?.userId ?? (request.ip ? ipKeyGenerator(request.ip) : 'anonymous'),
})

export const adminIncidentRouter = Router()
adminIncidentRouter.use(authenticate, authorize('ADMIN'))
adminIncidentRouter.get('/', list)
adminIncidentRouter.get('/:incidentId', detail)
adminIncidentRouter.patch('/:incidentId/assign', adminIncidentMutationLimiter, assign)
adminIncidentRouter.patch('/:incidentId/status', adminIncidentMutationLimiter, status)
adminIncidentRouter.patch('/:incidentId/priority', adminIncidentMutationLimiter, priority)
adminIncidentRouter.post('/:incidentId/responses', adminIncidentMutationLimiter, respond)
adminIncidentRouter.patch('/:incidentId/notes', adminIncidentMutationLimiter, notes)
adminIncidentRouter.patch('/:incidentId/resolve', adminIncidentMutationLimiter, resolve)
