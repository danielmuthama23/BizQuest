// routes/api.js
import { Router } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";

import * as orchestrator from "../agents/orchestrator.js";
import * as ceoNarrator from "../agents/ceoNarrator.js";
import * as finance from "../agents/finance.js";
import * as mcp from "../services/mcpServer.js";
import * as hedera from "../services/hederaService.js";
import * as foundryIQ from "../services/foundryIQ.js";
import * as speech from "../services/speechService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATE_PATH = path.join(__dirname, "..", "data", "gameState.json");
const upload = multer({ dest: path.join(__dirname, "..", "data", "uploads") });

const router = Router();

function loadState() {
  return JSON.parse(fs.readFileSync(STATE_PATH, "utf-8"));
}
function saveState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
}

// ---- Game state ----------------------------------------------------

router.get("/state", (req, res) => {
  res.json(loadState());
});

router.get("/chapters", (req, res) => {
  res.json(ceoNarrator.allChapters());
});

const INITIAL_STATE = {
  playerName: "Founder",
  chapter: 1,
  chapterTitle: "The Idea",
  companyName: "Unnamed Startup",
  cash: 50000,
  monthlyBurn: 6000,
  runwayMonths: 8,
  mrr: 0,
  headcount: 1,
  equity: { founder: 100, investors: 0, esop: 0 },
  orgChart: { CEO: [] },
  productStage: "idea",
  reputation: 50,
  milestones: [],
  decisionLog: [],
  fundingRounds: [],
};

router.post("/state/reset", (req, res) => {
  saveState(INITIAL_STATE);
  res.json(INITIAL_STATE);
});

// ---- Core gameplay turn ---------------------------------------------

router.post("/turn", async (req, res) => {
  try {
    const { message, visionScan } = req.body;
    const state = loadState();

    const result = await orchestrator.handleTurn(state, message, { visionScan });

    saveState(state);
    res.json({ ...result, gameState: state });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---- Human-in-the-loop decisions -------------------------------------

router.post("/decision", async (req, res) => {
  try {
    const { milestone, choice } = req.body;
    const state = loadState();
    const { gameState, ledgerEntry, gameWon } = await orchestrator.applyDecision(state, milestone, choice);
    saveState(gameState);
    res.json({ gameState, ledgerEntry, gameWon });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ---- Investor pitch loop ----------------------------------------------

router.post("/investor/pitch", async (req, res) => {
  try {
    const { message } = req.body;
    const state = loadState();
    const result = await orchestrator.investorPitch(state, message);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- Finance helpers --------------------------------------------------

router.post("/finance/project-hire", (req, res) => {
  const { monthlySalary } = req.body;
  const state = loadState();
  res.json(finance.projectHire(state, Number(monthlySalary)));
});

// ---- MCP tool bus (Model Context Protocol style) -----------------------

router.get("/mcp/tools", (req, res) => {
  res.json(mcp.listTools());
});

router.post("/mcp/call", async (req, res) => {
  try {
    const { tool, args } = req.body;
    const result = await mcp.dispatch(tool, args);
    res.json({ tool, result });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ---- Hedera ledger (cap table) ------------------------------------------

router.get("/ledger", (req, res) => {
  res.json({ liveMode: hedera.isLiveMode, history: hedera.getLedgerHistory() });
});

router.post("/ledger/issue", async (req, res) => {
  try {
    const entry = await hedera.issueEquity(req.body);
    res.json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- Memory (Foundry IQ) -----------------------------------------------

router.get("/memory", (req, res) => {
  res.json(foundryIQ.allMemories());
});

router.get("/memory/search", (req, res) => {
  const { q } = req.query;
  res.json(foundryIQ.retrieve(q || ""));
});

// ---- Vision scan (YOLO-style mockup scanner) ---------------------------

router.post("/vision/scan", upload.single("mockup"), async (req, res) => {
  try {
    const mcpResult = await mcp.dispatch("vision_scan_mockup", {
      imagePath: req.file ? req.file.originalname : "untitled_mockup.png",
    });
    res.json(mcpResult);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- Voice (Whisper STT / Azure Speech TTS, with client fallback flag) --

router.get("/voice/config", (req, res) => {
  res.json({ live: speech.isLiveMode });
});

router.post("/voice/transcribe", upload.single("audio"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No audio uploaded" });
    const buffer = fs.readFileSync(req.file.path);
    const text = await speech.transcribe(buffer, req.file.mimetype);
    res.json({ text, live: !!text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/voice/synthesize", async (req, res) => {
  try {
    const { text } = req.body;
    const audioBase64 = await speech.synthesize(text);
    res.json({ audioBase64, live: !!audioBase64 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
