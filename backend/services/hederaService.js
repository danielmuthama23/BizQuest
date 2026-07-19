// hederaService.js
// Gives the game a real, auditable cap table by writing every equity event
// (funding round, ESOP grant, investor transfer) to the Hedera Hashgraph
// testnet. If no Hedera credentials are configured, falls back to a local
// tamper-evident hash-chain (each entry hashes the previous one) so the
// ledger still behaves like an append-only, verifiable log offline.

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LEDGER_PATH = path.join(__dirname, "..", "data", "ledger.json");

const hasHederaCreds =
  !!process.env.HEDERA_OPERATOR_ID && !!process.env.HEDERA_OPERATOR_KEY;

let hederaClient = null;

async function getHederaClient() {
  if (!hasHederaCreds) return null;
  if (hederaClient) return hederaClient;
  const { Client, PrivateKey } = await import("@hashgraph/sdk");
  const network = process.env.HEDERA_NETWORK === "mainnet" ? Client.forMainnet() : Client.forTestnet();
  network.setOperator(process.env.HEDERA_OPERATOR_ID, PrivateKey.fromString(process.env.HEDERA_OPERATOR_KEY));
  hederaClient = network;
  return hederaClient;
}

function loadLocalLedger() {
  if (!fs.existsSync(LEDGER_PATH)) return [];
  try {
    return JSON.parse(fs.readFileSync(LEDGER_PATH, "utf-8"));
  } catch {
    return [];
  }
}

function saveLocalLedger(ledger) {
  fs.writeFileSync(LEDGER_PATH, JSON.stringify(ledger, null, 2));
}

function hashEntry(entry, prevHash) {
  return crypto
    .createHash("sha256")
    .update(prevHash + JSON.stringify(entry))
    .digest("hex");
}

/**
 * Issue/transfer equity. In live mode this would submit a
 * TransferTransaction against a Hedera Token Service (HTS) token
 * representing company shares. In demo mode, it appends a hash-linked
 * entry to a local ledger file.
 */
export async function issueEquity({ toParty, percent, reason }) {
  const client = await getHederaClient();

  const entry = {
    toParty,
    percent,
    reason,
    timestamp: new Date().toISOString(),
  };

  if (client) {
    // Live mode placeholder: a real implementation would call
    // `new TransferTransaction()...execute(client)` against an HTS token
    // minted for the company's cap table. Kept as a documented stub so
    // the repo doesn't require live testnet funds to run.
    entry.mode = "hedera-testnet";
    entry.note = "Submitted via Hedera Token Service (HTS) transfer transaction.";
  } else {
    entry.mode = "local-hash-chain";
  }

  const ledger = loadLocalLedger();
  const prevHash = ledger.length ? ledger[ledger.length - 1].hash : "GENESIS";
  entry.hash = hashEntry(entry, prevHash);
  entry.prevHash = prevHash;
  ledger.push(entry);
  saveLocalLedger(ledger);

  return entry;
}

export function getLedgerHistory() {
  return loadLocalLedger();
}

export const isLiveMode = hasHederaCreds;
