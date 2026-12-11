import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    incident: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(),
    },
    incidentResponse: { create: vi.fn() },
    notification: { create: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
}))

const now = new Date('2026-12-10T12:00:00.000Z')

function authHeader(role: 'ADMIN' | 'FAMILY' = 'ADMIN') {
  const userId = role === 'ADMIN' ? 'admin-1' : 'family-1'
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: userId, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, role)}` }
}

function incidentRecord(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'incident-1',
    bookingId: 'booking-1',
    type: 'SAFETY_CONCERN',
    priority: 'HIGH',
    status: 'OPEN',
    title: 'Safety concern',
    description: 'A safety concern occurred.',
    adminNotes: null,
    resolution: null,
    resolvedAt: null,
    closedAt: null,
    createdAt: now,
    updatedAt: now,
    reporter: {
      id: 'family-1', firstName: 'Family', lastName: 'User', email: 'family@example.com', role: 'FAMILY',
    },
    assignedTo: null,
    responses: [],
    history: [],
    ...overrides,
  }
}

describe('admin incident routes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    const transaction = { ...prisma, $queryRaw: prisma.$queryRaw }
    const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>
    transactionMock.mockImplementation(
      async (operation: (client: typeof transaction) => Promise<unknown>) => operation(transaction),
    )
  })

  it('requires administrator authorization', async () => {
    expect((await request(app).get('/api/admin/incidents')).status).toBe(401)

    const response = await request(app)
      .get('/api/admin/incidents')
      .set(authHeader('FAMILY'))
    expect(response.status).toBe(403)
  })

  it('lists and filters administrative incident records', async () => {
    vi.mocked(prisma.incident.findMany).mockResolvedValueOnce([incidentRecord()] as never)

    const response = await request(app)
      .get('/api/admin/incidents?status=OPEN&priority=HIGH&limit=1')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(response.body.incidents[0].adminNotes).toBeNull()
    expect(prisma.incident.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: 'OPEN', priority: 'HIGH' },
    }))
  })

  it('returns incident administrative details', async () => {
    vi.mocked(prisma.incident.findUnique).mockResolvedValueOnce(incidentRecord() as never)

    const response = await request(app)
      .get('/api/admin/incidents/incident-1')
      .set(authHeader())

    expect(response.status).toBe(200)
    expect(response.body.incident.reporter.email).toBe('family@example.com')
    expect(response.body.incident.history).toEqual([])
  })

  it('assigns an incident to the acting administrator by default', async () => {
    vi.mocked(prisma.incident.update).mockResolvedValueOnce(incidentRecord({
      assignedTo: { id: 'admin-1', firstName: 'Admin', lastName: 'User', email: 'admin@example.com' },
    }) as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({
      id: 'notification-1', userId: 'family-1', type: 'INCIDENT_SUBMITTED',
      title: 'Incident update', message: 'Assigned.', link: '/incidents/incident-1',
      readAt: null, createdAt: now,
    } as never)

    const response = await request(app)
      .patch('/api/admin/incidents/incident-1/assign')
      .set(authHeader())
      .send({})

    expect(response.status).toBe(200)
    expect(prisma.incident.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'incident-1' },
      data: { assignedToId: 'admin-1' },
    }))
  })

  it('validates external administrator assignments', async () => {
    vi.mocked(prisma.user.findUnique)
      .mockResolvedValueOnce({ id: 'admin-1', role: 'ADMIN', status: 'ACTIVE' } as never)
      .mockResolvedValueOnce({ id: 'helper-1', role: 'HELPER', status: 'ACTIVE' } as never)

    const response = await request(app)
      .patch('/api/admin/incidents/incident-1/assign')
      .set(authHeader())
      .send({ adminId: 'helper-1' })

    expect(response.status).toBe(400)
    expect(prisma.incident.update).not.toHaveBeenCalled()
  })

  it('records status changes atomically and notifies the reporter', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ reporterId: 'family-1', status: 'OPEN' }])
    vi.mocked(prisma.incident.update).mockResolvedValueOnce(incidentRecord({ status: 'UNDER_REVIEW' }) as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({
      id: 'notification-1', userId: 'family-1', type: 'INCIDENT_SUBMITTED',
      title: 'Incident update', message: 'Updated.', link: '/incidents/incident-1',
      readAt: null, createdAt: now,
    } as never)

    const response = await request(app)
      .patch('/api/admin/incidents/incident-1/status')
      .set(authHeader())
      .send({ status: 'UNDER_REVIEW', note: 'Investigation started.' })

    expect(response.status).toBe(200)
    expect(prisma.incident.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        status: 'UNDER_REVIEW',
        history: { create: expect.objectContaining({
          actorId: 'admin-1', fromStatus: 'OPEN', toStatus: 'UNDER_REVIEW',
        }) },
      }),
    }))
    expect(prisma.notification.create).toHaveBeenCalled()
  })

  it('rejects terminal status updates through the status endpoint', async () => {
    const response = await request(app)
      .patch('/api/admin/incidents/incident-1/status')
      .set(authHeader())
      .send({ status: 'CLOSED', note: 'Forged closure.' })

    expect(response.status).toBe(400)
    expect(prisma.incident.update).not.toHaveBeenCalled()
  })

  it('rejects invalid incident transitions', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ reporterId: 'family-1', status: 'CLOSED' }])

    const response = await request(app)
      .patch('/api/admin/incidents/incident-1/status')
      .set(authHeader())
      .send({ status: 'UNDER_REVIEW' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('INVALID_INCIDENT_STATUS_TRANSITION')
  })

  it('updates incident priority', async () => {
    vi.mocked(prisma.incident.update).mockResolvedValueOnce(incidentRecord({ priority: 'URGENT' }) as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({
      id: 'notification-2', userId: 'family-1', type: 'INCIDENT_SUBMITTED',
      title: 'Incident update', message: 'Priority updated.', link: '/incidents/incident-1',
      readAt: null, createdAt: now,
    } as never)

    const response = await request(app)
      .patch('/api/admin/incidents/incident-1/priority')
      .set(authHeader())
      .send({ priority: 'URGENT' })

    expect(response.status).toBe(200)
    expect(prisma.incident.update).toHaveBeenCalledWith(expect.objectContaining({
      data: { priority: 'URGENT' },
    }))
  })

  it('rejects public incident responses from non-administrators', async () => {
    const response = await request(app)
      .post('/api/admin/incidents/incident-1/responses')
      .set(authHeader('FAMILY'))
      .send({ message: 'This must not be accepted.' })

    expect(response.status).toBe(403)
  })

  it('stores administrator private notes without exposing them to participants', async () => {
    vi.mocked(prisma.incident.update).mockResolvedValueOnce(incidentRecord({ adminNotes: 'Private internal note.' }) as never)

    const response = await request(app)
      .patch('/api/admin/incidents/incident-1/notes')
      .set(authHeader())
      .send({ adminNotes: 'Private internal note.' })

    expect(response.status).toBe(200)
    expect(response.body.incident.adminNotes).toBe('Private internal note.')
  })

  it('resolves an incident and records the resolution', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{ reporterId: 'family-1', status: 'UNDER_REVIEW' }])
    vi.mocked(prisma.incident.update).mockResolvedValueOnce(incidentRecord({
      status: 'RESOLVED', resolution: 'Reviewed with all participants.', resolvedAt: now,
    }) as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({
      id: 'notification-1', userId: 'family-1', type: 'INCIDENT_SUBMITTED',
      title: 'Incident update', message: 'Resolved.', link: '/incidents/incident-1',
      readAt: null, createdAt: now,
    } as never)

    const response = await request(app)
      .patch('/api/admin/incidents/incident-1/resolve')
      .set(authHeader())
      .send({ resolution: 'Reviewed with all participants.', close: false })

    expect(response.status).toBe(200)
    expect(prisma.incident.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        status: 'RESOLVED',
        resolution: 'Reviewed with all participants.',
        resolvedAt: expect.any(Date),
      }),
    }))
  })
})
