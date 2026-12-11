import type { IncidentPriority, IncidentStatus, IncidentType, Prisma, UserRole } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import { createNotification } from '../notifications/notification.service.js'
import type { CreateIncidentInput, IncidentListInput, IncidentResponseInput } from './incident.schemas.js'
import type { IncidentPage, PublicIncident, PublicIncidentResponse } from './incident.types.js'

const incidentSelect = {
  id: true,
  bookingId: true,
  type: true,
  priority: true,
  status: true,
  title: true,
  description: true,
  resolution: true,
  resolvedAt: true,
  closedAt: true,
  createdAt: true,
  updatedAt: true,
  attachments: false,
  responses: {
    select: { id: true, message: true, createdAt: true },
    orderBy: { createdAt: 'asc' as const },
  },
} satisfies Prisma.IncidentSelect

type DatabaseIncident = Prisma.IncidentGetPayload<{ select: typeof incidentSelect }>

function serializeIncident(incident: DatabaseIncident): PublicIncident {
  return {
    ...incident,
    responses: incident.responses.map(serializeResponse),
  }
}

function serializeResponse(response: {
  id: string
  message: string
  createdAt: Date
}): PublicIncidentResponse {
  return { ...response }
}

export async function createBookingIncident(
  bookingId: string,
  reporterId: string,
  reporterRole: UserRole,
  input: CreateIncidentInput,
): Promise<PublicIncident> {
  return prisma.$transaction(async (transaction) => {
    const booking = await transaction.booking.findUnique({
      where: { id: bookingId },
      select: { familyId: true, helperId: true },
    })
    if (
      !booking ||
      (reporterRole !== 'ADMIN' && booking.familyId !== reporterId && booking.helperId !== reporterId)
    ) {
      throw new AppError('Booking not found.', 404, 'BOOKING_NOT_FOUND')
    }

    const incident = await transaction.incident.create({
      data: {
        bookingId,
        reporterId,
        type: input.type,
        priority: 'MEDIUM',
        title: input.title,
        description: input.description,
        history: {
          create: {
            actorId: reporterId,
            toStatus: 'OPEN',
            note: 'Incident submitted.',
          },
        },
      },
      select: incidentSelect,
    })

    await createNotification(
      {
        userId: reporterId,
        type: 'INCIDENT_SUBMITTED',
        title: 'Incident submitted',
        message: 'Your incident report was submitted for review.',
        link: `/incidents/${incident.id}`,
      },
      transaction,
    )

    return serializeIncident(incident)
  })
}

export async function listMyIncidents(
  reporterId: string,
  input: IncidentListInput,
): Promise<IncidentPage> {
  if (input.cursor) {
    const cursor = await prisma.incident.findFirst({
      where: { id: input.cursor, reporterId },
      select: { id: true },
    })
    if (!cursor) throw new AppError('Incident cursor is invalid.', 400, 'INVALID_INCIDENT_CURSOR')
  }

  const records = await prisma.incident.findMany({
    where: { reporterId },
    select: incidentSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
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

export async function getMyIncident(incidentId: string, userId: string): Promise<PublicIncident> {
  const incident = await prisma.incident.findFirst({
    where: { id: incidentId, reporterId: userId },
    select: incidentSelect,
  })
  if (!incident) throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND')
  return serializeIncident(incident)
}

export async function addIncidentResponse(
  incidentId: string,
  userId: string,
  input: IncidentResponseInput,
): Promise<PublicIncidentResponse> {
  return prisma.$transaction(async (transaction) => {
    const [incident] = await transaction.$queryRaw<
      Array<{ reporterId: string; status: IncidentStatus; type: IncidentType; priority: IncidentPriority }>
    >`
      SELECT "reporterId", "status", "type", "priority"
      FROM "Incident"
      WHERE "id" = ${incidentId} AND "reporterId" = ${userId}
      FOR UPDATE
    `
    if (!incident) throw new AppError('Incident not found.', 404, 'INCIDENT_NOT_FOUND')
    if (incident.status === 'RESOLVED' || incident.status === 'CLOSED') {
      throw new AppError('This incident cannot receive further responses.', 409, 'INCIDENT_CLOSED')
    }

    const response = await transaction.incidentResponse.create({
      data: { incidentId, authorId: userId, message: input.message },
      select: { id: true, message: true, createdAt: true },
    })
    return serializeResponse(response)
  })
}
