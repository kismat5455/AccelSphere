import { diagnosticTurnOutputSchema } from './schemas'

export function createInitialDiagnosticTurn(goalTitle: string) {
  const title = goalTitle.trim() || 'this goal'

  return diagnosticTurnOutputSchema.parse({
    assistantMessage: `To find the best starting point for “${title},” what is the most advanced related task you can complete confidently today, and where do you start to get stuck?`,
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
    },
  })
}
