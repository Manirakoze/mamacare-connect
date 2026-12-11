import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { incidentEmergencyNotice } from './incident.safety.js'
import {
  adminIncidentListSchema,
  adminIncidentNoteSchema,
  adminIncidentResponseSchema,
  assignIncidentSchema,
  incidentPrioritySchema,
  incidentStatusSchema,
  resolveIncidentSchema,
} from './incident.admin.schemas.js'
import {
  assignIncident,
  addAdminIncidentResponse,
  getAdminIncident,
  listAdminIncidents,
  resolveIncident,
  updateIncidentPriority,
  updateIncidentStatus,
  updateAdminIncidentNotes,
} from './incident.admin.service.js'

function adminId(request: Request): string {
  if (!request.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  return request.auth.userId
}

function incidentId(request: Request): string {
  const value = request.params.incidentId
  if (typeof value !== 'string' || !value) {
    throw new AppError('incidentId is required.', 400, 'INVALID_INCIDENT_ID')
  }
  return value
}

export async function list(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    ...await listAdminIncidents(adminIncidentListSchema.parse(request.query)),
  })
}

export async function detail(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await getAdminIncident(incidentId(request)),
  })
}

export async function assign(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await assignIncident(
      incidentId(request),
      adminId(request),
      assignIncidentSchema.parse(request.body),
    ),
  })
}

export async function status(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await updateIncidentStatus(
      incidentId(request),
      adminId(request),
      incidentStatusSchema.parse(request.body),
    ),
  })
}

export async function priority(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await updateIncidentPriority(
      incidentId(request),
      adminId(request),
      incidentPrioritySchema.parse(request.body),
    ),
  })
}

export async function resolve(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await resolveIncident(
      incidentId(request),
      adminId(request),
      resolveIncidentSchema.parse(request.body),
    ),
  })
}

export async function respond(request: Request, response: Response): Promise<void> {
  response.status(201).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await addAdminIncidentResponse(
      incidentId(request),
      adminId(request),
      adminIncidentResponseSchema.parse(request.body),
    ),
  })
}

export async function notes(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    emergencyNotice: incidentEmergencyNotice,
    incident: await updateAdminIncidentNotes(
      incidentId(request),
      adminId(request),
      adminIncidentNoteSchema.parse(request.body),
    ),
  })
}
