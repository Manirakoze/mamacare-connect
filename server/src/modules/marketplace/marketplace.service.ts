import { Prisma } from '@prisma/client'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import type { HelperProfileInput } from './marketplace.schemas.js'
import type { z } from 'zod'
import type { helperSearchSchema } from './marketplace.schemas.js'

const publicHelperSelect = {
  id: true,
  firstName: true,
  biography: true,
  profilePhotoUrl: true,
  city: true,
  yearsExperience: true,
  languages: true,
  hourlyRate: true,
  hasTransportation: true,
  identityVerificationStatus: true,
  backgroundCheckStatus: true,
  vulnerableSectorStatus: true,
  firstAidStatus: true,
  averageRating: true,
  services: {
    where: { service: { isActive: true } },
    select: { customHourlyRate: true, service: { select: { id: true, slug: true, name: true } } },
  },
} as const

type SearchInput = z.infer<typeof helperSearchSchema>

export async function searchHelpers(input: SearchInput) {
  const where: Prisma.HelperProfileWhereInput = {
    isApproved: true,
    approvalStatus: 'APPROVED',
    user: { status: 'ACTIVE' },
    ...(input.city ? { city: { equals: input.city, mode: 'insensitive' } } : {}),
    ...(input.service ? { services: { some: { service: { slug: input.service, isActive: true } } } } : {}),
    ...(input.dayOfWeek !== undefined
      ? { availability: { some: { dayOfWeek: input.dayOfWeek, isActive: true } } }
      : {}),
    ...(input.language ? { languages: { has: input.language } } : {}),
    ...(input.hasTransportation ?? input.transportation ? { hasTransportation: (input.hasTransportation ?? input.transportation) === 'true' } : {}),
    ...(input.minRate !== undefined || input.maxRate !== undefined
      ? { hourlyRate: { ...(input.minRate !== undefined ? { gte: input.minRate } : {}), ...(input.maxRate !== undefined ? { lte: input.maxRate } : {}) } }
      : {}),
    ...(input.minRating !== undefined ? { averageRating: { gte: input.minRating } } : {}),
  }
  const skip = (input.page - 1) * input.pageSize
  const orderBy: Prisma.HelperProfileOrderByWithRelationInput[] =
    input.sort === 'rate-asc'
      ? [{ hourlyRate: 'asc' }, { createdAt: 'desc' }]
      : input.sort === 'rate-desc'
        ? [{ hourlyRate: 'desc' }, { createdAt: 'desc' }]
        : input.sort === 'experience-desc'
          ? [{ yearsExperience: 'desc' }, { createdAt: 'desc' }]
          : input.sort === 'newest'
            ? [{ createdAt: 'desc' }, { id: 'asc' }]
            : [{ averageRating: 'desc' }, { ratingCount: 'desc' }, { createdAt: 'desc' }]
  const [items, total] = await prisma.$transaction([
    prisma.helperProfile.findMany({
      where,
      select: publicHelperSelect,
      orderBy,
      skip,
      take: input.pageSize,
    }),
    prisma.helperProfile.count({ where }),
  ])

  return {
    success: true,
    data: items.map(serializeSearchHelper),
    pagination: {
      page: input.page,
      pageSize: input.pageSize,
      totalItems: total,
      totalPages: Math.max(1, Math.ceil(total / input.pageSize)),
    },
  }
}

export async function getApprovedHelper(id: string) {
  const helper = await prisma.helperProfile.findFirst({
    where: { id, isApproved: true, approvalStatus: 'APPROVED', user: { status: 'ACTIVE' } },
    select: publicHelperSelect,
  })
  if (!helper) throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')
  return serializePublicHelper(helper)
}

