import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import {
  adminDisputeListSchema,
  assignDisputeSchema,
  closeDisputeSchema,
  disputeStatusSchema,
  resolveDisputeSchema,
} from './dispute.schemas.js'
import {
  assignDispute,
  closeDispute,
  getAdminDispute,
  listAdminDisputes,
  resolveDispute,
  updateDisputeStatus,
} from './dispute.service.js'

function adminId(request: Request): string {
  if (!request.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  return request.auth.userId
}

function disputeId(request: Request): string {
  const value = request.params.disputeId
  if (typeof value !== 'string' || !value) {
    throw new AppError('disputeId is required.', 400, 'INVALID_DISPUTE_ID')
  }
  return value
}

export async function list(request: Request, response: Response): Promise<void> {
  response.status(200).json(await listAdminDisputes(adminDisputeListSchema.parse(request.query)))
}

export async function detail(request: Request, response: Response): Promise<void> {
  response.status(200).json({ dispute: await getAdminDispute(disputeId(request)) })
}

export async function assign(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    dispute: await assignDispute(disputeId(request), adminId(request), assignDisputeSchema.parse(request.body)),
  })
}

export async function status(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    dispute: await updateDisputeStatus(disputeId(request), adminId(request), disputeStatusSchema.parse(request.body)),
  })
}

export async function resolve(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    dispute: await resolveDispute(disputeId(request), adminId(request), resolveDisputeSchema.parse(request.body)),
  })
}

export async function close(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    dispute: await closeDispute(disputeId(request), adminId(request), closeDisputeSchema.parse(request.body)),
  })
}
