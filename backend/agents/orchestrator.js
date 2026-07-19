// orchestrator.js
// Central coordination point. Mirrors the AI Workflow diagram in the
// project brief:
//
//   Player -> CEO Narrator (router) -> Executive Agents (in parallel)
//          -> Foundry IQ memory (grounding + write-back)
//          -> Narrated story + agent recommendations
//          -> Human decision (surfaced separately via /decision endpoint)
//          -> Memory updated

import * as ceoNarrator from "./ceoNarrator.js";
import * as productStrategy from "./productStrategy.js";
import * as marketing from "./marketing.js";
import * as orgDesign from "./orgDesign.js";
import * as finance from "./finance.js";
import * as technical from "./technical.js";
import * as investor from "./investor.js";
import { remember } from "../services/foundryIQ.js";
import * as hedera from "../services/hederaService.js";

const AGENT_MODULES = {
  product: productStrategy,
  marketing: marketing,
  org: orgDesign,
  finance: finance,
  technical: technical,
  investor: investor,
};

// Milestones are now chapter-aware (see ceoNarrator.CHAPTERS): the CEO
// Narrator will never resolve one unilaterally - it always comes back to
// the player as an explicit decision (human-in-the-loop), and resolving it
// is what advances the story to the next chapter.
export function detectMilestone(playerMessage, gameState) {
  return ceoNarrator.detectChapterMilestone(playerMessage, gameState.chapter);
}

/**
 * Handle a single player turn: narrate the story beat, route to relevant
 * specialist agents, ground everything in Foundry IQ memory, and flag
 * whether this turn requires an explicit human decision before anything
 * irreversible happens.
 */
export async function handleTurn(gameState, playerMessage, extra = {}) {
  const relevantAgents = ceoNarrator.routeToAgents(playerMessage);

  const [narration, ...agentResults] = await Promise.all([
    ceoNarrator.narrate(gameState, playerMessage),
    ...relevantAgents.map((key) => AGENT_MODULES[key].think(gameState, playerMessage, extra)),
  ]);

  // Ground/persist this turn in long-term memory (Foundry IQ)
  remember({
    type: "decision",
    agent: "CEO Narrator",
    content: `Chapter ${gameState.chapter}: player said "${playerMessage}". Narration: ${narration}`,
    tags: relevantAgents,
  });

  const milestone = detectMilestone(playerMessage, gameState);

  return {
    narration,
    agentResponses: agentResults,
    routedTo: relevantAgents,
    requiresHumanDecision: !!milestone,
    milestone,
  };
}

/**
 * Called once the player has made an explicit choice on a human-in-the-loop
 * decision (see routes/api.js POST /decision). Applies concrete stat
 * effects to the game state, writes the decision to memory, issues an
 * on-chain equity event for funding rounds, and advances to the next
 * chapter - this is the piece that makes all 8 chapters actually playable
 * end to end rather than stalling on chapter 1.
 */
export async function applyDecision(gameState, milestone, choice) {
  remember({
    type: "decision",
    agent: "Player",
    content: `Milestone "${milestone}" resolved with choice: "${choice}"`,
    tags: [milestone],
  });

  gameState.decisionLog.push({
    milestone,
    choice,
    chapter: gameState.chapter,
    timestamp: new Date().toISOString(),
  });

  let ledgerEntry = null;

  switch (milestone) {
    case "idea_defined":
      gameState.productStage = "validating";
      break;
    case "customer_validated":
      gameState.reputation = Math.min(100, gameState.reputation + 10);
      break;
    case "product_launch":
      if (choice.includes("Launch")) {
        gameState.productStage = "launched";
        gameState.mrr += 500;
      } else if (choice.includes("Hire more developers")) {
        gameState.headcount += 1;
        gameState.monthlyBurn += 4000;
      }
      break;
    case "new_hire":
      if (choice.startsWith("Hire now")) {
        gameState.headcount += 1;
        gameState.monthlyBurn += 4000;
        gameState.orgChart.CEO = [...(gameState.orgChart.CEO || []), `New Hire ${gameState.headcount}`];
      }
      break;
    case "funding_round":
      if (choice.includes("Accept")) {
        gameState.cash += 250000;
        gameState.equity.investors += 15;
        gameState.equity.founder -= 15;
        ledgerEntry = await hedera.issueEquity({
          toParty: "Seed VC Fund",
          percent: 15,
          reason: "Seed round accepted",
        });
        gameState.fundingRounds.push({ amount: 250000, equityPercent: 15, timestamp: new Date().toISOString() });
      }
      break;
    case "scale_ops":
      if (choice.includes("aggressively")) {
        gameState.monthlyBurn += 3000;
        gameState.mrr = Math.round(gameState.mrr * 1.6);
      } else if (choice.includes("cautiously")) {
        gameState.mrr = Math.round(gameState.mrr * 1.2);
      }
      break;
    case "crisis_resolved":
      if (choice.includes("Cut costs")) {
        gameState.monthlyBurn = Math.max(1000, gameState.monthlyBurn - 3000);
      } else if (choice.includes("bridge")) {
        gameState.cash += 100000;
      }
      break;
    case "global_expansion":
      if (choice.includes("Expand now")) {
        gameState.mrr = Math.round(gameState.mrr * 1.4);
        gameState.reputation = Math.min(100, gameState.reputation + 5);
      }
      break;
  }

  gameState.runwayMonths =
    gameState.monthlyBurn > 0 ? +(gameState.cash / gameState.monthlyBurn).toFixed(1) : null;

  const isLastChapter = gameState.chapter >= 8;
  let gameWon = false;

  if (isLastChapter) {
    gameWon = true;
  } else {
    gameState.chapter += 1;
    gameState.chapterTitle = ceoNarrator.currentChapter(gameState.chapter).title;
  }

  return { gameState, ledgerEntry, gameWon };
}

export async function investorPitch(gameState, playerMessage) {
  return await investor.pitch(gameState, playerMessage);
}
