import React, { useEffect, useState } from "react";
import { api } from "../api.js";

export default function LedgerPanel() {
  const [ledger, setLedger] = useState({ liveMode: false, history: [] });

  async function load() {
    const data = await api.getLedger();
    setLedger(data);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div>
      <div className="section-title">
        Cap table ledger
        <span className={`pill ${ledger.liveMode ? "live" : "demo"}`}>
          {ledger.liveMode ? "Hedera testnet" : "local hash-chain"}
        </span>
      </div>
      {ledger.history.length === 0 && (
        <div style={{ color: "var(--text-dim)", fontSize: "0.78rem" }}>
          No equity events logged yet — funding rounds and ESOP grants will appear here.
        </div>
      )}
      {ledger.history.map((entry, i) => (
        <div className="ledger-entry" key={i}>
          <div>
            {entry.toParty} → {entry.percent}% ({entry.reason})
          </div>
          <div className="hash">#{entry.hash?.slice(0, 12)}</div>
        </div>
      ))}
      <button className="ghost" style={{ marginTop: 8 }} onClick={load}>
        Refresh ledger
      </button>
    </div>
  );
}
