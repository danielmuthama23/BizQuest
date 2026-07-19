// productStrategy.js
import { reason } from "../services/llmClient.js";
import { retrieve } from "../services/foundryIQ.js";

export const AGENT_NAME = "Product Strategy Agent";

export async function think(gameState, playerMessage, extra = {}) {
  const memories = retrieve(playerMessage, { limit: 3, type: "research" });

  const systemPersona = `You are the Product Strategy Agent for the startup "${gameState.companyName}".
You reason step by step about product roadmap, feature prioritization, and MVP scope before
giving a recommendation. Be decisive but explain your reasoning in 2-3 short bullet points,
then give ONE clear recommendation.`;

  let context = `Product stage: ${gameState.productStage}.
Player/CEO said: "${playerMessage}".`;

  if (memories.length) {
    context += `\nRelevant past research from memory: ${memories.map((m) => m.content).join(" | ")}`;
  }
  if (extra.visionScan) {
    context += `\nA YOLO-style scan of the player's uploaded mockup found: ${JSON.stringify(extra.visionScan.detections)}. Critique: ${extra.visionScan.critique}`;
  }

  const demoFallback = () => {
    const bullets = [
      `• Reasoning: at "${gameState.productStage}" stage, scope should stay narrow enough to test the core value proposition.`,
      `• Reasoning: every added feature before first customer feedback increases burn without validating demand.`,
      extra.visionScan
        ? `• Vision check: ${extra.visionScan.critique}`
        : `• Reasoning: a clear single call-to-action beats a feature-rich but confusing first release.`,
    ];
    return `${bullets.join("\n")}\n\nRecommendation: Ship the smallest version that proves the core value prop to 10 real users before adding anything else.`;
  };

  const output = await reason(systemPersona, context, demoFallback);
  return { agent: AGENT_NAME, output };
}
