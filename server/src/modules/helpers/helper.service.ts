import { Prisma } from '@prisma/client'
import type { z } from 'zod'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import type {
  HelperAvailabilityInput,
  HelperProfileInput,
  HelperProfilePatchInput,
  HelperServicesInput,
  helperSearchSchema,
} from './helper.schemas.js'
import type { PublicHelperInput } from './helper.types.js'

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
  ratingCount: true,
  services: {
    where: { service: { isActive: true } },
    select: { customHourlyRate: true, service: { select: { id: true, slug: true, name: true } } },
  },
  availability: {
    where: { isActive: true },
    select: { dayOfWeek: true, startTime: true, endTime: true },
  },
} as const

type SearchInput = z.infer<typeof helperSearchSchema>

export async function searchHelpers(input: SearchInput) {
  const where: Prisma.HelperProfileWhereInput = {
    isApproved: true,
    approvalStatus: 'APPROVED',
    user: { status: 'ACTIVE' },
    ...(input.city ? { city: { equals: input.city, mode: 'insensitive' } } : {}),
    ...(input.service
      ? { services: { some: { service: { slug: input.service, isActive: true } } } }
      : {}),
    ...(input.dayOfWeek !== undefined
      ? { availability: { some: { dayOfWeek: input.dayOfWeek, isActive: true } } }
      : {}),
    ...(input.language ? { languages: { has: input.language } } : {}),
    ...(input.hasTransportation ?? input.transportation
      ? { hasTransportation: (input.hasTransportation ?? input.transportation) === 'true' }
      : {}),
    ...(input.minRate !== undefined || input.maxRate !== undefined
      ? {
          hourlyRate: {
            ...(input.minRate !== undefined ? { gte: input.minRate } : {}),
            ...(input.maxRate !== undefined ? { lte: input.maxRate } : {}),
          },
        }
      : {}),
    ...(input.minRating !== undefined ? { averageRating: { gte: input.minRating } } : {}),
  }
  const skip = (input.page - 1) * input.pageSize
  const orderBy = getHelperOrderBy(input.sort)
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
  if (!helper) {
    throw new AppError('Helper profile not found.', 404, 'HELPER_PROFILE_NOT_FOUND')
  }

  const serviceSlugs = [...new Set(input.services.map((item) => item.serviceSlug))]
  if (serviceSlugs.length !== input.services.length) {
    throw new AppError('Each service may be offered only once.', 400, 'DUPLICATE_SERVICE')
  }

  const categories = await prisma.service.findMany({
    where: { slug: { in: serviceSlugs }, isActive: true },
  })
  if (categories.length !== serviceSlugs.length) {
    throw new AppError('One or more services are invalid.', 400, 'INVALID_SERVICE')
  }
  const categoryBySlug = new Map(categories.map((category) => [category.slug, category.id]))

  const updated = await prisma.helperProfile.update({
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
      services: {
        deleteMany: {},
        create: input.services.map((service) => ({
          serviceId: categoryBySlug.get(service.serviceSlug)!,
          customHourlyRate: service.hourlyRate,
        })),
      },
      availability: { deleteMany: {}, create: input.availability },
      approvalStatus: helper.approvalStatus === 'SUSPENDED' ? 'SUSPENDED' : 'PENDING',
      isApproved: false,
      approvedAt: null,
      approvedById: null,
    },
    select: publicHelperSelect,
  })

  return serializePublicHelper(updated)
}

export async function getMyHelperProfile(userId: string) {
  const helper = await prisma.helperProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      bio: true,
      profilePhotoUrl: true,
      city: true,
      postalCode: true,
      postalCodes: true,
      serviceRadiusKm: true,
      yearsOfExperience: true,
      languages: true,
      hourlyRate: true,
      hasTransportation: true,
      approvalStatus: true,
      identityVerificationStatus: true,
      backgroundCheckStatus: true,
      vulnerableSectorStatus: true,
      firstAidStatus: true,
      services: {
        select: {
          customHourlyRate: true,
          service: { select: { id: true, slug: true, name: true, description: true } },
        },
      },
      availability: {
        where: { isActive: true },
        select: { id: true, dayOfWeek: true, startTime: true, endTime: true },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      },
      updatedAt: true,
    },
  })
  if (!helper) {
    throw new AppError('Helper profile not found.', 404, 'HELPER_PROFILE_NOT_FOUND')
  }

  return {
    ...helper,
    hourlyRate: helper.hourlyRate?.toNumber() ?? null,
    services: helper.services.map((item) => ({
      ...item,
      hourlyRate: item.customHourlyRate?.toNumber() ?? null,
      customHourlyRate: undefined,
    })),
  }
}

