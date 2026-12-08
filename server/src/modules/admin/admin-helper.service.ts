import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'

export async function getHelperForReview(helperId: string) {
  const helper = await prisma.helperProfile.findUnique({
    where: { id: helperId },
    select: {
      id: true,
      userId: true,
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
      rejectionReason: true,
      approvedAt: true,
      approvedById: true,
      services: {
        select: {
          id: true,
          customHourlyRate: true,
          service: { select: { id: true, name: true, slug: true } },
        },
      },
      availability: {
        select: { id: true, dayOfWeek: true, startTime: true, endTime: true, isActive: true },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      },
      verificationDocuments: {
        select: {
          id: true,
          documentType: true,
          originalName: true,
          status: true,
          reviewedAt: true,
          reviewedById: true,
          rejectionNote: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      },
      user: { select: { email: true, status: true, createdAt: true } },
      createdAt: true,
      updatedAt: true,
    },
  })
  if (!helper) throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')

  return {
    ...helper,
    hourlyRate: helper.hourlyRate?.toNumber() ?? null,
    services: helper.services.map((item) => ({
      ...item,
      customHourlyRate: item.customHourlyRate?.toNumber() ?? null,
    })),
  }
}

export async function reviewHelper(
  helperId: string,
  adminId: string,
  status: 'APPROVED' | 'REJECTED' | 'SUSPENDED',
  reason?: string,
) {
  return prisma.$transaction(async (transaction) => {
    const candidate = await transaction.helperProfile.findUnique({
      where: { id: helperId },
      select: {
        id: true,
        userId: true,
        approvalStatus: true,
        bio: true,
        biography: true,
        profilePhotoUrl: true,
        city: true,
        hourlyRate: true,
        postalCode: true,
        postalCodes: true,
        languages: true,
        identityVerificationStatus: true,
        backgroundCheckStatus: true,
        services: { select: { id: true }, take: 1 },
        availability: { where: { isActive: true }, select: { id: true }, take: 1 },
        user: { select: { status: true } },
      },
    })
    if (!candidate) throw new AppError('Helper not found.', 404, 'HELPER_NOT_FOUND')

    if (status === 'APPROVED') {
      const prerequisites = {
        profileComplete: Boolean(
          candidate.bio?.trim() &&
            candidate.biography?.trim() &&
            candidate.profilePhotoUrl &&
            candidate.city?.trim() &&
            candidate.hourlyRate !== null &&
            candidate.postalCode?.trim() &&
            candidate.postalCodes.length > 0 &&
            candidate.languages.length > 0,
        ),
        hasService: candidate.services.length > 0,
        hasAvailability: candidate.availability.length > 0,
        identityVerified: candidate.identityVerificationStatus === 'APPROVED',
        backgroundCheckApproved: candidate.backgroundCheckStatus === 'APPROVED',
        userNotSuspended: candidate.user.status !== 'SUSPENDED',
      }
      const missingPrerequisites = Object.entries(prerequisites)
        .filter(([, complete]) => !complete)
        .map(([name]) => name)

      if (missingPrerequisites.length > 0) {
        throw new AppError(
          'Helper approval prerequisites are incomplete.',
          409,
          'INCOMPLETE_HELPER_APPROVAL',
          { missingPrerequisites },
        )
      }
    }

    const helper = await transaction.helperProfile.update({
      where: { id: candidate.id },
      data: {
        approvalStatus: status,
        isApproved: status === 'APPROVED',
        approvedAt: status === 'APPROVED' ? new Date() : null,
        approvedById: status === 'APPROVED' ? adminId : null,
        rejectionReason: status === 'REJECTED' || status === 'SUSPENDED' ? reason ?? null : null,
      },
    })

    if (status === 'SUSPENDED') {
      await transaction.user.update({
        where: { id: candidate.userId },
        data: { status: 'SUSPENDED' },
      })
    }

    await transaction.helperReviewAudit.create({
      data: {
        helperId: candidate.id,
        adminId,
        fromStatus: candidate.approvalStatus,
        toStatus: status,
        ...(reason !== undefined ? { reason } : {}),
      },
    })

    return {
      id: helper.id,
      approvalStatus: helper.approvalStatus,
      approvedAt: helper.approvedAt,
      ...(status === 'REJECTED' || status === 'SUSPENDED' ? { reason } : {}),
    }
  })
}

export async function listPendingHelpers() {
  return prisma.helperProfile.findMany({
    where: { approvalStatus: { in: ['PENDING', 'REJECTED'] } },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      city: true,
      yearsExperience: true,
      approvalStatus: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  })
}
