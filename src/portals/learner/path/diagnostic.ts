import { diagnosticTurnOutputSchema } from './schemas'

type DiagnosticCoverage = typeof diagnosticTurnOutputSchema._output.coverage

const requiredCoverage = [
  'currentAbility',
  'prerequisites',
  'misconceptions',
  'constraints',
  'emotionalBarriers',
  'socialBarriers',
  'motivationalBarriers',
  'selfRegulationBarriers',
] as const satisfies ReadonlyArray<keyof DiagnosticCoverage>

export function hasSufficientDiagnosticCoverage(coverage: DiagnosticCoverage) {
  return requiredCoverage.every((dimension) => coverage[dimension])
}

export function createDiagnosticTurnPrompt(input: {
  context: unknown
  trustedHistory: ReadonlyArray<{ role: string; content: string }>
  coverage: unknown
  uncertaintyScore: number
  nextCount: number
  maxQuestions: number
}) {
  return `Conduct an adaptive learning diagnostic that establishes demonstrated ability and checks whether non-skill barriers are affecting progress.

Question rules:
- Ask exactly one concise, open-ended question when readiness is CONTINUE.
- assistantMessage must be one short paragraph of at most 400 characters containing only brief personalized context and that one question. It must end with the question mark.
- During questioning, do not summarize findings, diagnose the learner, recommend actions, teach the topic, list next steps, or present a plan. Those belong to later stages.
- Personalize it to the learner's goal, stated motivation, profile, and latest answer.
- Do not repeat a question already answered. Prefer behavior-based wording such as what tends to happen in a specific situation.
- Do not assume a barrier exists or lead the learner toward one. Distinguish lack of knowledge from difficulty acting on knowledge.

Coverage rules:
- Assess current ability, prerequisites, misconceptions, and practical constraints.
- Also screen for emotional barriers (such as confidence, anxiety, or fear of failure), social barriers (such as support, belonging, or external pressure), motivational barriers (such as personal value, interest, or competing priorities), and self-regulation barriers (such as avoidance, consistency, focus, or recovery after setbacks).
- Mark a coverage dimension true only when the trusted context or conversation contains enough direct evidence to assess it. A barrier can be covered and found absent.
- Do not mark READY before every coverage dimension is assessed, unless the question limit is reached.
- Never make a mental-health diagnosis or infer sensitive personal traits. Describe only learner-reported patterns and uncertainty.

This is answer ${input.nextCount} of at most ${input.maxQuestions}. At the limit, mark READY and use assistantMessage as a concise transition instead of asking another question.
<context>${JSON.stringify(input.context)}</context>
<diagnostic_state>${JSON.stringify({ coverage: input.coverage, uncertaintyScore: input.uncertaintyScore })}</diagnostic_state>
<trusted_history>${JSON.stringify(input.trustedHistory)}</trusted_history>`
}

export function createInitialDiagnosticTurn(
  goalTitle: string,
  statedMotivation?: string | null,
) {
  const title = goalTitle.trim() || 'this goal'
  const fullMotivation = statedMotivation?.trim()
  const motivation = fullMotivation
    ? `${fullMotivation.slice(0, 120)}${fullMotivation.length > 120 ? '…' : ''}`
    : undefined
  const personalizedContext = motivation
    ? `You said this matters because “${motivation}” `
    : ''

  return diagnosticTurnOutputSchema.parse({
    assistantMessage: `${personalizedContext}To find the best starting point for “${title},” what is the most advanced related task you can complete confidently today, and where do you start to get stuck?`,
    questionIntent:
      'Establish the learner’s current ability and first uncertainty.',
    readiness: 'CONTINUE',
    uncertaintyScore: 100,
    hypothesis: {
      likelyStrengths: [],
      likelyGaps: [],
      unknowns: ['Current demonstrated ability', 'First point of difficulty'],
    },
    coverage: {
      currentAbility: false,
      prerequisites: false,
      misconceptions: false,
      constraints: false,
      emotionalBarriers: false,
      socialBarriers: false,
      motivationalBarriers: false,
      selfRegulationBarriers: false,
    },
  })
}