export async function patchMyHelperProfile(userId: string, input: HelperProfilePatchInput) {
  const existing = await prisma.helperProfile.findUnique({
    where: { userId },
    select: { id: true, approvalStatus: true },
  })
  if (!existing) {
    throw new AppError('Helper profile not found.', 404, 'HELPER_PROFILE_NOT_FOUND')
  }

  await prisma.helperProfile.update({
    where: { id: existing.id },
    data: {
      ...(input.bio !== undefined ? { bio: input.bio, biography: input.bio } : {}),
      ...(input.profilePhotoUrl !== undefined
        ? { profilePhotoUrl: input.profilePhotoUrl }
        : {}),
      ...(input.city !== undefined ? { city: input.city, serviceArea: input.city } : {}),
      ...(input.postalCode !== undefined
        ? {
            postalCode: input.postalCode,
            postalCodes: [input.postalCode],
          }
        : {}),
      ...(input.serviceRadiusKm !== undefined
        ? { serviceRadiusKm: input.serviceRadiusKm, serviceRadius: input.serviceRadiusKm }
        : {}),
      ...(input.yearsOfExperience !== undefined
        ? { yearsOfExperience: input.yearsOfExperience, yearsExperience: input.yearsOfExperience }
        : {}),
      ...(input.languages !== undefined ? { languages: input.languages } : {}),
      ...(input.hourlyRate !== undefined ? { hourlyRate: input.hourlyRate } : {}),
      ...(input.hasTransportation !== undefined
        ? { hasTransportation: input.hasTransportation }
        : {}),
      approvalStatus: existing.approvalStatus === 'SUSPENDED' ? 'SUSPENDED' : 'PENDING',
      isApproved: false,
      approvedAt: null,
      approvedById: null,
    },
  })

  return getMyHelperProfile(userId)
}

export async function replaceMyHelperServices(userId: string, input: HelperServicesInput) {
  const helper = await prisma.helperProfile.findUnique({
    where: { userId },
    select: { id: true, approvalStatus: true },
  })
  if (!helper) {
    throw new AppError('Helper profile not found.', 404, 'HELPER_PROFILE_NOT_FOUND')
  }

  const serviceIds = input.services.map((service) => service.serviceId)
  await prisma.$transaction(async (transaction) => {
    const services = await transaction.service.findMany({
      where: { id: { in: serviceIds }, isActive: true },
      select: { id: true },
    })
    if (services.length !== serviceIds.length) {
      throw new AppError('One or more services are invalid.', 400, 'INVALID_SERVICE')
    }

    await transaction.helperService.deleteMany({ where: { helperId: helper.id } })
    await transaction.helperService.createMany({
      data: input.services.map((service) => ({
        helperId: helper.id,
        serviceId: service.serviceId,
        ...(service.customHourlyRate !== undefined
          ? { customHourlyRate: service.customHourlyRate }
          : {}),
      })),
    })
    await transaction.helperProfile.update({
      where: { id: helper.id },
      data: {
        approvalStatus: helper.approvalStatus === 'SUSPENDED' ? 'SUSPENDED' : 'PENDING',
        isApproved: false,
        approvedAt: null,
        approvedById: null,
      },
    })
  })

  return getMyHelperProfile(userId)
}

export async function replaceMyHelperAvailability(
  userId: string,
  input: HelperAvailabilityInput,
) {
  const helper = await prisma.helperProfile.findUnique({
    where: { userId },
    select: { id: true, approvalStatus: true },
  })
  if (!helper) {
    throw new AppError('Helper profile not found.', 404, 'HELPER_PROFILE_NOT_FOUND')
  }

  await prisma.$transaction(async (transaction) => {
    await transaction.availability.deleteMany({ where: { helperId: helper.id } })
    await transaction.availability.createMany({
      data: input.availability.map((window) => ({ ...window, helperId: helper.id })),
    })
    await transaction.helperProfile.update({
      where: { id: helper.id },
      data: {
        approvalStatus: helper.approvalStatus === 'SUSPENDED' ? 'SUSPENDED' : 'PENDING',
        isApproved: false,
        approvedAt: null,
        approvedById: null,
      },
    })
  })

  return getMyHelperProfile(userId)
}

