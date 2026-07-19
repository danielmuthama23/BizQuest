import React, { useEffect, useRef, useState } from "react";
import mermaid from "mermaid";

mermaid.initialize({
  startOnLoad: false,
  theme: "dark",
  themeVariables: {
    background: "#121729",
    primaryColor: "#171d33",
    primaryTextColor: "#e9ecf5",
    primaryBorderColor: "#ff7a1a",
    lineColor: "#8b93b3",
    fontFamily: "JetBrains Mono, monospace",
  },
});

let idCounter = 0;

export default function OrgChart({ title, definition }) {
  const containerRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!definition) return;
    const id = `mermaid-${idCounter++}`;
    mermaid
      .render(id, definition)
      .then(({ svg }) => {
        if (containerRef.current) containerRef.current.innerHTML = svg;
        setError(null);
      })
      .catch((err) => setError(err.message));
  }, [definition]);

  if (!definition) return null;

  return (
    <div>
      {title && <div className="section-title">{title}</div>}
      <div className="mermaid-wrap">
        {error ? (
          <pre style={{ color: "var(--bad)", fontSize: "0.75rem" }}>{error}</pre>
        ) : (
          <div ref={containerRef} />
        )}
      </div>
    </div>
  );
}
