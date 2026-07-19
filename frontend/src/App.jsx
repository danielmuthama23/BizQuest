import React, { useEffect, useState } from "react";
import { api } from "./api.js";
import ChatWindow from "./components/ChatWindow.jsx";
import AgentPanel from "./components/AgentPanel.jsx";
import OrgChart from "./components/OrgChart.jsx";
import FinanceDashboard from "./components/FinanceDashboard.jsx";
import InvestorPitch from "./components/InvestorPitch.jsx";
import DecisionModal from "./components/DecisionModal.jsx";
import VoiceInput from "./components/VoiceInput.jsx";
import MockupScanner from "./components/MockupScanner.jsx";
import LedgerPanel from "./components/LedgerPanel.jsx";

export default function App() {
  const [gameState, setGameState] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [turns, setTurns] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeAgents, setActiveAgents] = useState([]);
  const [pendingMilestone, setPendingMilestone] = useState(null);
  const [lastScan, setLastScan] = useState(null);
  const [lastMermaid, setLastMermaid] = useState(null);
  const [showInvestorRoom, setShowInvestorRoom] = useState(false);

  useEffect(() => {
    api.getState().then(setGameState);
    api.getChapters().then(setChapters);
  }, []);

  async function sendMessage(message) {
    if (!message.trim() || loading) return;
    setLoading(true);
    setInput("");
    setTurns((t) => [...t, { player: message }]);

    try {
      const result = await api.sendTurn(message, lastScan);
      setTurns((t) => [
        ...t,
        { narration: result.narration, agentResponses: result.agentResponses },
      ]);
      setActiveAgents(result.routedTo || []);
      setGameState(result.gameState);

      const mermaidAgent = result.agentResponses.find((a) => a.mermaid);
      if (mermaidAgent) setLastMermaid(mermaidAgent.mermaid);

      if (result.requiresHumanDecision) {
        setPendingMilestone(result.milestone);
      }
      setLastScan(null);
    } catch (err) {
      setTurns((t) => [...t, { narration: `(connection error: ${err.message})` }]);
    } finally {
      setLoading(false);
    }
  }

  async function handleDecision(choice) {
    const milestone = pendingMilestone;
    setPendingMilestone(null);
    const result = await api.sendDecision(milestone, choice);
    setGameState(result.gameState);

    if (result.gameWon) {
      setTurns((t) => [
        ...t,
        {
          narration: `Decision logged: "${choice}".\n\n🏆 Company built. ${result.gameState.companyName} made it through all 8 chapters — from idea to global expansion. Final MRR: $${result.gameState.mrr.toLocaleString()}, headcount ${result.gameState.headcount}, reputation ${result.gameState.reputation}/100.`,
        },
      ]);
    } else {
      setTurns((t) => [
        ...t,
        { narration: `Decision logged: "${choice}" — the board proceeds accordingly. Chapter ${result.gameState.chapter}: ${result.gameState.chapterTitle}.` },
      ]);
    }
  }

  return (
    <div className="app-shell">
      {/* LEFT: story progress + finance */}
      <aside className="sidebar">
        <div className="brand">
          Founder<span>Quest</span>
        </div>
        <div className="tagline">Build an AI company one decision at a time.</div>

        <div className="section-title">Chapters</div>
        <ul className="chapter-list">
          {chapters.map((c) => (
            <li
              key={c.id}
              className={`chapter-item ${
                gameState?.chapter === c.id ? "active" : gameState?.chapter > c.id ? "done" : ""
              }`}
            >
              {c.id}. {c.title}
            </li>
          ))}
        </ul>

        <FinanceDashboard gameState={gameState} />
      </aside>

      {/* CENTER: chat + input */}
      <main className="main-col">
        <ChatWindow turns={turns} />

        <div className="input-row">
          <VoiceInput onTranscript={(text) => sendMessage(text)} />
          <input
            type="text"
            placeholder="Talk to your executive board..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage(input)}
            disabled={loading}
          />
          <button onClick={() => sendMessage(input)} disabled={loading}>
            {loading ? "Reasoning..." : "Send"}
          </button>
        </div>

        {lastMermaid && <OrgChart title="Live diagram" definition={lastMermaid} />}
      </main>

      {/* RIGHT: agents, tools, ledger, investor room */}
      <aside className="rightbar">
        <AgentPanel activeAgents={activeAgents} />
        <MockupScanner onScanned={setLastScan} />
        <LedgerPanel />

        <div className="section-title">Investor pitch room</div>
        <button className="ghost" onClick={() => setShowInvestorRoom((s) => !s)}>
          {showInvestorRoom ? "Hide" : "Open pitch room"}
        </button>
        {showInvestorRoom && <InvestorPitch />}
      </aside>

      <DecisionModal milestone={pendingMilestone} onChoose={handleDecision} />
    </div>
  );
}
