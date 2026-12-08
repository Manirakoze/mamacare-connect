import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient, type UserRole } from '@prisma/client'
import { z } from 'zod'

const prisma = new PrismaClient()

const serviceCategories = [
  {
    name: 'Light Housekeeping',
    slug: 'light-housekeeping',
    description: 'Light cleaning and household upkeep.',
  },
  {
    name: 'Meal Preparation',
    slug: 'meal-preparation',
    description: 'Preparing simple meals according to family instructions.',
  },
  {
    name: 'Laundry and Folding',
    slug: 'laundry-and-folding',
    description: 'Laundry, drying, folding and basic clothing organization.',
  },
  {
    name: 'Child Supervision',
    slug: 'child-supervision',
    description: 'Non-medical supervision and support for children.',
  },
  {
    name: 'Grocery Assistance',
    slug: 'grocery-assistance',
    description: 'Help preparing shopping lists and purchasing groceries.',
  },
  {
    name: 'New-Mother Companionship',
    slug: 'new-mother-companionship',
    description: 'Non-medical companionship and practical household support.',
  },
  {
    name: 'Household Organization',
    slug: 'household-organization',
    description: 'Organizing common household spaces.',
  },
  {
    name: 'Appointment Accompaniment',
    slug: 'appointment-accompaniment',
    description: 'Accompanying clients to scheduled appointments.',
  },
] as const

interface SeedUserOptions {
  role: UserRole
  emailVariable: string
  passwordVariable: string
  firstName: string
  lastName: string
}

const administratorSchema = z.object({
  ADMIN_FIRST_NAME: z.string().trim().min(1, 'ADMIN_FIRST_NAME is required.'),
  ADMIN_LAST_NAME: z.string().trim().min(1, 'ADMIN_LAST_NAME is required.'),
  ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email('ADMIN_EMAIL must be valid.')),
  ADMIN_PASSWORD: z.string().min(12, 'ADMIN_PASSWORD must contain at least 12 characters.'),
})

async function seedServiceCategories(): Promise<void> {
  for (const service of serviceCategories) {
    await prisma.service.upsert({
      where: { slug: service.slug },
      update: service,
      create: service,
    })
  }
}

async function seedOptionalUser(options: SeedUserOptions): Promise<boolean> {
  const email = process.env[options.emailVariable]?.trim().toLowerCase()
  const password = process.env[options.passwordVariable]

  if (!email && !password) return false
  if (!email || !password) {
    throw new Error(
      `${options.emailVariable} and ${options.passwordVariable} must both be provided.`,
    )
  }

  const passwordHash = await bcrypt.hash(password, 12)
  await prisma.user.upsert({
    where: { email },
    update: {
      firstName: options.firstName,
      lastName: options.lastName,
      passwordHash,
      role: options.role,
      status: 'ACTIVE',
    },
    create: {
      firstName: options.firstName,
      lastName: options.lastName,
      email,
      passwordHash,
      role: options.role,
      status: 'ACTIVE',
      ...(options.role === 'FAMILY'
        ? {
            familyProfile: {
              create: {
                firstName: options.firstName,
                lastName: options.lastName,
              },
            },
          }
        : options.role === 'HELPER'
          ? {
              helperProfile: {
                create: {
                  firstName: options.firstName,
                  lastName: options.lastName,
                  approvalStatus: 'PENDING',
                },
              },
            }
          : {}),
    },
  })

  return true
}

async function seedAdministrator(): Promise<void> {
  const parsed = administratorSchema.safeParse({
    ADMIN_FIRST_NAME: process.env.ADMIN_FIRST_NAME,
    ADMIN_LAST_NAME: process.env.ADMIN_LAST_NAME,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  })

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new Error(`Invalid administrator seed configuration: ${details}`)
  }

  const administrator = parsed.data
  const passwordHash = await bcrypt.hash(administrator.ADMIN_PASSWORD, 12)

  await prisma.user.upsert({
    where: { email: administrator.ADMIN_EMAIL },
    update: {
      firstName: administrator.ADMIN_FIRST_NAME,
      lastName: administrator.ADMIN_LAST_NAME,
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    create: {
      firstName: administrator.ADMIN_FIRST_NAME,
      lastName: administrator.ADMIN_LAST_NAME,
      email: administrator.ADMIN_EMAIL,
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  })
}

async function main(): Promise<void> {
  await seedServiceCategories()
  await seedAdministrator()

  const seededUsers = await Promise.all([
    seedOptionalUser({
      role: 'FAMILY',
      emailVariable: 'SEED_FAMILY_EMAIL',
      passwordVariable: 'SEED_FAMILY_PASSWORD',
      firstName: 'Seed',
      lastName: 'Family',
    }),
    seedOptionalUser({
      role: 'HELPER',
      emailVariable: 'SEED_HELPER_EMAIL',
      passwordVariable: 'SEED_HELPER_PASSWORD',
      firstName: 'Seed',
      lastName: 'Helper',
    }),
  ])

  console.log(`Seeded ${serviceCategories.length} service categories.`)
  console.log('Seeded or updated the administrator safely.')
  console.log(`Seeded or updated ${seededUsers.filter(Boolean).length} optional users.`)
}

void main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
