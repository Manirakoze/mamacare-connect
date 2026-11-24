import { Prisma } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import type { HelperProfileInput } from './marketplace.schemas.js'
import type { z } from 'zod'
import type { helperSearchSchema } from './marketplace.schemas.js'

const publicHelperSelect = {
  id: true,
  firstName: true,
  lastName: true,
  biography: true,
  profilePhotoUrl: true,
  city: true,
  postalCodes: true,
  serviceRadius: true,
  yearsExperience: true,
  languages: true,
  hourlyRate: true,
  hasTransportation: true,
  identityVerificationStatus: true,
  backgroundCheckStatus: true,
  averageRating: true,
  ratingCount: true,
  services: { select: { hourlyRate: true, service: { select: { slug: true, name: true } } } },
  availability: { select: { dayOfWeek: true, startTime: true, endTime: true }, orderBy: { dayOfWeek: 'asc' as const } },
} as const

type SearchInput = z.infer<typeof helperSearchSchema>

export async function searchHelpers(input: SearchInput) {
  const where: Prisma.HelperProfileWhereInput = {
    approvalStatus: 'APPROVED',
    user: { status: 'ACTIVE' },
    ...(input.city ? { city: { equals: input.city, mode: 'insensitive' } } : {}),
    ...(input.service ? { services: { some: { service: { slug: input.service, active: true } } } } : {}),
    ...(input.dayOfWeek !== undefined ? { availability: { some: { dayOfWeek: input.dayOfWeek } } } : {}),
    ...(input.language ? { languages: { has: input.language } } : {}),
    ...(input.transportation !== undefined ? { hasTransportation: input.transportation === 'true' } : {}),
    ...(input.minRate !== undefined || input.maxRate !== undefined
      ? { hourlyRate: { ...(input.minRate !== undefined ? { gte: input.minRate } : {}), ...(input.maxRate !== undefined ? { lte: input.maxRate } : {}) } }
      : {}),
    ...(input.minRating !== undefined ? { averageRating: { gte: input.minRating } } : {}),
  }
  const skip = (input.page - 1) * input.pageSize
  const [items, total] = await prisma.$transaction([
    prisma.helperProfile.findMany({
      where,
      select: publicHelperSelect,
      orderBy: [{ averageRating: 'desc' }, { ratingCount: 'desc' }, { createdAt: 'asc' }],
      skip,
      take: input.pageSize,
    }),
    prisma.helperProfile.count({ where }),
  ])

  return {
    items: items.map(serializePublicHelper),
    pagination: { page: input.page, pageSize: input.pageSize, total, totalPages: Math.max(1, Math.ceil(total / input.pageSize)) },
  }
}

export async function getApprovedHelper(id: string) {
  const helper = await prisma.helperProfile.findFirst({ where: { id, approvalStatus: 'APPROVED', user: { status: 'ACTIVE' } }, select: publicHelperSelect })
  if (!helper) throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')
  return serializePublicHelper(helper)
}

export async function updateHelperProfile(userId: string, input: HelperProfileInput) {
  const helper = await prisma.helperProfile.findUnique({ where: { userId } })
  if (!helper) throw new AppError('Helper profile not found.', 404, 'HELPER_PROFILE_NOT_FOUND')

  const serviceSlugs = [...new Set(input.services.map((item) => item.serviceSlug))]
  if (serviceSlugs.length !== input.services.length) throw new AppError('Each service may be offered only once.', 400, 'DUPLICATE_SERVICE')
  const categories = await prisma.serviceCategory.findMany({ where: { slug: { in: serviceSlugs }, active: true } })
  if (categories.length !== serviceSlugs.length) throw new AppError('One or more services are invalid.', 400, 'INVALID_SERVICE')
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category.id]))

  return prisma.helperProfile.update({
    where: { userId },
    data: {
      biography: input.biography,
      profilePhotoUrl: input.profilePhotoUrl,
      yearsExperience: input.yearsExperience,
      languages: input.languages,
      hourlyRate: input.hourlyRate,
      city: input.city,
      serviceArea: input.city,
      postalCodes: input.postalCodes,
      serviceRadius: input.serviceRadius,
      hasTransportation: input.hasTransportation,
      services: { deleteMany: {}, create: input.services.map((service) => ({ serviceId: categoryBySlug.get(service.serviceSlug)!, hourlyRate: service.hourlyRate })) },
      availability: { deleteMany: {}, create: input.availability },
      approvalStatus: helper.approvalStatus === 'SUSPENDED' ? 'SUSPENDED' : 'PENDING',
      approvedAt: null,
      approvedById: null,
    },
    select: publicHelperSelect,
  })
}

export async function reviewHelper(helperId: string, adminId: string, status: 'APPROVED' | 'REJECTED' | 'SUSPENDED') {
  if (status === 'APPROVED') {
    const candidate = await prisma.helperProfile.findUnique({
      where: { id: helperId },
      select: {
        biography: true,
        profilePhotoUrl: true,
        city: true,
        hourlyRate: true,
        postalCodes: true,
        services: { select: { id: true }, take: 1 },
        availability: { select: { id: true }, take: 1 },
      },
    })
    if (!candidate) throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')
    if (
      !candidate.biography ||
      !candidate.profilePhotoUrl ||
      !candidate.city ||
      !candidate.hourlyRate ||
      candidate.postalCodes.length === 0 ||
      candidate.services.length === 0 ||
      candidate.availability.length === 0
    ) {
      throw new AppError('Complete the helper marketplace profile before approval.', 409, 'INCOMPLETE_HELPER_PROFILE')
    }
  }

  const helper = await prisma.helperProfile.update({
    where: { id: helperId },
    data: { approvalStatus: status, approvedAt: status === 'APPROVED' ? new Date() : null, approvedById: status === 'APPROVED' ? adminId : null },
  }).catch(() => {
    throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')
  })
  return { id: helper.id, approvalStatus: helper.approvalStatus, approvedAt: helper.approvedAt }
}

export async function listPendingHelpers() {
  return prisma.helperProfile.findMany({
    where: { approvalStatus: { in: ['PENDING', 'REJECTED'] } },
    select: { id: true, firstName: true, lastName: true, city: true, yearsExperience: true, approvalStatus: true, createdAt: true },
    orderBy: { createdAt: 'asc' },
  })
}

export async function listServices() {
  return prisma.serviceCategory.findMany({ where: { active: true }, select: { slug: true, name: true }, orderBy: { name: 'asc' } })
}

function serializePublicHelper<T extends { hourlyRate: Prisma.Decimal | null; averageRating: Prisma.Decimal; services: Array<{ hourlyRate: Prisma.Decimal }> }>(helper: T) {
  return { ...helper, hourlyRate: helper.hourlyRate?.toNumber() ?? null, averageRating: helper.averageRating.toNumber(), services: helper.services.map((service) => ({ ...service, hourlyRate: service.hourlyRate.toNumber() })) }
}
