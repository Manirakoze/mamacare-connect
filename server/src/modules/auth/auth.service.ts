import { Prisma } from '@prisma/client'
 import { AppError } from '../../lib/app-error.js'
 import { prisma } from '../../lib/prisma.js'
 import type { LoginInput, RegisterInput } from './auth.schemas.js'
 import type { AuthResult, AuthUser, CurrentUserResult } from './auth.types.js'
 import {
   createAccessToken,
   createRefreshToken,
   hashPassword,
   hashToken,
   verifyPassword,
 } from './auth.utils.js'
 
 const publicUserSelect = {
   id: true,
   firstName: true,
   lastName: true,
   email: true,
   role: true,
   status: true,
 } as const
 
 export async function registerUser(input: RegisterInput): Promise<AuthResult> {
   const passwordHash = await hashPassword(input.password)
   const refreshToken = createRefreshToken()
 
   try {
     const user = await prisma.$transaction(async (tx) =>
       tx.user.create({
         data: {
           firstName: input.firstName,
           lastName: input.lastName,
           email: input.email,
           ...(input.phone !== undefined ? { phone: input.phone } : {}),
           passwordHash,
           role: input.role,
           status: 'ACTIVE',
           ...(input.role === 'FAMILY'
             ? {
                 familyProfile: {
                   create: {
                     firstName: input.firstName,
                     lastName: input.lastName,
                     ...(input.phone !== undefined ? { phone: input.phone } : {}),
                   },
                 },
               }
             : {
                 helperProfile: {
                   create: {
                     firstName: input.firstName,
                     lastName: input.lastName,
                     ...(input.phone !== undefined ? { phone: input.phone } : {}),
                     approvalStatus: 'PENDING',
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
       }),
     )
 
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
   const passwordIsValid = user ? await verifyPassword(input.password, user.passwordHash) : false
 
   if (!user || !passwordIsValid || user.status === 'SUSPENDED') {
     throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS')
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
     user: toSafeUser(user),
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
     throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS')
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
 
 export async function getCurrentUser(userId: string): Promise<CurrentUserResult> {
   const user = await prisma.user.findUnique({
     where: { id: userId },
     select: {
       ...publicUserSelect,
       phone: true,
       familyProfile: { select: { id: true, city: true, postalCode: true } },
       helperProfile: { select: { id: true, city: true, approvalStatus: true } },
     },
   })
 
   if (!user) {
     throw new AppError('Authenticated user no longer exists.', 401, 'INVALID_ACCESS_TOKEN')
   }
 
   return {
     ...toSafeUser(user),
     phone: user.phone,
     profile: user.familyProfile
       ? { kind: 'FAMILY', ...user.familyProfile }
       : user.helperProfile
         ? { kind: 'HELPER', ...user.helperProfile }
         : null,
   }
 }
 
 function toSafeUser(user: Pick<AuthUser, keyof AuthUser>): AuthUser {
   return {
     id: user.id,
     firstName: user.firstName,
     lastName: user.lastName,
     email: user.email,
     role: user.role,
     status: user.status,
   }
 }
