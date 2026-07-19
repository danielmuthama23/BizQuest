// mcpServer.js
// A lightweight Model Context Protocol (MCP)-style tool bus.
// Rather than agents calling internal JS functions directly, every backend
// capability (finance math, org chart edits, memory reads/writes, ledger
// writes, vision scans) is registered here as a *tool* with a JSON schema,
// and invoked through a single dispatch() entrypoint — the same shape a
// real MCP client/server exchange takes (tools/list + tools/call).
//
// This lets any agent (or a real external MCP client, e.g. Claude Desktop
// or an IDE) introspect available tools and call them uniformly.

import * as foundryIQ from "./foundryIQ.js";
import * as hedera from "./hederaService.js";
import * as yolo from "./yoloService.js";

const registry = new Map();

function registerTool(name, { description, inputSchema, handler }) {
  registry.set(name, { name, description, inputSchema, handler });
}

// ---- Register tools -------------------------------------------------

registerTool("memory_write", {
  description: "Persist a business decision, research finding, or strategy note into Foundry IQ long-term memory.",
  inputSchema: {
    type: "object",
    properties: {
      type: { type: "string", enum: ["decision", "research", "strategy", "investor_qa"] },
      agent: { type: "string" },
      content: { type: "string" },
      tags: { type: "array", items: { type: "string" } },
    },
    required: ["type", "agent", "content"],
  },
  handler: (args) => foundryIQ.remember(args),
});

registerTool("memory_query", {
  description: "Retrieve relevant past decisions/research from Foundry IQ to ground reasoning and reduce hallucination.",
  inputSchema: {
    type: "object",
    properties: {
      query: { type: "string" },
      limit: { type: "number" },
      type: { type: "string" },
    },
    required: ["query"],
  },
  handler: (args) => foundryIQ.retrieve(args.query, { limit: args.limit, type: args.type }),
});

registerTool("ledger_issue_equity", {
  description: "Issue or transfer company equity/tokens on the Hedera ledger (funding rounds, ESOP grants).",
  inputSchema: {
    type: "object",
    properties: {
      toParty: { type: "string" },
      percent: { type: "number" },
      reason: { type: "string" },
    },
    required: ["toParty", "percent", "reason"],
  },
  handler: (args) => hedera.issueEquity(args),
});

registerTool("ledger_history", {
  description: "Fetch the full auditable cap-table / funding history from the Hedera ledger.",
  inputSchema: { type: "object", properties: {} },
  handler: () => hedera.getLedgerHistory(),
});

registerTool("vision_scan_mockup", {
  description: "Run a YOLO-style object detector over an uploaded product mockup image to identify UI elements.",
  inputSchema: {
    type: "object",
    properties: { imagePath: { type: "string" } },
    required: ["imagePath"],
  },
  handler: (args) => yolo.scanMockup(args.imagePath),
});

// ---- Public MCP-style API --------------------------------------------

export function listTools() {
  return Array.from(registry.values()).map(({ name, description, inputSchema }) => ({
    name,
    description,
    inputSchema,
  }));
}

export async function dispatch(toolName, args = {}) {
  const tool = registry.get(toolName);
  if (!tool) {
    throw new Error(`MCP tool not found: ${toolName}`);
  }
  return await tool.handler(args);
}