export async function getMyHelperCompletion(userId: string) {
  const helper = await prisma.helperProfile.findUnique({
    where: { userId },
    select: {
      bio: true,
      city: true,
      postalCode: true,
      hourlyRate: true,
      languages: true,
      identityVerificationStatus: true,
      backgroundCheckStatus: true,
      services: { select: { id: true }, take: 1 },
      availability: { where: { isActive: true }, select: { id: true }, take: 1 },
    },
  })
  if (!helper) {
    throw new AppError('Helper profile not found.', 404, 'HELPER_PROFILE_NOT_FOUND')
  }

  const sections = {
    biography: Boolean(helper.bio?.trim()),
    city: Boolean(helper.city?.trim()),
    postalCode: Boolean(helper.postalCode?.trim()),
    hourlyRate: helper.hourlyRate !== null,
    languages: helper.languages.length > 0,
    services: helper.services.length > 0,
    availability: helper.availability.length > 0,
  }
  const missingFields = Object.entries(sections)
    .filter(([, complete]) => !complete)
    .map(([field]) => field)
  const completed = Object.values(sections).filter(Boolean).length
  const total = Object.keys(sections).length
  const profileComplete = completed === total
  const approvalPrerequisites = {
    profileComplete,
    hasService: helper.services.length > 0,
    hasAvailability: helper.availability.length > 0,
    identityVerified: helper.identityVerificationStatus === 'APPROVED',
    backgroundCheckApproved: helper.backgroundCheckStatus === 'APPROVED',
  }

  return {
    complete: profileComplete,
    percentage: Math.round((completed / total) * 100),
    sections,
    missingFields,
    approvalReady: Object.values(approvalPrerequisites).every(Boolean),
    approvalPrerequisites,
  }
}

function getHelperOrderBy(sort: SearchInput['sort']): Prisma.HelperProfileOrderByWithRelationInput[] {
  const newest: Prisma.HelperProfileOrderByWithRelationInput = { createdAt: 'desc' }
  switch (sort) {
    case 'rate-asc':
      return [{ hourlyRate: 'asc' }, newest]
    case 'rate-desc':
      return [{ hourlyRate: 'desc' }, newest]
    case 'experience-desc':
      return [{ yearsExperience: 'desc' }, newest]
    case 'newest':
      return [{ createdAt: 'desc' }, { id: 'asc' }]
    case 'rating-desc':
      return [{ averageRating: 'desc' }, { ratingCount: 'desc' }, newest]
  }
}

function serializeSearchHelper<T extends PublicHelperInput>(helper: T) {
  const publicHelper = serializePublicHelper(helper)
  return {
    id: publicHelper.id,
    firstName: publicHelper.firstName,
    bio: publicHelper.biography,
    profilePhotoUrl: publicHelper.profilePhotoUrl,
    city: publicHelper.city,
    yearsOfExperience: publicHelper.yearsExperience,
    hourlyRate: publicHelper.hourlyRate,
    languages: publicHelper.languages,
    hasTransportation: publicHelper.hasTransportation,
    averageRating: publicHelper.averageRating,
    ratingCount: publicHelper.ratingCount,
    isIdentityVerified: publicHelper.verificationBadges.includes('IDENTITY_VERIFIED'),
    verificationBadges: publicHelper.verificationBadges,
    services: publicHelper.services.map((item) => ({
      ...item.service,
      hourlyRate: item.hourlyRate,
    })),
  }
}

function serializePublicHelper<T extends PublicHelperInput>(helper: T) {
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
    ratingCount: helper.ratingCount,
    services: helper.services.map((service) => ({
      service: service.service,
      hourlyRate: (service.customHourlyRate ?? helper.hourlyRate)?.toNumber() ?? 0,
    })),
    verificationBadges,
    availability: helper.availability,
  }
}
