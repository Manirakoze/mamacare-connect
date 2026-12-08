import { prisma } from '../../lib/prisma.js'

export async function listServices() {
  return prisma.service.findMany({
    where: { isActive: true },
    select: { id: true, slug: true, name: true, description: true },
    orderBy: { name: 'asc' },
  })
}
