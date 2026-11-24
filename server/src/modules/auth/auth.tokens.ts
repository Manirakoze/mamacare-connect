import { createHash, randomBytes } from 'node:crypto'
import type { UserRole } from '@prisma/client'
import jwt from 'jsonwebtoken'
import { env } from '../../lib/env.js'

interface AccessTokenPayload {
  sub: string
  role: UserRole
}

export function createAccessToken(userId: string, role: UserRole): string {
  return jwt.sign({ role } satisfies Omit<AccessTokenPayload, 'sub'>, env.JWT_SECRET, {
    subject: userId,
    expiresIn: `${env.ACCESS_TOKEN_TTL_MINUTES}m`,
    algorithm: 'HS256',
  })
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
  if (typeof payload !== 'object' || typeof payload.sub !== 'string' || !isUserRole(payload.role)) {
    throw new Error('Invalid access token payload.')
  }

  return { sub: payload.sub, role: payload.role }
}

export function createRefreshToken(): { token: string; tokenHash: string; expiresAt: Date } {
  const token = randomBytes(48).toString('base64url')
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000)

  return { token, tokenHash: hashToken(token), expiresAt }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'FAMILY' || value === 'HELPER' || value === 'ADMIN'
}
