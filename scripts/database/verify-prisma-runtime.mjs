import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../src/generated/prisma/client.ts'
import { z } from 'zod'

const databaseUrl = z.url().parse(process.env.DATABASE_URL)
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
})

try {
  await prisma.$queryRaw`SELECT 1`
  console.log('Prisma runtime connection verified.')
} finally {
  await prisma.$disconnect()
}
