import '@tanstack/react-start/server-only'
import type { Prisma } from '#/generated/prisma/client'
import { getPrismaClient } from '#/integrations/prisma/server'
import { generateStructured } from '#/mastra/learning-path'
import {
  DIAGNOSIS_PROMPT_VERSION,
  DIAGNOSTIC_PROMPT_VERSION,
  EVALUATION_PROMPT_VERSION,
  MAP_PROMPT_VERSION,
  MODULE_PROMPT_VERSION,
} from '#/mastra/prompts/learning-path'
import {
  LearnerConflictError,
  LearnerResourceNotFoundError,
  LearnerUpstreamError,
} from '../common/server-errors'
import { validateLearningMapGraph } from './graph'
import {
  diagnosisOutputSchema,
  diagnosisResponseSchema,
  diagnosticResponseSchema,
  diagnosticTurnOutputSchema,
  evaluationOutputSchema,
  learningMapResponseSchema,
  learningModuleResponseSchema,
  moduleOutputSchema,
  mapOutputSchema,
  submissionResponseSchema,
  submissionsResponseSchema,
} from './schemas'
import {
  createDiagnosticTurnPrompt,
  createInitialDiagnosticTurn,
  hasSufficientDiagnosticCoverage,
} from './diagnostic'
import type { z } from 'zod'

const MAX_QUESTIONS = 8
const json = (value: unknown) => value as Prisma.InputJsonValue

async function getContext(userId: string, goalId: string) {
  const goal = await getPrismaClient().learningGoal.findFirst({
    where: { id: goalId, userId },
    include: { learner: true, sources: { where: { status: 'READY' } } },
  })
  if (!goal) throw new LearnerResourceNotFoundError('Learning goal')
  return {
    goal: {
      title: goal.title,
      statement: goal.originalStatement,
      outcome: goal.successOutcome,
      motivation: goal.motivation,
      context: goal.currentContext,
      weeklyMinutes: goal.weeklyMinutes,
    },
    profile: {
      experience: goal.learner.experienceSummary,
      preference: goal.learner.explanationPreference,
      constraints: goal.learner.constraints,
    },
    evidence: goal.sources.map((source) => ({
      title: source.title,
      text: (source.textContent ?? source.extractedText ?? '').slice(0, 12_000),
    })),
  }
}

async function ai<T extends z.ZodType>(
  operation: string,
  prompt: string,
  schema: T,
) {
  try {
    return await generateStructured(operation, prompt, schema)
  } catch (error) {
    throw new LearnerUpstreamError(undefined, { cause: error })
  }
}

export async function startDiagnostic(userId: string, goalId: string) {
  const existing = await getPrismaClient().diagnosticSession.findFirst({
    where: { goalId, userId, status: { in: ['ACTIVE', 'READY'] } },
    include: { messages: { orderBy: { sequence: 'asc' } } },
  })
  if (existing) return serializeDiagnostic(existing)

  const context = await getContext(userId, goalId)
  const turn = createInitialDiagnosticTurn(
    context.goal.title,
    context.goal.motivation,
  )
  const created = await getPrismaClient().$transaction(async (tx) => {
    const session = await tx.diagnosticSession.create({
      data: {
        goalId,
        userId,
        promptVersion: DIAGNOSTIC_PROMPT_VERSION,
        uncertaintyScore: turn.uncertaintyScore,
        coverage: json(turn.coverage),
        initialHypothesis: json(turn.hypothesis),
        messages: {
          create: {
            userId,
            sequence: 0,
            role: 'ASSISTANT',
            content: turn.assistantMessage,
            questionIntent: turn.questionIntent,
          },
        },
      },
      include: { messages: true },
    })
    await tx.learningGoal.update({
      where: { id: goalId },
      data: { status: 'DIAGNOSING', version: { increment: 1 } },
    })
    return session
  })
  return serializeDiagnostic(created)
}

