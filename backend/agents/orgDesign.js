// orgDesign.js
import { reason } from "../services/llmClient.js";

export const AGENT_NAME = "Organization Design Agent";

/**
 * Build a Mermaid flowchart definition from the game state's orgChart map:
 * { "CEO": ["CTO", "CMO"], "CTO": ["Engineer 1"], ... }
 */
export function toMermaid(orgChart) {
  const lines = ["graph TD"];
  for (const [manager, reports] of Object.entries(orgChart)) {
    const managerId = manager.replace(/\s+/g, "_");
    if (!reports || reports.length === 0) {
      lines.push(`  ${managerId}["${manager}"]`);
      continue;
    }
    for (const report of reports) {
      const reportId = report.replace(/\s+/g, "_");
      lines.push(`  ${managerId}["${manager}"] --> ${reportId}["${report}"]`);
    }
  }
  return lines.join("\n");
}

export async function think(gameState, playerMessage) {
  const systemPersona = `You are the Organization Design Agent for "${gameState.companyName}".
You reason about internal structure, reporting lines, and hiring order. Respond with 2-3
reasoning bullets, then ONE recommended next hire or structure change, phrased simply.`;

  const context = `Current org chart: ${JSON.stringify(gameState.orgChart)}.
Headcount: ${gameState.headcount}. Player/CEO said: "${playerMessage}".`;

  const demoFallback = () =>
    `• Reasoning: with headcount at ${gameState.headcount}, the highest-leverage hire is usually someone who removes the founder's single biggest bottleneck.\n` +
    `• Reasoning: a flat structure works below ~8 people; adding a manager layer too early slows decisions down.\n\n` +
    `Recommendation: Hire a hands-on generalist (product+engineering) before any management layer.`;

  const output = await reason(systemPersona, context, demoFallback);
  return { agent: AGENT_NAME, output, mermaid: toMermaid(gameState.orgChart) };
}
