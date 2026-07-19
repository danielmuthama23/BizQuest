// server.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import apiRoutes from "./routes/api.js";
import { isLiveMode as llmLive } from "./services/llmClient.js";
import { isLiveMode as hederaLive } from "./services/hederaService.js";
import { isLiveMode as speechLive } from "./services/speechService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, "data", "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/", (req, res) => {
  res.json({
    name: "FounderQuest: AI CEO Simulator - backend",
    modes: {
      gpt5_5_foundry: llmLive ? "live" : "demo",
      hedera_ledger: hederaLive ? "live-testnet" : "local-hash-chain",
      whisper_stt: speechLive.whisper ? "live" : "browser-fallback",
      azure_speech_tts: speechLive.speech ? "live" : "browser-fallback",
    },
  });
});

app.use("/api", apiRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`FounderQuest backend running on http://localhost:${PORT}`);
  console.log(`  GPT-5.5 / Foundry: ${llmLive ? "LIVE" : "demo mode"}`);
  console.log(`  Hedera ledger:     ${hederaLive ? "LIVE testnet" : "local hash-chain"}`);
});