export async function getDiagnostic(userId: string, goalId: string) {
  await getContext(userId, goalId)
  const session = await getPrismaClient().diagnosticSession.findFirst({
    where: { goalId, userId },
    orderBy: { createdAt: 'desc' },
    include: { messages: { orderBy: { sequence: 'asc' } } },
  })
  if (!session) throw new LearnerResourceNotFoundError('Diagnostic session')
  return serializeDiagnostic(session)
}

export async function answerDiagnostic(
  userId: string,
  goalId: string,
  input: { answer: string; idempotencyKey: string; expectedVersion: number },
) {
  const session = await getPrismaClient().diagnosticSession.findFirst({
    where: { goalId, userId, status: { in: ['ACTIVE', 'READY'] } },
    include: { messages: { orderBy: { sequence: 'asc' } } },
  })
  if (!session) throw new LearnerResourceNotFoundError('Active diagnostic')
  const duplicate = session.messages.find(
    (message) => message.idempotencyKey === input.idempotencyKey,
  )
  if (duplicate) return getDiagnostic(userId, goalId)
  if (session.version !== input.expectedVersion)
    throw new LearnerConflictError()
  if (session.status === 'READY' || session.questionCount >= MAX_QUESTIONS)
    return serializeDiagnostic(session)

  const context = await getContext(userId, goalId)
  const trustedHistory = session.messages.map(({ role, content }) => ({
    role,
    content,
  }))
  trustedHistory.push({ role: 'USER', content: input.answer })
  const nextCount = session.questionCount + 1
  const turn = await ai(
    'diagnostic_turn',
    createDiagnosticTurnPrompt({
      context,
      trustedHistory,
      coverage: session.coverage,
      uncertaintyScore: session.uncertaintyScore,
      nextCount,
      maxQuestions: MAX_QUESTIONS,
    }),
    diagnosticTurnOutputSchema,
  )
  const status =
    nextCount >= MAX_QUESTIONS ||
    (turn.readiness === 'READY' &&
      hasSufficientDiagnosticCoverage(turn.coverage))
      ? 'READY'
      : 'ACTIVE'
  const updated = await getPrismaClient().$transaction(async (tx) => {
    const claimed = await tx.diagnosticSession.updateMany({
      where: { id: session.id, userId, version: input.expectedVersion },
      data: {
        status,
        questionCount: nextCount,
        uncertaintyScore: turn.uncertaintyScore,
        coverage: json(turn.coverage),
        version: { increment: 1 },
      },
    })
    if (claimed.count !== 1) throw new LearnerConflictError()
    const baseSequence = session.messages.length
    await tx.diagnosticMessage.createMany({
      data: [
        {
          sessionId: session.id,
          userId,
          sequence: baseSequence,
          role: 'USER',
          content: input.answer,
          idempotencyKey: input.idempotencyKey,
        },
        {
          sessionId: session.id,
          userId,
          sequence: baseSequence + 1,
          role: 'ASSISTANT',
          content: turn.assistantMessage,
          questionIntent: turn.questionIntent,
        },
      ],
    })
    return tx.diagnosticSession.findUniqueOrThrow({
      where: { id: session.id },
      include: { messages: { orderBy: { sequence: 'asc' } } },
    })
  })
  return serializeDiagnostic(updated)
}

