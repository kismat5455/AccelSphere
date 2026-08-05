import '@tanstack/react-start/server-only'
import { getPrismaClient } from '#/integrations/prisma/server'
import { learnerProfileSchema } from './schemas'
import type { LearnerProfileFormInput } from './schemas'

export async function getLearnerProfile(userId: string) {
  const profile = await getPrismaClient().learnerProfile.findUnique({
    where: { userId },
  })

  return profile ? learnerProfileSchema.parse(serializeProfile(profile)) : null
}

export async function saveLearnerProfile(
  userId: string,
  input: LearnerProfileFormInput,
) {
  const profile = await getPrismaClient().learnerProfile.upsert({
    where: { userId },
    create: { userId, ...input },
    update: { ...input, profileVersion: { increment: 1 } },
  })

  return learnerProfileSchema.parse(serializeProfile(profile))
}

function serializeProfile(profile: {
  userId: string
  displayName: string
  experienceSummary: string | null
  weeklyMinutes: number | null
  explanationPreference: string | null
  constraints: string | null
  profileVersion: number
  createdAt: Date
  updatedAt: Date
}) {
  return {
    ...profile,
    experienceSummary: profile.experienceSummary ?? undefined,
    weeklyMinutes: profile.weeklyMinutes ?? undefined,
    explanationPreference: profile.explanationPreference ?? undefined,
    constraints: profile.constraints ?? undefined,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  }
}
