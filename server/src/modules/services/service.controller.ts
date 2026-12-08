import type { Request, Response } from 'express'
import { listServices as listServicesService } from './service.service.js'

export async function listServices(_req: Request, res: Response): Promise<void> {
  res.status(200).json({ services: await listServicesService() })
}
