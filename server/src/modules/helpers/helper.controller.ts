import type { Request, Response } from 'express'
import { AppError } from '../../lib/app-error.js'
import {
  helperSearchSchema,
  type HelperAvailabilityInput,
  type HelperProfileInput,
  type HelperProfilePatchInput,
  type HelperServicesInput,
} from './helper.schemas.js'
import {
  getApprovedHelper,
  getMyHelperCompletion,
  getMyHelperProfile,
  patchMyHelperProfile,
  replaceMyHelperAvailability,
  replaceMyHelperServices,
  searchHelpers,
  updateHelperProfile,
} from './helper.service.js'

export async function listHelpers(req: Request, res: Response): Promise<void> {
  const filters = helperSearchSchema.parse(req.query)
  res.status(200).json(await searchHelpers(filters))
}

export async function getHelper(req: Request, res: Response): Promise<void> {
  const helperId = req.params.helperId
  if (typeof helperId !== 'string' || !helperId) {
    throw new AppError('Helper ID is required.', 400, 'INVALID_HELPER_ID')
  }
  res.status(200).json({ helper: await getApprovedHelper(helperId) })
}

export async function updateMyHelperProfile(req: Request, res: Response): Promise<void> {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  const input = req.body as HelperProfileInput
  res.status(200).json({ helper: await updateHelperProfile(req.auth.userId, input) })
}

export async function getMyProfile(req: Request, res: Response): Promise<void> {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  res.status(200).json({ helper: await getMyHelperProfile(req.auth.userId) })
}

export async function patchMyProfile(req: Request, res: Response): Promise<void> {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  const helper = await patchMyHelperProfile(req.auth.userId, req.body as HelperProfilePatchInput)
  res.status(200).json({ helper })
}

export async function replaceMyServices(req: Request, res: Response): Promise<void> {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  const helper = await replaceMyHelperServices(req.auth.userId, req.body as HelperServicesInput)
  res.status(200).json({ helper })
}

export async function replaceMyAvailability(req: Request, res: Response): Promise<void> {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  const helper = await replaceMyHelperAvailability(
    req.auth.userId,
    req.body as HelperAvailabilityInput,
  )
  res.status(200).json({ helper })
}

export async function getMyCompletion(req: Request, res: Response): Promise<void> {
  if (!req.auth) {
    throw new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED')
  }
  res.status(200).json(await getMyHelperCompletion(req.auth.userId))
}
