import '@tanstack/react-start/server-only'
import { getPrismaClient } from '#/integrations/prisma/server'
import { LearnerResourceNotFoundError } from '../common/server-errors'
import { learnerGoalSchema } from './schemas'
import type { LearnerGoalFormInput } from './schemas'
import { assertGoalTransition } from './transitions'

export async function listLearnerGoals(userId: string) {
  const goals = await getPrismaClient().learningGoal.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
  })

  return goals.map((goal) => learnerGoalSchema.parse(serializeGoal(goal)))
}

export async function createLearnerGoal(
  userId: string,
  input: LearnerGoalFormInput,
) {
  const goal = await getPrismaClient().learningGoal.create({
    data: {
      userId,
      ...input,
      targetDate: input.targetDate
        ? new Date(`${input.targetDate}T00:00:00Z`)
        : null,
    },
  })

  return learnerGoalSchema.parse(serializeGoal(goal))
}

export async function getLearnerGoal(userId: string, goalId: string) {
  const goal = await getPrismaClient().learningGoal.findFirst({
    where: { id: goalId, userId },
  })

  if (!goal) throw new LearnerResourceNotFoundError('Learning goal')
  return learnerGoalSchema.parse(serializeGoal(goal))
}

export async function updateLearnerGoal(
  userId: string,
  goalId: string,
  input: LearnerGoalFormInput,
) {
  await getLearnerGoal(userId, goalId)
  const goal = await getPrismaClient().learningGoal.update({
    where: { id: goalId },
    data: {
      ...input,
      targetDate: input.targetDate
        ? new Date(`${input.targetDate}T00:00:00Z`)
        : null,
      version: { increment: 1 },
    },
  })

  return learnerGoalSchema.parse(serializeGoal(goal))
}

export async function archiveLearnerGoal(userId: string, goalId: string) {
  const current = await getLearnerGoal(userId, goalId)
  if (current.status === 'ARCHIVED') return current
  assertGoalTransition(current.status, 'ARCHIVED')

  const goal = await getPrismaClient().learningGoal.update({
    where: { id: goalId },
    data: { status: 'ARCHIVED', version: { increment: 1 } },
  })

  return learnerGoalSchema.parse(serializeGoal(goal))
}

function serializeGoal(goal: {
  id: string
  originalStatement: string
  title: string
  successOutcome: string
  motivation: string | null
  targetDate: Date | null
  weeklyMinutes: number | null
  currentContext: string | null
  status: string
  version: number
  createdAt: Date
  updatedAt: Date
}) {
  return {
    ...goal,
    motivation: goal.motivation ?? undefined,
    targetDate: goal.targetDate?.toISOString().slice(0, 10),
    weeklyMinutes: goal.weeklyMinutes ?? undefined,
    currentContext: goal.currentContext ?? undefined,
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
  }
}
