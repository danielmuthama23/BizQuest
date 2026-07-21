# BizQuest: AI CEO Simulator

*"Build an AI company one decision at a time."*

![App Screenshot](./frontend/src/asset/bizquest.png)


A full-stack Reasoning Agent platform disguised as a business-simulation game.
Instead of fighting monsters, the player becomes a CEO who builds an AI company
while a board of specialized AI executives reasons alongside them.

Built for the **Moringa x Jitume Digital Media Factory — AI-Powered Creative
Enterprise Hackathon** (20–22 July 2026). BizQuest maps directly onto the
challenge board on the event brief:

| Challenge area on the flyer      | BizQuest feature                                   |
|-----------------------------------|----------------------------------------------------------|
| Talent discovery & management     | Organization Design Agent + hiring decisions             |
| Client Communication               | Investor Agent pitch defense, Marketing Agent messaging  |
| Project Management                 | Chapter/milestone system, human-in-the-loop approvals    |
| Design workflows                   | Product Strategy Agent, YOLO prototype scanner           |
| Creative production                | Dynamic logo/image/story generation                      |
| Reporting & business operations    | Finance Agent dashboard, Foundry IQ memory, Hedera ledger|

---

## 1. Architecture Overview

```
                        ┌─────────────────────────┐
                        │        Player            │
                        │  (voice or text input)    │
                        └────────────┬─────────────┘
                                     │
                     Whisper (STT) ▼ Azure AI Speech (TTS)
                                     │
                        ┌────────────▼─────────────┐
                        │   CEO Narrator Agent       │
                        │  (Game Master / Router)    │
                        └────────────┬─────────────┘
                                     │
              ┌──────────────┬──────┴───────┬───────────────┐
              ▼              ▼              ▼               ▼
        Product Strategy  Marketing   Org Design       Finance Agent
             Agent          Agent        Agent
              │              │              │               │
              └──────┬───────┴──────┬───────┴───────┬───────┘
                     ▼              ▼               ▼
             Technical Architecture Agent     Investor Agent
                     │
                     ▼
        ┌─────────────────────────────┐
        │   MCP Tool Bus (Model        │◄──── agents call tools
        │   Context Protocol server)   │      via JSON-RPC
        └───────────┬─────────────────┘
                     │
      ┌──────────────┼───────────────────┬───────────────┐
      ▼              ▼                   ▼               ▼
 Foundry IQ      Hedera Ledger       YOLO Vision      Diagram/Image
 (long-term      (equity, funding    Service          Generators
  memory /RAG)    rounds, on-chain   (prototype        (Mermaid + AI
                  cap table)         mockup scan)       images)
```

The **CEO Narrator Agent** never lets any agent take an irreversible action.
Every milestone (launching an MVP, closing a funding round, pivoting the
business) is surfaced to the player as a `DecisionModal` with explicit
choices — AI reasons, the human decides.

---

## 2. Why these "extra" technologies were added

The brief asked for something beyond the base Microsoft Foundry stack, so
three extra pieces of tech were folded in to make the simulation feel alive
and to demonstrate breadth:

- **MCP (Model Context Protocol)** — `backend/services/mcpServer.js` exposes
  every backend capability (finance state, org chart updates, memory
  queries, ledger writes) as MCP-style tools with JSON-schema definitions.
  Agents don't call internal functions directly — they issue MCP tool calls,
  the same pattern used by Claude/GPT tool-use, so the simulator is a live
  demo of multi-agent-to-tool orchestration, not just prompt chaining.

- **Hedera (Hashgraph)** — `backend/services/hederaService.js` gives the game
  a *real, auditable cap table*. Every funding round, share issuance, or
  investor decision is written as a token transfer on the Hedera testnet
  (or simulated with a local hash-chain if no testnet credentials are
  configured). This turns "raise funding" from a fake progress bar into a
  tamper-evident on-chain ledger the player can inspect — a small taste of
  Web3 + AI agents working together.

- **YOLO (You Only Look Once) vision** — `backend/services/yoloService.js`
  lets the player upload a screenshot of their product mockup. A YOLO-style
  object detector "scans" the UI for buttons, forms, nav bars, and
  whitespace, and feeds structured findings into the Product Strategy Agent
  ("your mockup has no clear call-to-action button" etc.) — a playful,
  adorable touch that makes the design-workflow challenge area tangible.

