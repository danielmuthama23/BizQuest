import React, { useEffect, useRef } from "react";

export default function ChatWindow({ turns }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns]);

  return (
    <div className="chat-window">
      {turns.map((turn, i) => (
        <React.Fragment key={i}>
          {turn.player && <div className="bubble player">{turn.player}</div>}
          {turn.narration && <div className="bubble narrator">{turn.narration}</div>}
          {turn.agentResponses?.map((a, j) => (
            <div className="bubble agent" key={j}>
              <div className="agent-label">{a.agent}</div>
              <div className="reasoning-trace">{a.output}</div>
            </div>
          ))}
        </React.Fragment>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
