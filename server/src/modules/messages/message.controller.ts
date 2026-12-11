import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import { createMessageSchema, messageListQuerySchema } from './message.schemas.js'
import {
  createBookingMessage,
  deleteMessage,
  editMessage,
  listBookingMessages,
  markMessageRead,
} from './message.service.js'

function requireAuth(request: Request): NonNullable<Request['auth']> {
  if (!request.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  return request.auth
}

function requiredParam(request: Request, name: string, code: string): string {
  const value = request.params[name]
  if (typeof value !== 'string' || !value) {
    throw new AppError(`${name} is required.`, 400, code)
  }
  return value
}

export async function list(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const bookingId = requiredParam(request, 'bookingId', 'INVALID_BOOKING_ID')
  const query = messageListQuerySchema.parse(request.query)
  response.status(200).json(await listBookingMessages(bookingId, auth.userId, query))
}

export async function create(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const bookingId = requiredParam(request, 'bookingId', 'INVALID_BOOKING_ID')
  const input = createMessageSchema.parse(request.body)
  response.status(201).json({ message: await createBookingMessage(bookingId, auth.userId, input) })
}

export async function markRead(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const messageId = requiredParam(request, 'messageId', 'INVALID_MESSAGE_ID')
  response.status(200).json({ message: await markMessageRead(messageId, auth.userId) })
}

export async function update(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const messageId = requiredParam(request, 'messageId', 'INVALID_MESSAGE_ID')
  const input = createMessageSchema.parse(request.body)
  response.status(200).json({ message: await editMessage(messageId, auth.userId, input) })
}

export async function remove(request: Request, response: Response): Promise<void> {
  const auth = requireAuth(request)
  const messageId = requiredParam(request, 'messageId', 'INVALID_MESSAGE_ID')
  response.status(200).json({ message: await deleteMessage(messageId, auth.userId) })
}
