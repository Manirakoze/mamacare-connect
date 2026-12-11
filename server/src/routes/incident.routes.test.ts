import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { app } from '../app.js'
import { prisma } from '../lib/prisma.js'
import { createAccessToken } from '../modules/auth/auth.tokens.js'

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    booking: { findUnique: vi.fn() },
    incident: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
    },
    incidentResponse: { create: vi.fn() },
    notification: { create: vi.fn() },
    refreshToken: {},
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  },
}))

const incidentResponseDelegate = (prisma as unknown as {
  incidentResponse: { create: ReturnType<typeof vi.fn> }
}).incidentResponse

const now = new Date('2026-12-10T12:00:00.000Z')

function authHeader(userId: string, role: 'FAMILY' | 'HELPER' | 'ADMIN' = 'FAMILY') {
  vi.mocked(prisma.user.findUnique).mockResolvedValueOnce({ id: userId, role, status: 'ACTIVE' } as never)
  return { Authorization: `Bearer ${createAccessToken(userId, role)}` }
}

function incidentRecord(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'incident-1',
    bookingId: 'booking-1',
    type: 'SAFETY_CONCERN',
    priority: 'MEDIUM',
    status: 'OPEN',
    title: 'Safety concern',
    description: 'A safety concern occurred during the completed service.',
    resolution: null,
    resolvedAt: null,
    closedAt: null,
    createdAt: now,
    updatedAt: now,
    responses: [],
    ...overrides,
  }
}

const incidentBody = {
  type: 'SAFETY_CONCERN',
  title: 'Safety concern',
  description: 'A safety concern occurred during the completed service.',
}

