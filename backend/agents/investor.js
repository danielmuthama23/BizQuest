// investor.js
import { reason } from "../services/llmClient.js";
import { retrieve } from "../services/foundryIQ.js";

export const AGENT_NAME = "Investor Agent";

const STOCK_QUESTIONS = [
  "Why should I invest in this over the ten other decks I saw this week?",
  "Who are your real competitors, and why won't they just copy you?",
  "What's your moat once a bigger player notices you?",
  "Walk me through your revenue projections for the next 12 months.",
  "What happens to this business if your top customer churns tomorrow?",
];

export async function pitch(gameState, playerMessage) {
  const evidence = retrieve(playerMessage, { limit: 4 });

  const systemPersona = `You are the Investor Agent - a skeptical but fair venture capitalist evaluating
"${gameState.companyName}". Ask ONE pointed, specific question the player must defend with evidence.
Reference concrete numbers from the game state where relevant. Do not be gratuitously harsh, but
do not accept vague answers.`;

  const context = `Runway: ${gameState.runwayMonths} months. MRR: $${gameState.mrr}.
Reputation: ${gameState.reputation}/100. Player pitched: "${playerMessage}".
Evidence available on record: ${evidence.map((e) => e.content).join(" | ") || "none logged yet"}.`;

  const demoFallback = () => {
    const q = STOCK_QUESTIONS[Math.floor(Math.random() * STOCK_QUESTIONS.length)];
    const evidenceNote = evidence.length
      ? `I see you have some evidence on record — ${evidence[0].content.slice(0, 80)}... — but that's not enough on its own.`
      : `I don't see any customer or revenue evidence logged yet, which concerns me.`;
    return `${evidenceNote}\n\n${q}`;
  };

  const output = await reason(systemPersona, context, demoFallback);
  return { agent: AGENT_NAME, output };
}

// Alias so the orchestrator can dispatch to every routed agent module
// uniformly via `.think(gameState, playerMessage, extra)`, same as the
// other five specialist agents.
export const think = pitch;
