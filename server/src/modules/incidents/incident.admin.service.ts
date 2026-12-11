import type { IncidentStatus, Prisma } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import { createNotification } from '../notifications/notification.service.js'
import { canTransitionIncident } from './incident.transitions.js'
import type {
  AdminIncidentListInput,
  AdminIncidentNoteInput,
  AdminIncidentResponseInput,
  AssignIncidentInput,
  IncidentPriorityInput,
  IncidentStatusInput,
  ResolveIncidentInput,
} from './incident.admin.schemas.js'
import type { AdminIncident, AdminIncidentPage } from './incident.admin.types.js'

const adminIncidentSelect = {
  id: true,
  bookingId: true,
  type: true,
  priority: true,
  status: true,
  title: true,
  description: true,
  adminNotes: true,
  resolution: true,
  resolvedAt: true,
  closedAt: true,
  createdAt: true,
  updatedAt: true,
  attachments: false,
  reporter: { select: { id: true, firstName: true, lastName: true, email: true, role: true } },
  assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
  responses: {
    select: { id: true, message: true, createdAt: true },
    orderBy: { createdAt: 'asc' as const },
  },
  history: {
    select: {
      id: true,
      actorId: true,
      fromStatus: true,
      toStatus: true,
      note: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' as const },
  },
} satisfies Prisma.IncidentSelect

type DatabaseAdminIncident = Prisma.IncidentGetPayload<{ select: typeof adminIncidentSelect }>
type IncidentLock = { reporterId: string; status: IncidentStatus }

function serializeIncident(incident: DatabaseAdminIncident): AdminIncident {
  return { ...incident }
}

export async function listAdminIncidents(
  input: AdminIncidentListInput,
): Promise<AdminIncidentPage> {
  const where: Prisma.IncidentWhereInput = {
    ...(input.status ? { status: input.status } : {}),
    ...(input.priority ? { priority: input.priority } : {}),
    ...(input.type ? { type: input.type } : {}),
    ...(input.from || input.to ? { createdAt: { ...(input.from ? { gte: input.from } : {}), ...(input.to ? { lte: input.to } : {}) } } : {}),
    ...(input.assignedToId ? { assignedToId: input.assignedToId } : {}),
  }
  if (input.cursor) {
    const cursor = await prisma.incident.findFirst({
      where: { id: input.cursor, ...where },
      select: { id: true },
    })
    if (!cursor) throw new AppError('Incident cursor is invalid.', 400, 'INVALID_INCIDENT_CURSOR')
  }

  const records = await prisma.incident.findMany({
    where,
    select: adminIncidentSelect,
    orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
    ...(input.cursor ? { cursor: { id: input.cursor }, skip: 1 } : {}),
    take: input.limit + 1,
  })
  const hasMore = records.length > input.limit
  const page = hasMore ? records.slice(0, input.limit) : records

  return {
    incidents: page.map(serializeIncident),
    nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
  }
}

export async function getAdminIncident(incidentId: string): Promise<AdminIncident> {
  const incident = await prisma.incident.findUnique({
    where: { id: incidentId },
    select: adminIncidentSelect,
  })
  if (!incident) throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND')
  return serializeIncident(incident)
}

export async function assignIncident(
  incidentId: string,
  actingAdminId: string,
  input: AssignIncidentInput,
): Promise<AdminIncident> {
  const assignedToId = input.adminId ?? actingAdminId
  return prisma.$transaction(async (transaction) => {
    if (assignedToId !== actingAdminId) {
      const assignee = await transaction.user.findUnique({
        where: { id: assignedToId },
        select: { id: true, role: true, status: true },
      })
      if (!assignee || assignee.role !== 'ADMIN' || assignee.status !== 'ACTIVE') {
        throw new AppError('Administrator assignee not found.', 400, 'INVALID_INCIDENT_ASSIGNEE')
      }
    }

    const incident = await transaction.incident.update({
      where: { id: incidentId },
      data: { assignedToId },
      select: adminIncidentSelect,
    })
    await notifyIncidentChange(
      incident.reporter.id,
      incidentId,
      'An administrator was assigned to review your incident.',
      transaction,
    )
    return serializeIncident(incident)
  })
}

export async function updateIncidentStatus(
  incidentId: string,
  adminId: string,
  input: IncidentStatusInput,
): Promise<AdminIncident> {
  return prisma.$transaction(async (transaction) => {
    const [current] = await transaction.$queryRaw<IncidentLock[]>`
      SELECT "reporterId", "status" FROM "Incident" WHERE "id" = ${incidentId} FOR UPDATE
    `
    if (!current) throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND')
    if (!canTransitionIncident(current.status, input.status)) {
      throw new AppError('Invalid incident status transition.', 409, 'INVALID_INCIDENT_STATUS_TRANSITION')
    }

    const incident = await transaction.incident.update({
      where: { id: incidentId },
      data: {
        status: input.status,
        history: {
          create: {
            actorId: adminId,
            fromStatus: current.status,
            toStatus: input.status,
            ...(input.note ? { note: input.note } : {}),
          },
        },
      },
      select: adminIncidentSelect,
    })
    await notifyIncidentUpdate(current.reporterId, incidentId, input.status, transaction)
    return serializeIncident(incident)
  })
}

export async function updateIncidentPriority(
  incidentId: string,
  _adminId: string,
  input: IncidentPriorityInput,
): Promise<AdminIncident> {
  return prisma.$transaction(async (transaction) => {
    const incident = await transaction.incident.update({
      where: { id: incidentId },
      data: { priority: input.priority },
      select: adminIncidentSelect,
    })
    await notifyIncidentChange(
      incident.reporter.id,
      incidentId,
      `Your incident priority changed to ${input.priority.toLowerCase()}.`,
      transaction,
    )
    return serializeIncident(incident)
  })
}

export async function resolveIncident(
  incidentId: string,
  adminId: string,
  input: ResolveIncidentInput,
): Promise<AdminIncident> {
  return prisma.$transaction(async (transaction) => {
    const [current] = await transaction.$queryRaw<IncidentLock[]>`
      SELECT "reporterId", "status" FROM "Incident" WHERE "id" = ${incidentId} FOR UPDATE
    `
    if (!current) throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND')
    if (current.status === 'CLOSED') throw new AppError('Incident is already closed.', 409, 'INCIDENT_CLOSED')
    const status = input.close ? 'CLOSED' : 'RESOLVED'
    if (!canTransitionIncident(current.status, status)) {
      throw new AppError('Invalid incident status transition.', 409, 'INVALID_INCIDENT_STATUS_TRANSITION')
    }

    const incident = await transaction.incident.update({
      where: { id: incidentId },
      data: {
        resolution: input.resolution,
        status,
        resolvedAt: new Date(),
        ...(input.close ? { closedAt: new Date() } : {}),
        history: {
          create: {
            actorId: adminId,
            fromStatus: current.status,
            toStatus: status,
            note: input.resolution,
          },
        },
      },
      select: adminIncidentSelect,
    })
    await notifyIncidentUpdate(current.reporterId, incidentId, status, transaction)
    return serializeIncident(incident)
  })
}

export async function addAdminIncidentResponse(
  incidentId: string,
  adminId: string,
  input: AdminIncidentResponseInput,
): Promise<AdminIncident> {
  return prisma.$transaction(async (transaction) => {
    const [current] = await transaction.$queryRaw<IncidentLock[]>`
      SELECT "reporterId", "status" FROM "Incident" WHERE "id" = ${incidentId} FOR UPDATE
    `
    if (!current) throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND')
    if (current.status === 'CLOSED') throw new AppError('Incident is closed.', 409, 'INCIDENT_CLOSED')
    await transaction.incidentResponse.create({
      data: { incidentId, authorId: adminId, message: input.message },
    })
    const incident = await transaction.incident.findUniqueOrThrow({
      where: { id: incidentId },
      select: adminIncidentSelect,
    })
    await notifyIncidentChange(
      current.reporterId,
      incidentId,
      'An administrator added a response to your incident report.',
      transaction,
    )
    return serializeIncident(incident)
  })
}

export async function updateAdminIncidentNotes(
  incidentId: string,
  _adminId: string,
  input: AdminIncidentNoteInput,
): Promise<AdminIncident> {
  const incident = await prisma.incident.update({
    where: { id: incidentId },
    data: { adminNotes: input.adminNotes || null },
    select: adminIncidentSelect,
  })
  return serializeIncident(incident)
}

async function notifyIncidentUpdate(
  reporterId: string,
  incidentId: string,
  status: IncidentStatus,
  transaction: Prisma.TransactionClient,
): Promise<void> {
  await notifyIncidentChange(
    reporterId,
    incidentId,
    `Your incident status changed to ${status.toLowerCase().replace('_', ' ')}.`,
    transaction,
  )
}

async function notifyIncidentChange(
  reporterId: string,
  incidentId: string,
  message: string,
  transaction: Prisma.TransactionClient,
): Promise<void> {
  await createNotification(
    {
      userId: reporterId,
      type: 'INCIDENT_SUBMITTED',
      title: 'Incident update',
      message,
      link: `/incidents/${incidentId}`,
    },
    transaction,
  )
}
