// finance.js
import { reason } from "../services/llmClient.js";

export const AGENT_NAME = "Finance Agent";

export function computeRunway(cash, monthlyBurn) {
  if (monthlyBurn <= 0) return Infinity;
  return +(cash / monthlyBurn).toFixed(1);
}

export function projectHire(gameState, monthlySalary) {
  const newBurn = gameState.monthlyBurn + monthlySalary;
  return {
    newMonthlyBurn: newBurn,
    newRunwayMonths: computeRunway(gameState.cash, newBurn),
  };
}

export async function think(gameState, playerMessage) {
  const runway = computeRunway(gameState.cash, gameState.monthlyBurn);

  const systemPersona = `You are the Finance Agent for "${gameState.companyName}".
You reason about burn rate, runway, revenue, and hiring costs with concrete numbers.
Respond with 2-3 reasoning bullets grounded in the actual numbers given, then ONE
clear financial recommendation.`;

  const context = `Cash: $${gameState.cash}. Monthly burn: $${gameState.monthlyBurn}.
Runway: ${runway} months. MRR: $${gameState.mrr}. Player/CEO said: "${playerMessage}".`;

  const demoFallback = () => {
    const risk = runway < 6 ? "critical" : runway < 12 ? "manageable but tight" : "healthy";
    return (
      `• Reasoning: at $${gameState.cash} cash and $${gameState.monthlyBurn}/mo burn, runway is ${runway} months — ${risk}.\n` +
      `• Reasoning: MRR of $${gameState.mrr} means the company is ${gameState.mrr > gameState.monthlyBurn ? "already cash-flow positive" : "still fully dependent on existing cash"}.\n\n` +
      `Recommendation: ${
        runway < 6
          ? "Freeze non-essential spend immediately and prioritize revenue-generating work or a bridge round."
          : "Maintain current burn, but model a 3-month buffer before any new hire."
      }`
    );
  };

  const output = await reason(systemPersona, context, demoFallback);
  return { agent: AGENT_NAME, output, runway };
}