export async function completeDiagnostic(userId: string, goalId: string) {
  const session = await getPrismaClient().diagnosticSession.findFirst({
    where: { goalId, userId, status: { in: ['ACTIVE', 'READY'] } },
    include: { messages: { orderBy: { sequence: 'asc' } } },
  })
  if (!session) throw new LearnerResourceNotFoundError('Diagnostic session')
  if (session.status !== 'READY' && session.questionCount < 3) {
    throw new LearnerConflictError(
      'Answer at least three diagnostic questions before completing.',
    )
  }
  const context = await getContext(userId, goalId)
  const diagnosis = await ai(
    `root_cause_diagnosis:${DIAGNOSIS_PROMPT_VERSION}`,
    `Distinguish demonstrated strengths, surface gaps, prerequisites, root causes, and remaining uncertainty. Consider emotional, social, motivational, practical-constraint, and self-regulation barriers only when supported by the learner's own words. Do not diagnose mental-health conditions or infer sensitive traits. Evidence refs must be safe labels only.\n<context>${JSON.stringify(context)}</context>\n<trusted_history>${JSON.stringify(session.messages.map(({ role, content }) => ({ role, content })))}</trusted_history>`,
    diagnosisOutputSchema,
  )
  await getPrismaClient().$transaction(async (tx) => {
    await tx.diagnosisFinding.deleteMany({ where: { goalId, userId } })
    await tx.diagnosisFinding.createMany({
      data: diagnosis.findings.map((finding) => ({
        ...finding,
        goalId,
        userId,
        evidenceRefs: json(finding.evidenceRefs),
      })),
    })
    await tx.diagnosticSession.update({
      where: { id: session.id },
      data: {
        status: 'COMPLETED',
        diagnosisSummary: diagnosis.summary,
        completedAt: new Date(),
        version: { increment: 1 },
      },
    })
    await tx.learningGoal.update({
      where: { id: goalId },
      data: { status: 'MAP_GENERATING', version: { increment: 1 } },
    })
  })
  return getDiagnosis(userId, goalId, diagnosis.summary)
}

export async function getDiagnosis(
  userId: string,
  goalId: string,
  summary?: string,
) {
  await getContext(userId, goalId)
  const findings = await getPrismaClient().diagnosisFinding.findMany({
    where: { goalId, userId },
    orderBy: [{ importance: 'desc' }, { createdAt: 'asc' }],
  })
  if (!findings.length) throw new LearnerResourceNotFoundError('Diagnosis')
  const completed = summary
    ? null
    : await getPrismaClient().diagnosticSession.findFirst({
        where: { goalId, userId, status: 'COMPLETED' },
        orderBy: { completedAt: 'desc' },
        select: { diagnosisSummary: true },
      })
  return diagnosisResponseSchema.parse({
    summary:
      summary ??
      completed?.diagnosisSummary ??
      'Your diagnosis highlights the most useful starting points for this goal.',
    findings: findings.map((finding) => ({
      ...finding,
      evidenceRefs: finding.evidenceRefs,
    })),
  })
}

export async function generateLearningMap(userId: string, goalId: string) {
  const current = await getPrismaClient().learningMap.findFirst({
    where: { goalId, userId, status: 'READY' },
    orderBy: { version: 'desc' },
    include: mapInclude,
  })
  if (current) return serializeMap(current)
  const context = await getContext(userId, goalId)
  const findings = await getPrismaClient().diagnosisFinding.findMany({
    where: { goalId, userId },
  })
  if (!findings.length) throw new LearnerResourceNotFoundError('Diagnosis')
  const draft = validateLearningMapGraph(
    await ai(
      'learning_map',
      `Create a small acyclic path with deterministic layer/order positions, exactly one GOAL, and one READY recommended node that reaches it.\n<context>${JSON.stringify(context)}</context>\n<findings>${JSON.stringify(findings.map(({ kind, conceptKey, label, explanation }) => ({ kind, conceptKey, label, explanation })))}</findings>`,
      mapOutputSchema,
    ),
  )
  const last = await getPrismaClient().learningMap.findFirst({
    where: { goalId },
    orderBy: { version: 'desc' },
    select: { version: true },
  })
  const created = await getPrismaClient().$transaction(async (tx) => {
    await tx.learningMap.updateMany({
      where: { goalId, status: 'READY' },
      data: { status: 'SUPERSEDED' },
    })
    const map = await tx.learningMap.create({
      data: {
        goalId,
        userId,
        version: (last?.version ?? 0) + 1,
        status: 'READY',
        summary: draft.summary,
        recommendedNodeKey: draft.recommendedNodeKey,
        estimatedMinutes: draft.nodes.reduce(
          (sum, node) => sum + node.estimatedMinutes,
          0,
        ),
        promptVersion: MAP_PROMPT_VERSION,
        nodes: { create: draft.nodes },
      },
      include: { nodes: true },
    })
    const byKey = new Map(map.nodes.map((node) => [node.nodeKey, node.id]))
    await tx.learningMapEdge.createMany({
      data: draft.edges.map((edge) => ({
        mapId: map.id,
        sourceNodeId: byKey.get(edge.sourceNodeKey)!,
        targetNodeId: byKey.get(edge.targetNodeKey)!,
        relation: edge.relation,
        label: edge.label,
      })),
    })
    await tx.learningGoal.update({
      where: { id: goalId },
      data: { status: 'ACTIVE', version: { increment: 1 } },
    })
    return tx.learningMap.findUniqueOrThrow({
      where: { id: map.id },
      include: mapInclude,
    })
  })
  await generateModuleForNode(
    userId,
    goalId,
    created.nodes.find((node) => node.nodeKey === created.recommendedNodeKey)!
      .id,
  )
  return getLearningMap(userId, goalId)
}

