const BASE = "/api";

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  getState: () => fetch(`${BASE}/state`).then(handle),
  getChapters: () => fetch(`${BASE}/chapters`).then(handle),
  resetState: () => fetch(`${BASE}/state/reset`, { method: "POST" }).then(handle),

  sendTurn: (message, visionScan = null) =>
    fetch(`${BASE}/turn`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, visionScan }),
    }).then(handle),

  sendDecision: (milestone, choice) =>
    fetch(`${BASE}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ milestone, choice }),
    }).then(handle),

  investorPitch: (message) =>
    fetch(`${BASE}/investor/pitch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    }).then(handle),

  projectHire: (monthlySalary) =>
    fetch(`${BASE}/finance/project-hire`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthlySalary }),
    }).then(handle),

  getLedger: () => fetch(`${BASE}/ledger`).then(handle),
  issueEquity: (payload) =>
    fetch(`${BASE}/ledger/issue`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then(handle),

  getMcpTools: () => fetch(`${BASE}/mcp/tools`).then(handle),

  scanMockup: (file) => {
    const form = new FormData();
    form.append("mockup", file);
    return fetch(`${BASE}/vision/scan`, { method: "POST", body: form }).then(handle);
  },

  voiceConfig: () => fetch(`${BASE}/voice/config`).then(handle),
};
