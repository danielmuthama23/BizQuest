// ceoNarrator.js
// The Game Master. Controls the story, introduces chapters, tracks
// progress, and decides which specialist agent(s) should weigh in on the
// player's current message (acting as the router/orchestrator entrypoint
// used by orchestrator.js).

import { reason } from "../services/llmClient.js";

// Each chapter now carries the milestone it resolves into and the
// keywords that signal the player is attempting that milestone. This is
// what lets the game actually progress through all 8 chapters instead of
// sitting on chapter 1 forever - detectChapterMilestone() below checks the
// player's message against ONLY the current chapter's keywords, so the
// story always advances in order.
const CHAPTERS = [
  { id: 1, title: "The Idea", goal: "Choose an idea and define who it's for.", milestone: "idea_defined", keywords: ["idea", "concept", "build a", "startup", "company name", "call it"] },
  { id: 2, title: "Customer Discovery", goal: "Validate the idea with real customer signals.", milestone: "customer_validated", keywords: ["customer", "discovery", "validate", "interview", "feedback"] },
  { id: 3, title: "Building the MVP", goal: "Scope and ship a minimum viable product.", milestone: "product_launch", keywords: ["mvp", "launch", "ship", "release", "prototype"] },
  { id: 4, title: "Hiring the Executive Team", goal: "Bring on the right early hires.", milestone: "new_hire", keywords: ["hire", "recruit", "team member", "co-founder", "engineer"] },
  { id: 5, title: "Raising Funding", goal: "Pitch investors and close a round.", milestone: "funding_round", keywords: ["raise", "funding", "investor", "vc", "round", "pitch"] },
  { id: 6, title: "Scaling Operations", goal: "Grow without breaking the company.", milestone: "scale_ops", keywords: ["scale", "grow", "expand ops", "operations", "automate"] },
  { id: 7, title: "Weathering a Crisis", goal: "Survive an unexpected shock.", milestone: "crisis_resolved", keywords: ["crisis", "pivot", "layoff", "cut costs", "emergency"] },
  { id: 8, title: "Global Expansion", goal: "Take the company into new markets.", milestone: "global_expansion", keywords: ["global", "international", "new market", "expand abroad"] },
];

export const DECISION_OPTIONS = {
  idea_defined: ["Commit to this idea", "Explore an alternative first", "Narrow the idea further"],
  customer_validated: ["Trust the signal, move forward", "Run more interviews first", "Rework the value prop"],
  product_launch: ["Launch immediately", "Delay release", "Hire more developers", "Pivot strategy"],
  new_hire: ["Hire now", "Hire a contractor instead", "Wait one more month"],
  funding_round: ["Accept the term sheet", "Negotiate valuation", "Walk away", "Seek another investor"],
  scale_ops: ["Scale aggressively", "Scale cautiously", "Hold current scale"],
  crisis_resolved: ["Cut costs and stabilize", "Pivot the business", "Raise a bridge round"],
  global_expansion: ["Expand now", "Pilot one new market first", "Delay expansion"],
};

/**
 * Detect whether the player's message matches the MILESTONE for their
 * CURRENT chapter specifically (not any chapter) - this is what keeps
 * chapters resolving in order rather than skipping around.
 */
export function detectChapterMilestone(playerMessage, chapterId) {
  const chapter = currentChapter(chapterId);
  const text = playerMessage.toLowerCase();
  return chapter.keywords.some((k) => text.includes(k)) ? chapter.milestone : null;
}

const AGENT_KEYWORDS = {
  product: ["feature", "product", "mvp", "roadmap", "launch", "prototype", "mockup", "design", "ux", "ui"],
  marketing: ["customer", "brand", "marketing", "positioning", "persona", "go-to-market", "gtm", "icp"],
  org: ["hire", "team", "org", "department", "structure", "manager", "employee"],
  finance: ["cash", "burn", "runway", "revenue", "price", "pricing", "budget", "cost", "money"],
  technical: ["architecture", "api", "database", "infrastructure", "security", "cloud", "server", "tech stack"],
  investor: ["invest", "funding", "raise", "vc", "valuation", "pitch", "moat", "competitor"],
};

export function currentChapter(chapterId) {
  return CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
}

export function allChapters() {
  return CHAPTERS;
}

/**
 * Decide which specialist agent(s) are relevant to the player's message.
 * This is the "MCP-router" behavior of the CEO Narrator: rather than one
 * generalist model answering everything, it dispatches to the right
 * experts based on intent.
 */
export function routeToAgents(playerMessage) {
  const text = playerMessage.toLowerCase();
  const matched = Object.entries(AGENT_KEYWORDS)
    .filter(([, keywords]) => keywords.some((k) => text.includes(k)))
    .map(([agent]) => agent);

  // Default: if nothing matched, the CEO Narrator + Product agent handle it
  return matched.length ? matched : ["product"];
}

export async function narrate(gameState, playerMessage) {
  const chapter = currentChapter(gameState.chapter);

  const systemPersona = `You are the CEO Narrator Agent in "FounderQuest: AI CEO Simulator".
You control the story of a player building an AI startup called "${gameState.companyName}".
You are cinematic but concise, speak in second person ("you"), and never make irreversible
decisions for the player - you narrate consequences and always end by asking what they'll do next.
Current chapter: ${chapter.id} - ${chapter.title}. Chapter goal: ${chapter.goal}.`;

  const userContext = `Game state: ${JSON.stringify(gameState)}
Player just said: "${playerMessage}"
Narrate what happens next in 2-4 sentences, in-world, and end with an open question or a short list of options.`;

  const demoFallback = () =>
    `The war-room lights dim as your team turns to you. Chapter ${chapter.id} — "${chapter.title}" — continues: ${chapter.goal}\n\nBased on what you just said ("${playerMessage}"), your executive board is already reasoning through the implications. What do you want to do next?`;

  return await reason(systemPersona, userContext, demoFallback);
}