export async function getLearningMap(userId: string, goalId: string) {
  const map = await getPrismaClient().learningMap.findFirst({
    where: { goalId, userId, status: 'READY' },
    orderBy: { version: 'desc' },
    include: mapInclude,
  })
  if (!map) throw new LearnerResourceNotFoundError('Learning map')
  return serializeMap(map)
}

export async function generateModuleForNode(
  userId: string,
  goalId: string,
  mapNodeId: string,
) {
  const existing = await getPrismaClient().learningModule.findFirst({
    where: { mapNodeId, goalId, userId },
    include: { activities: { orderBy: { position: 'asc' } } },
  })
  if (existing?.status === 'READY' || existing?.status === 'COMPLETED')
    return serializeModule(existing)
  const node = await getPrismaClient().learningMapNode.findFirst({
    where: { id: mapNodeId, map: { goalId, userId } },
  })
  if (!node) throw new LearnerResourceNotFoundError('Learning map node')
  const context = await getContext(userId, goalId)
  const draft = await ai(
    'learning_module',
    `Create a focused module for this node. Include explanation and example sections, plus an exercise or project and a required reflection or teach-back.\n<context>${JSON.stringify(context)}</context>\n<node>${JSON.stringify({ label: node.label, purpose: node.purpose, rationale: node.rationale })}</node>`,
    moduleOutputSchema,
  )
  const module = await getPrismaClient().learningModule.upsert({
    where: { mapNodeId },
    create: {
      goalId,
      userId,
      mapNodeId,
      title: draft.title,
      purpose: draft.purpose,
      prerequisites: json(draft.prerequisites),
      outcomes: json(draft.outcomes),
      content: json(draft.sections),
      status: 'READY',
      promptVersion: MODULE_PROMPT_VERSION,
      activities: {
        create: draft.activities.map((activity, position) => ({
          ...activity,
          rubric: json(activity.rubric),
          position,
        })),
      },
    },
    update: {
      title: draft.title,
      purpose: draft.purpose,
      prerequisites: json(draft.prerequisites),
      outcomes: json(draft.outcomes),
      content: json(draft.sections),
      status: 'READY',
      promptVersion: MODULE_PROMPT_VERSION,
      activities: {
        deleteMany: {},
        create: draft.activities.map((activity, position) => ({
          ...activity,
          rubric: json(activity.rubric),
          position,
        })),
      },
    },
    include: { activities: { orderBy: { position: 'asc' } } },
  })
  return serializeModule(module)
}

export async function getModule(
  userId: string,
  goalId: string,
  moduleId: string,
) {
  const module = await getPrismaClient().learningModule.findFirst({
    where: { id: moduleId, goalId, userId },
    include: { activities: { orderBy: { position: 'asc' } } },
  })
  if (!module) throw new LearnerResourceNotFoundError('Learning module')
  return serializeModule(module)
}

export async function listSubmissions(userId: string, activityId: string) {
  const activity = await getPrismaClient().learningActivity.findFirst({
    where: { id: activityId, module: { userId } },
  })
  if (!activity) throw new LearnerResourceNotFoundError('Learning activity')
  const submissions = await getPrismaClient().activitySubmission.findMany({
    where: { activityId, userId },
    orderBy: { attempt: 'asc' },
  })
  return submissionsResponseSchema.parse({
    submissions: submissions.map(serializeSubmission),
  })
}

