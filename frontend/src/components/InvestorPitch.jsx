import React, { useState } from "react";
import { api } from "../api.js";

export default function InvestorPitch() {
  const [messages, setMessages] = useState([
    { from: "investor", text: "Whenever you're ready — pitch me your company." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const playerMsg = input;
    setMessages((m) => [...m, { from: "player", text: playerMsg }]);
    setInput("");
    setLoading(true);
    try {
      const result = await api.investorPitch(playerMsg);
      setMessages((m) => [...m, { from: "investor", text: result.output }]);
    } catch (err) {
      setMessages((m) => [...m, { from: "investor", text: `(error: ${err.message})` }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="section-title">Investor pitch room</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 240, overflowY: "auto" }}>
        {messages.map((m, i) => (
          <div
            key={i}
            className="stat-card"
            style={{
              borderColor: m.from === "investor" ? "var(--accent)" : "var(--border)",
              fontSize: "0.78rem",
            }}
          >
            <div className="stat-label">{m.from === "investor" ? "Investor" : "You"}</div>
            {m.text}
          </div>
        ))}
      </div>
      <div className="input-row" style={{ marginTop: 8 }}>
        <input
          type="text"
          placeholder="Defend your business..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
        />
        <button onClick={send} disabled={loading}>
          {loading ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}
