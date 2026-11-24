import type { UserRole } from '@prisma/client'
import { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { AppError } from '../../lib/app-error.js'
import { prisma } from '../../lib/prisma.js'
import { createAccessToken, createRefreshToken, hashToken } from './auth.tokens.js'
import type { LoginInput, RegisterInput } from './auth.schemas.js'

interface AuthResult {
  accessToken: string
  refreshToken: string
  user: {
    id: string
    email: string
    role: UserRole
    status: string
  }
}

const publicUserSelect = {
  id: true,
  email: true,
  role: true,
  status: true,
} as const

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const passwordHash = await bcrypt.hash(input.password, 12)
  const refreshToken = createRefreshToken()
  const status = input.role === 'FAMILY' ? 'ACTIVE' : 'PENDING'

  try {
    const user = await prisma.user.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: input.role,
        status,
        ...(input.role === 'FAMILY'
          ? {
              familyProfile: {
                create: {
                  firstName: input.firstName,
                  lastName: input.lastName,
                  phone: input.phone,
                  ...(input.city ? { city: input.city } : {}),
                },
              },
            }
          : {
              helperProfile: {
                create: {
                  firstName: input.firstName,
                  lastName: input.lastName,
                  phone: input.phone,
                  ...(input.city ? { serviceArea: input.city } : {}),
                },
              },
            }),
        refreshTokens: {
          create: {
            tokenHash: refreshToken.tokenHash,
            expiresAt: refreshToken.expiresAt,
          },
        },
      },
      select: publicUserSelect,
    })

    return {
      accessToken: createAccessToken(user.id, user.role),
      refreshToken: refreshToken.token,
      user,
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_ALREADY_EXISTS')
    }
    throw error
  }
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const user = await prisma.user.findUnique({ where: { email: input.email } })
  const passwordIsValid = user ? await bcrypt.compare(input.password, user.passwordHash) : false

  if (!user || !passwordIsValid) {
    throw new AppError('Email or password is incorrect.', 401, 'INVALID_CREDENTIALS')
  }
  if (user.status === 'SUSPENDED') {
    throw new AppError('Email or password is incorrect.', 401, 'INVALID_CREDENTIALS')
  }

  const refreshToken = createRefreshToken()
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: refreshToken.tokenHash,
      expiresAt: refreshToken.expiresAt,
    },
  })

  return {
    accessToken: createAccessToken(user.id, user.role),
    refreshToken: refreshToken.token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    },
  }
}

export async function rotateRefreshToken(token: string): Promise<AuthResult> {
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: publicUserSelect } },
  })

  if (!storedToken || storedToken.expiresAt <= new Date()) {
    throw new AppError('Session is invalid or expired.', 401, 'INVALID_REFRESH_TOKEN')
  }
  if (storedToken.user.status === 'SUSPENDED') {
    throw new AppError('This account is suspended.', 403, 'ACCOUNT_SUSPENDED')
  }

  const nextRefreshToken = createRefreshToken()
  await prisma.$transaction([
    prisma.refreshToken.delete({ where: { id: storedToken.id } }),
    prisma.refreshToken.create({
      data: {
        userId: storedToken.userId,
        tokenHash: nextRefreshToken.tokenHash,
        expiresAt: nextRefreshToken.expiresAt,
      },
    }),
  ])

  return {
    accessToken: createAccessToken(storedToken.user.id, storedToken.user.role),
    refreshToken: nextRefreshToken.token,
    user: storedToken.user,
  }
}

export async function revokeRefreshToken(token: string): Promise<void> {
  await prisma.refreshToken.deleteMany({ where: { tokenHash: hashToken(token) } })
}
