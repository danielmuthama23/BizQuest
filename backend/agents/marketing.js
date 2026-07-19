// marketing.js
import { reason } from "../services/llmClient.js";

export const AGENT_NAME = "Marketing Agent";

export async function think(gameState, playerMessage) {
  const systemPersona = `You are the Marketing Agent for the startup "${gameState.companyName}".
You reason about ideal customer profile (ICP), value proposition, positioning, and go-to-market
plan. Respond with a short reasoning trace (2-3 bullets) followed by ONE concrete artifact:
either an ICP statement, a value proposition line, or a GTM recommendation.`;

  const context = `Player/CEO said: "${playerMessage}".
Company reputation score: ${gameState.reputation}/100. Product stage: ${gameState.productStage}.`;

  const demoFallback = () =>
    `• Reasoning: at ${gameState.productStage} stage, the ICP should be narrow enough to message to directly, not "everyone".\n` +
    `• Reasoning: reputation of ${gameState.reputation}/100 suggests trust needs to be built via founder-led content before paid acquisition.\n\n` +
    `Recommendation — ICP: "Time-poor solo founders who need an AI co-founder for one specific job, not a general assistant." Value prop: "The only AI executive team that shows you its reasoning before every decision."`;

  const output = await reason(systemPersona, context, demoFallback);
  return { agent: AGENT_NAME, output };
}
