import React from "react";

const AGENTS = [
  { key: "product", name: "Product Strategy", icon: "🧭" },
  { key: "marketing", name: "Marketing", icon: "📣" },
  { key: "org", name: "Org Design", icon: "🗂️" },
  { key: "finance", name: "Finance", icon: "💰" },
  { key: "technical", name: "Technical Architecture", icon: "🛠️" },
  { key: "investor", name: "Investor", icon: "🧑‍💼" },
];

export default function AgentPanel({ activeAgents = [] }) {
  return (
    <div>
      <div className="section-title">Executive board</div>
      {AGENTS.map((agent) => (
        <div
          key={agent.key}
          className="stat-card"
          style={{
            borderColor: activeAgents.includes(agent.key) ? "var(--accent)" : "var(--border)",
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <span style={{ fontSize: "1.2rem" }}>{agent.icon}</span>
          <div>
            <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>{agent.name}</div>
            <div className="stat-label" style={{ marginTop: 0 }}>
              {activeAgents.includes(agent.key) ? "reasoning now" : "on standby"}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
