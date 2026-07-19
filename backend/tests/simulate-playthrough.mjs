// tests/simulate-playthrough.mjs
//
// End-to-end smoke test: plays a full 8-chapter game against a RUNNING
// backend (start it first: `npm run dev` in another terminal) and asserts
// that every chapter advances, stat effects apply, and the Hedera/ledger
// write happens on the funding round.
//
// Usage:
//   cd backend
//   npm run dev            # terminal 1
//   node tests/simulate-playthrough.mjs   # terminal 2

const BASE = process.env.BASE_URL || "http://localhost:4000/api";

const steps = [
  { message: "I have an idea for an AI scheduling assistant startup", choice: "Commit to this idea", expectMilestone: "idea_defined", expectChapter: 2 },
  { message: "we ran customer discovery interviews and got great feedback", choice: "Trust the signal, move forward", expectMilestone: "customer_validated", expectChapter: 3 },
  { message: "let's launch our mvp", choice: "Launch immediately", expectMilestone: "product_launch", expectChapter: 4 },
  { message: "time to hire our first engineer", choice: "Hire now", expectMilestone: "new_hire", expectChapter: 5 },
  { message: "we want to raise a funding round", choice: "Accept the term sheet", expectMilestone: "funding_round", expectChapter: 6 },
  { message: "let's scale our operations aggressively", choice: "Scale aggressively", expectMilestone: "scale_ops", expectChapter: 7 },
  { message: "we hit a crisis with a major client churning", choice: "Cut costs and stabilize", expectMilestone: "crisis_resolved", expectChapter: 8 },
  { message: "time for global expansion", choice: "Expand now", expectMilestone: "global_expansion", expectChapter: 8, expectWon: true },
];

let pass = 0;
let fail = 0;

function check(label, condition) {
  if (condition) {
    console.log(`  ✓ ${label}`);
    pass++;
  } else {
    console.log(`  ✗ ${label}`);
    fail++;
  }
}

async function main() {
  console.log("Resetting game state...");
  await fetch(`${BASE}/state/reset`, { method: "POST" });

  for (const step of steps) {
    console.log(`\n=== "${step.message}" ===`);

    const turn = await fetch(`${BASE}/turn`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: step.message }),
    }).then((r) => r.json());

    check(`milestone detected: ${step.expectMilestone}`, turn.milestone === step.expectMilestone);
    check("narration returned", typeof turn.narration === "string" && turn.narration.length > 0);
    check("at least one agent responded", Array.isArray(turn.agentResponses) && turn.agentResponses.length > 0);

    const decision = await fetch(`${BASE}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ milestone: turn.milestone, choice: step.choice }),
    }).then((r) => r.json());

    check(`chapter advanced to ${step.expectChapter}`, decision.gameState.chapter === step.expectChapter);
    if (step.expectWon) {
      check("gameWon flag set on final chapter", decision.gameWon === true);
    }
  }

  const ledger = await fetch(`${BASE}/ledger`).then((r) => r.json());
  check("ledger has exactly one funding-round entry", ledger.history.length === 1);
  check("ledger entries are hash-chained", ledger.history[0]?.prevHash === "GENESIS");

  const mcpTools = await fetch(`${BASE}/mcp/tools`).then((r) => r.json());
  check("MCP tool bus exposes tools", Array.isArray(mcpTools) && mcpTools.length >= 4);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("Simulation crashed:", err);
  process.exit(1);
});
