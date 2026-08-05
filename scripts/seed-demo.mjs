import { PrismaPg } from '@prisma/adapter-pg'
import { z } from 'zod'
import { PrismaClient } from '../src/generated/prisma/client.ts'

const seedEnvResult = z
  .object({
    databaseUrl: z.url(),
    userId: z.uuid(),
  })
  .safeParse({
    databaseUrl: process.env.DATABASE_URL,
    userId: process.env.DEMO_USER_ID,
  })

if (!seedEnvResult.success) {
  throw new Error(
    'Demo seed configuration is incomplete. Set DEMO_USER_ID in .env.local to the UUID of an existing Supabase Auth user, then run npm run demo:seed again.',
    { cause: seedEnvResult.error },
  )
}

const { databaseUrl, userId } = seedEnvResult.data

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
})
const fixtures = [
  {
    title: 'Calculus readiness',
    originalStatement:
      'I want to understand introductory calculus, but algebra still slows me down.',
    successOutcome:
      'Explain derivatives and solve representative derivative problems without relying on copied steps.',
    currentContext:
      'I remember basic equations but struggle with functions, exponents, and rearranging expressions.',
    sourceTitle: 'Current calculus notes',
    textContent:
      'I understand slope on a straight line. Function notation and simplifying expressions are confusing. I have seen limits but cannot explain them yet.',
  },
  {
    title: 'Backend engineering path',
    originalStatement:
      'I want to become capable of building reliable backend services.',
    successOutcome:
      'Design, implement, test, and deploy a small authenticated API with a relational database.',
    currentContext:
      'I can write JavaScript and basic React but have not designed a database or production API.',
    sourceTitle: 'Current engineering experience',
    textContent:
      'Comfortable with JavaScript functions, npm, Git, and HTTP basics. New to SQL constraints, authentication sessions, API validation, and deployment observability.',
  },
]

try {
  await prisma.learnerProfile.upsert({
    where: { userId },
    create: {
      userId,
      displayName: 'Demo Learner',
      experienceSummary: 'A motivated self-directed learner.',
      weeklyMinutes: 240,
      explanationPreference:
        'Concrete examples followed by concise explanations.',
    },
    update: {},
  })

  for (const fixture of fixtures) {
    let goal = await prisma.learningGoal.findFirst({
      where: { userId, title: fixture.title },
    })
    goal ??= await prisma.learningGoal.create({
      data: {
        userId,
        title: fixture.title,
        originalStatement: fixture.originalStatement,
        successOutcome: fixture.successOutcome,
        currentContext: fixture.currentContext,
        weeklyMinutes: 240,
        status: 'CONTEXT_GATHERING',
      },
    })
    const existing = await prisma.learningSource.findFirst({
      where: { goalId: goal.id, title: fixture.sourceTitle },
    })
    if (!existing)
      await prisma.learningSource.create({
        data: {
          goalId: goal.id,
          userId,
          kind: 'TEXT',
          status: 'READY',
          title: fixture.sourceTitle,
          textContent: fixture.textContent,
          processedAt: new Date(),
        },
      })
  }
} finally {
  await prisma.$disconnect()
}

console.log('Demo learner fixtures are ready.')