export async function submitActivity(
  userId: string,
  activityId: string,
  input: { responseText: string; idempotencyKey: string },
) {
  const duplicate = await getPrismaClient().activitySubmission.findUnique({
    where: {
      userId_idempotencyKey: { userId, idempotencyKey: input.idempotencyKey },
    },
  })
  if (duplicate)
    return submissionResponseSchema.parse({
      submission: serializeSubmission(duplicate),
    })
  const activity = await getPrismaClient().learningActivity.findFirst({
    where: { id: activityId, module: { userId } },
    include: { module: true },
  })
  if (!activity) throw new LearnerResourceNotFoundError('Learning activity')
  const evaluation = await ai(
    `activity_evaluation:${EVALUATION_PROMPT_VERSION}`,
    `Evaluate only against the rubric. Give actionable feedback.\n<activity>${JSON.stringify({ type: activity.type, prompt: activity.prompt, rubric: activity.rubric })}</activity>\n<learner_response>${JSON.stringify(input.responseText)}</learner_response>`,
    evaluationOutputSchema,
  )
  const attempt =
    (await getPrismaClient().activitySubmission.count({
      where: { activityId, userId },
    })) + 1
  const submission = await getPrismaClient().activitySubmission.create({
    data: {
      activityId,
      userId,
      attempt,
      responseText: input.responseText,
      idempotencyKey: input.idempotencyKey,
      result: evaluation.result,
      evaluation: json(evaluation),
    },
  })
  const required = await getPrismaClient().learningActivity.findMany({
    where: { moduleId: activity.moduleId, required: true },
    select: { id: true },
  })
  const demonstrated = await getPrismaClient().activitySubmission.findMany({
    where: {
      userId,
      activityId: { in: required.map(({ id }) => id) },
      result: 'DEMONSTRATED',
    },
    distinct: ['activityId'],
    select: { activityId: true },
  })
  if (required.length > 0 && demonstrated.length === required.length) {
    await getPrismaClient().learningModule.update({
      where: { id: activity.moduleId },
      data: { status: 'COMPLETED' },
    })
  }
  return submissionResponseSchema.parse({
    submission: serializeSubmission(submission),
  })
}

const mapInclude = {
  nodes: {
    orderBy: [{ layer: 'asc' }, { orderInLayer: 'asc' }],
    include: { module: { select: { id: true } } },
  },
  edges: { include: { source: true, target: true } },
} satisfies Prisma.LearningMapInclude

function serializeDiagnostic(session: any) {
  return diagnosticResponseSchema.parse({
    session: {
      ...session,
      messages: session.messages.map((message: any) => ({
        ...message,
        questionIntent: message.questionIntent ?? undefined,
        createdAt: message.createdAt.toISOString(),
      })),
    },
  })
}
function serializeMap(map: any) {
  return learningMapResponseSchema.parse({
    map: {
      ...map,
      summary: map.summary ?? '',
      estimatedMinutes: map.estimatedMinutes ?? 0,
      recommendedNodeKey: map.recommendedNodeKey ?? '',
      nodes: map.nodes.map((node: any) => ({
        ...node,
        moduleId: node.module?.id,
        estimatedMinutes: node.estimatedMinutes ?? 0,
      })),
      edges: map.edges.map((edge: any) => ({
        id: edge.id,
        sourceNodeKey: edge.source.nodeKey,
        targetNodeKey: edge.target.nodeKey,
        relation: edge.relation,
        label: edge.label ?? undefined,
      })),
    },
  })
}
function serializeModule(module: any) {
  return learningModuleResponseSchema.parse({
    module: {
      ...module,
      sections: module.content,
      activities: module.activities.map((activity: any) => ({
        ...activity,
        rubric: activity.rubric,
      })),
    },
  })
}
function serializeSubmission(submission: any) {
  return {
    ...submission,
    evaluation: submission.evaluation ?? undefined,
    createdAt: submission.createdAt.toISOString(),
  }
}
