import type { UserRole } from '@prisma/client'
import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../lib/app-error.js'

export function authorize(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new AppError('Authentication is required.', 401, 'AUTHENTICATION_REQUIRED'))
      return
    }
    if (!roles.includes(req.auth.role)) {
      next(new AppError('You do not have permission to access this resource.', 403, 'FORBIDDEN'))
      return
    }

    next()
  }
}
