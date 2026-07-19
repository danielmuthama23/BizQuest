import React from "react";

function runwayTone(months) {
  if (months < 6) return "bad";
  if (months < 12) return "warn";
  return "good";
}

export default function FinanceDashboard({ gameState }) {
  if (!gameState) return null;
  const runway = gameState.monthlyBurn > 0 ? (gameState.cash / gameState.monthlyBurn).toFixed(1) : "∞";

  return (
    <div>
      <div className="section-title">Finance</div>
      <div className="stat-card">
        <div className="stat-label">Cash on hand</div>
        <div className="stat-value">${gameState.cash.toLocaleString()}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Monthly burn</div>
        <div className="stat-value">${gameState.monthlyBurn.toLocaleString()}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Runway</div>
        <div className={`stat-value ${runwayTone(Number(runway))}`}>{runway} mo</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">MRR</div>
        <div className="stat-value">${gameState.mrr.toLocaleString()}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Headcount</div>
        <div className="stat-value">{gameState.headcount}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Reputation</div>
        <div className="stat-value">{gameState.reputation}/100</div>
      </div>
    </div>
  );
}
