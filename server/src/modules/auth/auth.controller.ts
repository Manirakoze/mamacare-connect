import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { REFRESH_TOKEN_COOKIE } from './auth.constants.js'
import { clearAccessCookie, clearRefreshCookie, setAccessCookie, setRefreshCookie } from './auth.utils.js'
import type { LoginInput, RegisterInput } from './auth.schemas.js'
import { getCurrentUser as getCurrentUserService, loginUser, registerUser, revokeRefreshToken, rotateRefreshToken } from './auth.service.js'

export async function register(req: Request, res: Response): Promise<void> {
  const result = await registerUser(req.body as RegisterInput)
  setAccessCookie(res, result.accessToken)
  setRefreshCookie(res, result.refreshToken)
  res.status(201).json({ user: result.user })
}

export async function login(req: Request, res: Response): Promise<void> {
  const result = await loginUser(req.body as LoginInput)
  setAccessCookie(res, result.accessToken)
  setRefreshCookie(res, result.refreshToken)
  res.status(200).json({ user: result.user })
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const result = await rotateRefreshToken(readRefreshToken(req.cookies))
  setAccessCookie(res, result.accessToken)
  setRefreshCookie(res, result.refreshToken)
  res.status(200).json({ user: result.user })
}

export async function logout(req: Request, res: Response): Promise<void> {
  const token = req.cookies?.[REFRESH_TOKEN_COOKIE] as unknown
  if (typeof token === 'string') await revokeRefreshToken(token)
  clearAccessCookie(res)
  clearRefreshCookie(res)
  res.sendStatus(204)
}

export async function getCurrentUser(req: Request, res: Response): Promise<void> {
  if (!req.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  const user = await getCurrentUserService(req.auth.userId)
  res.status(200).json({ user })
}

function readRefreshToken(cookies: Record<string, unknown>): string {
  const token = cookies[REFRESH_TOKEN_COOKIE]
  if (typeof token !== 'string') {
    throw new AppError('A refresh token cookie is required.', 401, 'REFRESH_TOKEN_REQUIRED')
  }
  return token
}
