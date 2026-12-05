import type { NextFunction, Request, Response } from 'express'
import type { ZodType } from 'zod'

type RequestLocation = 'body' | 'query' | 'params'

export function validate(schema: ZodType, location: RequestLocation = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const parsed = schema.parse(req[location])
    Object.assign(req[location], parsed)
    next()
  }
}
