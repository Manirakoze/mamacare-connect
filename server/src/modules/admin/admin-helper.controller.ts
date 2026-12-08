import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import type { HelperReviewReasonInput } from './admin-helper.schemas.js'
import { getHelperForReview, listPendingHelpers, reviewHelper } from './admin-helper.service.js'

export async function listHelpersForReview(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ helpers: await listPendingHelpers() })
}

export async function updateHelperStatus(req: Request, res: Response): Promise<void> {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  const helperId = req.params.helperId
  if (typeof helperId !== 'string' || !helperId) {
    throw new AppError('Helper ID is required.', 400, 'INVALID_HELPER_ID')
  }
  const { status } = req.body as { status: 'APPROVED' | 'REJECTED' | 'SUSPENDED' }
  res.status(200).json(await reviewHelper(helperId, req.auth.userId, status))
}

export async function getHelperReview(req: Request, res: Response): Promise<void> {
  const helperId = readHelperId(req)
  res.status(200).json({ helper: await getHelperForReview(helperId) })
}

export async function approveHelper(req: Request, res: Response): Promise<void> {
  res.status(200).json(await reviewHelper(readHelperId(req), readAdminId(req), 'APPROVED'))
}

export async function rejectHelper(req: Request, res: Response): Promise<void> {
  const input = req.body as HelperReviewReasonInput
  res
    .status(200)
    .json(await reviewHelper(readHelperId(req), readAdminId(req), 'REJECTED', input.reason))
}

export async function suspendHelper(req: Request, res: Response): Promise<void> {
  const input = req.body as HelperReviewReasonInput
  res
    .status(200)
    .json(await reviewHelper(readHelperId(req), readAdminId(req), 'SUSPENDED', input.reason))
}

function readAdminId(req: Request): string {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  return req.auth.userId
}

function readHelperId(req: Request): string {
  const helperId = req.params.helperId
  if (typeof helperId !== 'string' || !helperId) {
    throw new AppError('Helper ID is required.', 400, 'INVALID_HELPER_ID')
  }
  return helperId
}