export async function updateHelperProfile(userId: string, input: HelperProfileInput) {
  const helper = await prisma.helperProfile.findUnique({ where: { userId } })
  if (!helper) throw new AppError('Helper profile not found.', 404, 'HELPER_PROFILE_NOT_FOUND')

  const serviceSlugs = [...new Set(input.services.map((item) => item.serviceSlug))]
  if (serviceSlugs.length !== input.services.length) throw new AppError('Each service may be offered only once.', 400, 'DUPLICATE_SERVICE')
  const categories = await prisma.service.findMany({ where: { slug: { in: serviceSlugs }, isActive: true } })
  if (categories.length !== serviceSlugs.length) throw new AppError('One or more services are invalid.', 400, 'INVALID_SERVICE')
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category.id]))

  return prisma.helperProfile.update({
    where: { userId },
    data: {
      bio: input.bio,
      biography: input.bio,
      profilePhotoUrl: input.profilePhotoUrl,
      yearsOfExperience: input.yearsOfExperience,
      languages: input.languages,
      hourlyRate: input.hourlyRate,
      city: input.city,
      serviceArea: input.city,
      postalCode: input.postalCode,
      postalCodes: input.postalCodes ?? [input.postalCode],
      serviceRadiusKm: input.serviceRadiusKm,
      serviceRadius: input.serviceRadiusKm,
      hasTransportation: input.hasTransportation,
      services: { deleteMany: {}, create: input.services.map((service) => ({ serviceId: categoryBySlug.get(service.serviceSlug)!, customHourlyRate: service.hourlyRate })) },
      availability: { deleteMany: {}, create: input.availability },
      approvalStatus: helper.approvalStatus === 'SUSPENDED' ? 'SUSPENDED' : 'PENDING',
      isApproved: false,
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
        bio: true,
        biography: true,
        profilePhotoUrl: true,
        city: true,
        hourlyRate: true,
        postalCode: true,
        postalCodes: true,
        services: { select: { id: true }, take: 1 },
        availability: { where: { isActive: true }, select: { id: true }, take: 1 },
      },
    })
    if (!candidate) throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')
    if (
      !candidate.bio ||
      !candidate.biography ||
      !candidate.profilePhotoUrl ||
      !candidate.city ||
      !candidate.hourlyRate ||
      !candidate.postalCode ||
      candidate.postalCodes.length === 0 ||
      candidate.services.length === 0 ||
      candidate.availability.length === 0
    ) {
      throw new AppError('Complete the helper marketplace profile before approval.', 409, 'INCOMPLETE_HELPER_PROFILE')
    }
  }

  const helper = await prisma.helperProfile.update({
    where: { id: helperId },
    data: {
      approvalStatus: status,
      isApproved: status === 'APPROVED',
      approvedAt: status === 'APPROVED' ? new Date() : null,
      approvedById: status === 'APPROVED' ? adminId : null,
      rejectionReason: status === 'REJECTED' ? 'Profile requires changes before approval.' : null,
    },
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
  return prisma.service.findMany({ where: { isActive: true }, select: { slug: true, name: true }, orderBy: { name: 'asc' } })
}

function serializeSearchHelper<T extends Parameters<typeof serializePublicHelper>[0]>(helper: T) {
  const publicHelper = serializePublicHelper(helper)
  return {
    id: publicHelper.id,
    firstName: publicHelper.firstName,
    bio: publicHelper.biography,
    city: publicHelper.city,
    yearsOfExperience: publicHelper.yearsExperience,
    hourlyRate: publicHelper.hourlyRate,
    languages: publicHelper.languages,
    hasTransportation: publicHelper.hasTransportation,
    isIdentityVerified: publicHelper.verificationBadges.includes('IDENTITY_VERIFIED'),
    services: publicHelper.services.map((item) => ({
      ...item.service,
      hourlyRate: item.hourlyRate,
    })),
  }
}

function serializePublicHelper<T extends {
  id: string
  firstName: string
  biography: string | null
  profilePhotoUrl: string | null
  city: string | null
  yearsExperience: number
  languages: string[]
  hasTransportation: boolean
  identityVerificationStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  backgroundCheckStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  vulnerableSectorStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  firstAidStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'
  hourlyRate: Prisma.Decimal | null
  averageRating: Prisma.Decimal
  services: Array<{ customHourlyRate: Prisma.Decimal | null; service: { slug: string; name: string } }>
}>(helper: T) {
  const verificationBadges = [
    helper.identityVerificationStatus === 'APPROVED' ? 'IDENTITY_VERIFIED' : null,
    helper.backgroundCheckStatus === 'APPROVED' ? 'BACKGROUND_CHECK' : null,
    helper.vulnerableSectorStatus === 'APPROVED' ? 'VULNERABLE_SECTOR_CHECK' : null,
    helper.firstAidStatus === 'APPROVED' ? 'FIRST_AID' : null,
  ].filter((badge): badge is NonNullable<typeof badge> => badge !== null)

  return {
    id: helper.id,
    firstName: helper.firstName,
    biography: helper.biography,
    profilePhotoUrl: helper.profilePhotoUrl,
    city: helper.city,
    yearsExperience: helper.yearsExperience,
    languages: helper.languages,
    hasTransportation: helper.hasTransportation,
    hourlyRate: helper.hourlyRate?.toNumber() ?? null,
    averageRating: helper.averageRating.toNumber(),
    services: helper.services.map((service) => ({
      service: service.service,
      hourlyRate: (service.customHourlyRate ?? helper.hourlyRate)?.toNumber() ?? 0,
    })),
    verificationBadges,
  }
}
