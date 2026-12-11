import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import {
  createDisputeSchema,
  disputeStatementSchema,
  participantDisputeListSchema,
} from './dispute.schemas.js'
import {
  addDisputeStatement,
  createBookingDispute,
  getParticipantDispute,
  listMyDisputes,
} from './dispute.service.js'

function userId(request: Request): string {
  if (!request.auth) throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  return request.auth.userId
}

function parameter(request: Request, name: string, code: string): string {
  const value = request.params[name]
  if (typeof value !== 'string' || !value) throw new AppError(`${name} is required.`, 400, code)
  return value
}

export async function create(request: Request, response: Response): Promise<void> {
  response.status(201).json({
    dispute: await createBookingDispute(
      parameter(request, 'bookingId', 'INVALID_BOOKING_ID'),
      userId(request),
      createDisputeSchema.parse(request.body),
    ),
  })
}

export async function listMine(request: Request, response: Response): Promise<void> {
  response.status(200).json(await listMyDisputes(
    userId(request),
    participantDisputeListSchema.parse(request.query),
  ))
}

export async function detail(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    dispute: await getParticipantDispute(
      parameter(request, 'disputeId', 'INVALID_DISPUTE_ID'),
      userId(request),
    ),
  })
}

export async function statement(request: Request, response: Response): Promise<void> {
  response.status(200).json({
    dispute: await addDisputeStatement(
      parameter(request, 'disputeId', 'INVALID_DISPUTE_ID'),
      userId(request),
      disputeStatementSchema.parse(request.body),
    ),
  })
}
