import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { incidentEmergencyNotice } from './incident.safety.js'
import {
  createIncidentSchema,
  incidentListSchema,
  incidentResponseSchema,
} from './incident.schemas.js'
import {
  addIncidentResponse,
  createBookingIncident,
  getMyIncident,
  listMyIncidents,
} from './incident.service.js'

function userId(request: Request): string {
  if (!request.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  return request.auth.userId
}

function authRole(request: Request) {
  if (!request.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  return request.auth.role
}

function parameter(request: Request, name: string, code: string): string {
  const value = request.params[name]
  if (typeof value !== 'string' || !value) throw new AppError(`${name} is required.`, 400, code)
  return value
}

export async function create(request: Request, response: Response): Promise<void> {
  response.status(201).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await createBookingIncident(
      parameter(request, 'bookingId', 'INVALID_BOOKING_ID'),
      userId(request),
      authRole(request),
      createIncidentSchema.parse(request.body),
    ),
  })
}

export async function listMine(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    ...await listMyIncidents(
      userId(request),
      incidentListSchema.parse(request.query),
    ),
  })
}

export async function detail(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await getMyIncident(
      parameter(request, 'incidentId', 'INVALID_INCIDENT_ID'),
      userId(request),
    ),
  })
}

export async function respond(request: Request, response: Response): Promise<void> {
  response.status(201).json({
    emergencyNotice: incidentEmergencyNotice,
    response: await addIncidentResponse(
      parameter(request, 'incidentId', 'INVALID_INCIDENT_ID'),
      userId(request),
      incidentResponseSchema.parse(request.body),
    ),
  })
}
