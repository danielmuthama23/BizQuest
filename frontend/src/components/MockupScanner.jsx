import React, { useRef, useState } from "react";
import { api } from "../api.js";

export default function MockupScanner({ onScanned }) {
  const fileRef = useRef(null);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);

  async function handleFile(file) {
    if (!file) return;
    setScanning(true);
    try {
      const res = await api.scanMockup(file);
      setResult(res);
      onScanned?.(res);
    } catch (err) {
      setResult({ critique: `Scan failed: ${err.message}`, detections: [] });
    } finally {
      setScanning(false);
    }
  }

  return (
    <div>
      <div className="section-title">Prototype scanner (YOLO)</div>
      <div className="upload-drop" onClick={() => fileRef.current?.click()}>
        {scanning ? "Scanning mockup..." : "📐 Upload a mockup screenshot to critique"}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {result && (
        <div className="stat-card" style={{ marginTop: 8, fontSize: "0.78rem" }}>
          <div className="stat-label">Detector critique</div>
          <div>{result.critique}</div>
          {result.detections?.length > 0 && (
            <div style={{ marginTop: 6, color: "var(--text-dim)" }}>
              Detected: {result.detections.map((d) => d.class).join(", ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
