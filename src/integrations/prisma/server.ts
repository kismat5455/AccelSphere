import '@tanstack/react-start/server-only'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '#/generated/prisma/client'
import { envServer, hasPrismaConfig } from '#/lib/env.server'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export function getPrismaClient() {
  if (!hasPrismaConfig()) {
    throw new Error('Prisma is not configured. Set DATABASE_URL.')
  }

  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      adapter: new PrismaPg({
        connectionString: envServer.DATABASE_URL as string,
      }),
    })
  }

  return globalForPrisma.prisma
}
