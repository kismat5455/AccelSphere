import { Mastra } from '@mastra/core/mastra'
import { learningNavigatorAgent } from './agents/learning-navigator-agent'

export const mastra = new Mastra({
  agents: { learningNavigatorAgent },
})

export { learningNavigatorAgent }
