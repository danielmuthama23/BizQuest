// llmClient.js
// Thin wrapper around Azure AI Foundry / Azure OpenAI (GPT-5.5).
// If no credentials are configured, falls back to a deterministic
// "demo mode" so the whole simulator runs offline for judging/demos.

import OpenAI from "openai";

const hasAzureCreds =
  !!process.env.AZURE_OPENAI_ENDPOINT && !!process.env.AZURE_OPENAI_API_KEY;

let client = null;
if (hasAzureCreds) {
  client = new OpenAI({
    apiKey: process.env.AZURE_OPENAI_API_KEY,
    baseURL: `${process.env.AZURE_OPENAI_ENDPOINT}/openai/deployments/${process.env.AZURE_OPENAI_DEPLOYMENT}`,
    defaultQuery: { "api-version": process.env.AZURE_OPENAI_API_VERSION },
    defaultHeaders: { "api-key": process.env.AZURE_OPENAI_API_KEY },
  });
}

/**
 * reason() sends a system persona + user context to GPT-5.5 (live mode)
 * or produces a deterministic, context-aware canned response (demo mode).
 *
 * @param {string} systemPersona - the agent's role/persona prompt
 * @param {string} userContext - serialized game state + player input
 * @param {function} demoFallback - () => string, used when offline
 */
export async function reason(systemPersona, userContext, demoFallback) {
  if (!client) {
    return demoFallback();
  }

  try {
    const completion = await client.chat.completions.create({
      model: process.env.AZURE_OPENAI_DEPLOYMENT || "gpt-5.5",
      messages: [
        { role: "system", content: systemPersona },
        { role: "user", content: userContext },
      ],
      temperature: 0.7,
      max_tokens: 600,
    });
    return completion.choices?.[0]?.message?.content?.trim() || demoFallback();
  } catch (err) {
    console.warn("[llmClient] live call failed, falling back to demo mode:", err.message);
    return demoFallback();
  }
}

export const isLiveMode = hasAzureCreds;
