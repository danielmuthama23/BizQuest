// foundryIQ.js
// Simulates "Foundry IQ" - Microsoft Foundry's long-term memory/retrieval
// layer. In live mode this would proxy to Azure AI Search with vector
// embeddings; in demo mode it's an in-memory + on-disk JSON store with a
// simple keyword-overlap retriever so the game still "remembers" things
// consistently across a session without hallucinating.

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_PATH = path.join(__dirname, "..", "data", "memory-store.json");

function loadStore() {
  if (!fs.existsSync(STORE_PATH)) return [];
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, "utf-8"));
  } catch {
    return [];
  }
}

function saveStore(store) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
}

/**
 * Record a memory: a decision, a piece of customer research, a strategy
 * doc, an investor Q&A exchange, etc.
 */
export function remember({ type, agent, content, tags = [] }) {
  const store = loadStore();
  const entry = {
    id: store.length + 1,
    type,        // e.g. "decision" | "research" | "strategy" | "investor_qa"
    agent,        // which agent produced/observed this
    content,
    tags,
    timestamp: new Date().toISOString(),
  };
  store.push(entry);
  saveStore(store);
  return entry;
}

/**
 * Retrieve the most relevant memories for a query using a lightweight
 * keyword-overlap score (stand-in for vector similarity search against
 * Azure AI Search in live mode).
 */
export function retrieve(query, { limit = 5, type = null } = {}) {
  const store = loadStore();
  const queryWords = new Set(
    query.toLowerCase().split(/\W+/).filter((w) => w.length > 2)
  );

  const scored = store
    .filter((entry) => !type || entry.type === type)
    .map((entry) => {
      const words = entry.content.toLowerCase().split(/\W+/);
      const overlap = words.filter((w) => queryWords.has(w)).length;
      return { entry, score: overlap };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.entry);

  return scored;
}

export function allMemories() {
  return loadStore();
}
