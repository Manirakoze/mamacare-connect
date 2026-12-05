import bcrypt from 'bcryptjs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../../lib/prisma.js'
import { loginUser } from './auth.service.js'

vi.mock('../../lib/prisma.js', () => ({
  prisma: {
    user: { findUnique: vi.fn(), create: vi.fn() },
    refreshToken: { create: vi.fn(), findUnique: vi.fn(), deleteMany: vi.fn(), delete: vi.fn() },
    $transaction: vi.fn(),
  },
}))

const findUnique = vi.mocked(prisma.user.findUnique)

describe('authentication service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses the same error for an unknown email and wrong password', async () => {
    findUnique.mockResolvedValueOnce(null)

    const unknownEmailResult = loginUser({ email: 'unknown@example.com', password: 'Password1' })

    await expect(unknownEmailResult).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password.',
    })

    const passwordHash = await bcrypt.hash('CorrectPassword1', 4)
    findUnique.mockResolvedValueOnce({
      id: 'user-123',
      firstName: 'Known',
      lastName: 'User',
      email: 'known@example.com',
      phone: null,
      passwordHash,
      role: 'FAMILY',
      status: 'ACTIVE',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const wrongPasswordResult = loginUser({ email: 'known@example.com', password: 'WrongPassword1' })

    await expect(wrongPasswordResult).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password.',
    })
  })

  it('does not reveal that a suspended account exists', async () => {
    const passwordHash = await bcrypt.hash('CorrectPassword1!', 4)
    findUnique.mockResolvedValueOnce({
      id: 'user-suspended',
      firstName: 'Suspended',
      lastName: 'User',
      email: 'suspended@example.com',
      phone: null,
      passwordHash,
      role: 'HELPER',
      status: 'SUSPENDED',
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    await expect(loginUser({ email: 'suspended@example.com', password: 'CorrectPassword1!' })).rejects.toMatchObject({
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password.',
    })
  })
})
