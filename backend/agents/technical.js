// technical.js
import { reason } from "../services/llmClient.js";

export const AGENT_NAME = "Technical Architecture Agent";

const REFERENCE_ARCHITECTURE = `graph LR
  Client["Web/Mobile Client"] --> Gateway["API Gateway"]
  Gateway --> Auth["Auth Service"]
  Gateway --> App["Application API"]
  App --> DB[("Database")]
  App --> Queue["Message Queue"]
  Queue --> Worker["Background Workers"]
  App --> Cache[("Cache")]
  App --> Foundry["Azure AI Foundry Agents"]
  Foundry --> Memory[("Foundry IQ Memory")]`;

export async function think(gameState, playerMessage) {
  const systemPersona = `You are the Technical Architecture Agent for "${gameState.companyName}".
You reason about cloud architecture, APIs, databases, and security trade-offs at the
current product stage. Respond with 2-3 reasoning bullets, then ONE concrete architecture
recommendation appropriate for the company's size (avoid over-engineering for an early stage).`;

  const context = `Product stage: ${gameState.productStage}. Headcount: ${gameState.headcount}.
Player/CEO said: "${playerMessage}".`;

  const demoFallback = () =>
    `• Reasoning: at "${gameState.productStage}" stage with ${gameState.headcount} people, a monolith on managed infrastructure beats microservices — fewer moving parts to operate.\n` +
    `• Reasoning: security basics (auth, secrets management, backups) matter more right now than horizontal scalability.\n\n` +
    `Recommendation: Ship a single well-structured service on managed cloud infra (e.g. Azure App Service + managed Postgres) and revisit microservices only past significant scale.`;

  const output = await reason(systemPersona, context, demoFallback);
  return { agent: AGENT_NAME, output, mermaid: REFERENCE_ARCHITECTURE };
}