describe('incident routes', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    const transaction = {
      ...prisma,
      $queryRaw: prisma.$queryRaw,
    }
    const transactionMock = prisma.$transaction as unknown as ReturnType<typeof vi.fn>
    transactionMock.mockImplementation(
      async (operation: (client: typeof transaction) => Promise<unknown>) => operation(transaction),
    )
  })

  it('requires a booking participant to create an incident', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({
      familyId: 'family-1', helperId: 'helper-1',
    } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/incidents')
      .set(authHeader('other-user'))
      .send(incidentBody)

    expect(response.status).toBe(404)
    expect(prisma.incident.create).not.toHaveBeenCalled()
  })

  it('creates a participant incident with derived ownership and history', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({
      familyId: 'family-1', helperId: 'helper-1',
    } as never)
    vi.mocked(prisma.incident.create).mockResolvedValueOnce(incidentRecord() as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({
      id: 'notification-1', userId: 'family-1', type: 'INCIDENT_SUBMITTED',
      title: 'Incident submitted', message: 'Your incident report was submitted for review.',
      link: '/incidents/incident-1', readAt: null, createdAt: now,
    } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/incidents')
      .set(authHeader('family-1'))
      .send({ ...incidentBody, reporterId: 'attacker', priority: 'URGENT' })

    expect(response.status).toBe(400)
    expect(prisma.incident.create).not.toHaveBeenCalled()

    const valid = await request(app)
      .post('/api/bookings/booking-1/incidents')
      .set(authHeader('family-1'))
      .send(incidentBody)

    expect(valid.status).toBe(201)
    expect(prisma.incident.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        bookingId: 'booking-1',
        reporterId: 'family-1',
        priority: 'MEDIUM',
        history: { create: expect.objectContaining({ actorId: 'family-1', toStatus: 'OPEN' }) },
      }),
    }))
  })

  it('lists only incidents reported by the authenticated user', async () => {
    vi.mocked(prisma.incident.findMany).mockResolvedValueOnce([incidentRecord()] as never)

    const response = await request(app)
      .get('/api/incidents/me?limit=1')
      .set(authHeader('family-1'))

    expect(response.status).toBe(200)
    expect(prisma.incident.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { reporterId: 'family-1' },
    }))
    expect(response.body.incidents[0].reporterId).toBeUndefined()
    expect(response.body.incidents[0].adminNotes).toBeUndefined()
    expect(response.body.incidents[0].storageKey).toBeUndefined()
    expect(response.body.emergencyNotice).toContain('local emergency services')
  })

  it('protects incident details from other users', async () => {
    vi.mocked(prisma.incident.findFirst).mockResolvedValueOnce(null)

    const response = await request(app)
      .get('/api/incidents/incident-1')
      .set(authHeader('other-user'))

    expect(response.status).toBe(404)
  })

  it('adds an authenticated reporter response to an open incident', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      reporterId: 'family-1', status: 'OPEN', type: 'SAFETY_CONCERN', priority: 'MEDIUM',
    }])
    vi.mocked(incidentResponseDelegate.create).mockResolvedValueOnce({
      id: 'response-1', message: 'Additional information.', createdAt: now,
    } as never)

    const response = await request(app)
      .post('/api/incidents/incident-1/responses')
      .set(authHeader('family-1'))
      .send({ message: ' Additional information. ' })

    expect(response.status).toBe(201)
    expect(incidentResponseDelegate.create).toHaveBeenCalledWith({
      data: {
        incidentId: 'incident-1',
        authorId: 'family-1',
        message: 'Additional information.',
      },
      select: { id: true, message: true, createdAt: true },
    })
  })

  it('rejects responses after an incident is resolved', async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValueOnce([{
      reporterId: 'family-1', status: 'RESOLVED', type: 'SAFETY_CONCERN', priority: 'MEDIUM',
    }])

    const response = await request(app)
      .post('/api/incidents/incident-1/responses')
      .set(authHeader('family-1'))
      .send({ message: 'Additional information.' })

    expect(response.status).toBe(409)
    expect(response.body.error.code).toBe('INCIDENT_CLOSED')
    expect(incidentResponseDelegate.create).not.toHaveBeenCalled()
  })

  it('rejects invalid incident input and blank responses', async () => {
    const incident = await request(app)
      .post('/api/bookings/booking-1/incidents')
      .set(authHeader('family-1'))
      .send({ ...incidentBody, description: 'short' })
    const response = await request(app)
      .post('/api/incidents/incident-1/responses')
      .set(authHeader('family-1'))
      .send({ message: ' ' })

    expect(incident.status).toBe(400)
    expect(response.status).toBe(400)
  })

  it('allows administrators to create booking-linked reports', async () => {
    vi.mocked(prisma.booking.findUnique).mockResolvedValueOnce({
      familyId: 'family-1', helperId: 'helper-1',
    } as never)
    vi.mocked(prisma.incident.create).mockResolvedValueOnce(incidentRecord() as never)
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({
      id: 'notification-1', userId: 'admin-1', type: 'INCIDENT_SUBMITTED',
      title: 'Incident submitted', message: 'Submitted.', link: '/incidents/incident-1',
      readAt: null, createdAt: now,
    } as never)

    const response = await request(app)
      .post('/api/bookings/booking-1/incidents')
      .set(authHeader('admin-1', 'ADMIN'))
      .send(incidentBody)

    expect(response.status).toBe(201)
    expect(response.body.emergencyNotice).toContain('not monitored as an emergency-response channel')
  })

  it('enforces exact incident title and description minimums', async () => {
    const response = await request(app)
      .post('/api/bookings/booking-1/incidents')
      .set(authHeader('family-1'))
      .send({ ...incidentBody, title: '1234', description: '1234567890123456789' })

    expect(response.status).toBe(400)
    expect(prisma.booking.findUnique).not.toHaveBeenCalled()
  })

  it('rejects client-supplied priority and administrator notes', async () => {
    const response = await request(app)
      .post('/api/bookings/booking-1/incidents')
      .set(authHeader('family-1'))
      .send({ ...incidentBody, priority: 'URGENT', adminNotes: 'Private' })

    expect(response.status).toBe(400)
    expect(prisma.booking.findUnique).not.toHaveBeenCalled()
  })
})