These are additive: the core reasoning loop works perfectly with only the
Microsoft Foundry stack. MCP/Hedera/YOLO are pluggable services that light
up when configured, and fall back to safe local simulations otherwise, so
the whole app **runs out of the box with zero cloud credentials** for
judging/demo purposes.

---

## 3. Tech stack

**Backend**
- Node.js + Express
- Azure AI Foundry / Azure OpenAI (GPT-5.5) client, with deterministic
  offline "demo mode" fallback reasoning so the game runs without API keys
- Foundry IQ–style memory store (vector-ish JSON store, swappable for Azure
  AI Search)
- MCP-style tool bus (`services/mcpServer.js`)
- Hedera Hashgraph SDK integration (`services/hederaService.js`)
- YOLO-style vision stub (`services/yoloService.js`)
- Whisper (STT) + Azure AI Speech (TTS) client wrappers

**Frontend**
- React 18 + Vite
- Mermaid.js for live org charts & architecture diagrams
- Web Speech API microphone capture (sent to backend Whisper endpoint)
- Custom dark "founder terminal" UI (see design notes below)

---

## 4. Design direction

Dark "founder's war-room" aesthetic: near-black background (`#0B0F1A`),
signal-orange accent (`#FF7A1A`) pulled from the hackathon branding, a
monospace data face (`JetBrains Mono`) for numbers/finance/ledger data, and
a rounded display face (`Sora`) for narration and dialogue — so the game
*reads* like a terminal but *talks* like a story. The signature element is
the **live agent reasoning trace**: every recommendation streams in with a
labeled "thinking" line before the final recommendation, so the player
always sees *why*, not just *what*.

---

## 5. Running it locally

```bash
# Backend
cd backend
cp .env.example .env   # fill in keys, or leave blank for demo mode
npm install
npm run dev             # http://localhost:4000

# Frontend
cd frontend
npm install
npm run dev              # http://localhost:5173
```

No keys configured → the app runs entirely in **demo mode**: deterministic
canned-but-context-aware agent reasoning, a local hash-chain instead of
Hedera testnet, and a mocked YOLO detector. Add real Azure/Hedera keys in
`.env` to switch each service to live mode independently.

---

## 6. Testing it

**Automated smoke test** — plays a full 8-chapter game against a running
backend and asserts every chapter advances, every agent responds, and the
ledger writes correctly:

```bash
cd backend
npm run dev                          # terminal 1 - leave running
npm test                             # terminal 2
```

Expect `36 passed, 0 failed`. This is the exact script used to verify the
chapter-progression fix (chapters previously never advanced past 1).

**Manual play-test** — with both servers running, open
`http://localhost:5173` and try:

| Try saying...                                   | Should trigger                              |
|--------------------------------------------------|----------------------------------------------|
| "I have an idea for an AI scheduling assistant"   | Ch.1 decision modal → advances to Ch.2       |
| "we validated with customer interviews"           | Ch.2 decision modal → advances to Ch.3       |
| "let's launch our mvp"                            | Ch.3 decision modal, MRR increases            |
| "time to hire an engineer"                        | Ch.4 decision modal, headcount +1             |
| "we want to raise a funding round"                | Ch.5 decision modal, cash +$250k, ledger entry appears in sidebar |
| "what should our pricing be"                      | Finance Agent responds (no decision modal)    |
| "who is our target customer"                      | Marketing Agent responds                      |

Also try the **investor pitch room** (right sidebar) and the **mockup
scanner** (upload any screenshot) independently of the main chapter flow.

**API-level checks** (no frontend needed):
```bash
curl http://localhost:4000/api/state
curl http://localhost:4000/api/mcp/tools
curl -X POST http://localhost:4000/api/turn -H "Content-Type: application/json" \
  -d '{"message":"I have an idea for an AI scheduling startup"}'
```

---

## 7. Folder structure

```
BizQuest/
├── backend/
│   ├── agents/            # 7 specialist reasoning agents
│   ├── services/          # foundryIQ, hedera, mcpServer, speech, yolo
│   ├── routes/api.js       # REST endpoints consumed by the frontend
│   ├── tests/simulate-playthrough.mjs # automated 8-chapter smoke test
│   ├── data/gameState.json # seed game state
│   └── server.js
└── frontend/
    └── src/
        ├── components/     # ChatWindow, AgentPanel, OrgChart, Finance...
        ├── App.jsx
        └── api.js
```
