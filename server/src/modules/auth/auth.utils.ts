import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import type { CookieOptions, Response } from 'express'
import type { UserRole } from '@prisma/client'
import jwt, { type SignOptions } from 'jsonwebtoken'
import { env } from '../../lib/env.js'
import { REFRESH_TOKEN_COOKIE } from './auth.constants.js'
import type { AccessTokenPayload } from './auth.types.js'

const refreshCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
  path: '/api/auth',
  maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
}

const accessCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: durationToMilliseconds(env.JWT_ACCESS_EXPIRES_IN),
}

export function createAccessToken(userId: string, role: UserRole): string {
  return jwt.sign({ role } satisfies Omit<AccessTokenPayload, 'sub'>, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
    algorithm: 'HS256',
  })
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] })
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

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return bcrypt.compare(password, passwordHash)
}

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_TOKEN_COOKIE, token, refreshCookieOptions)
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_TOKEN_COOKIE, {
    httpOnly: true,
    secure: refreshCookieOptions.secure,
    sameSite: refreshCookieOptions.sameSite,
    path: refreshCookieOptions.path,
  })
}

export function setAccessCookie(res: Response, token: string): void {
  res.cookie(env.AUTH_COOKIE_NAME, token, accessCookieOptions)
}

export function clearAccessCookie(res: Response): void {
  res.clearCookie(env.AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: accessCookieOptions.secure,
    sameSite: accessCookieOptions.sameSite,
    path: accessCookieOptions.path,
  })
}

export function getCookieToken(cookies: Record<string, unknown>): string {
  const token = cookies[env.AUTH_COOKIE_NAME]
  if (typeof token !== 'string') {
    return ''
  }
  return token
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'FAMILY' || value === 'HELPER' || value === 'ADMIN'
}

function durationToMilliseconds(value: string): number {
  const match = /^(\d+)([smhd])$/.exec(value)
  if (!match) return 15 * 60 * 1000
  const amount = Number(match[1])
  const multiplier = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2] as 's' | 'm' | 'h' | 'd']
  return amount * multiplier
}
