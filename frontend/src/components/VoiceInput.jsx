import React, { useRef, useState } from "react";

// Voice-first interaction: tries the browser's built-in Web Speech API
// (SpeechRecognition) first since it requires no backend keys. The
// backend's /api/voice/transcribe endpoint (Whisper) is available for a
// more accurate server-side path once Azure credentials are configured.
export default function VoiceInput({ onTranscript }) {
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef(null);

  function toggleRecording() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input isn't supported in this browser. Try Chrome, or type your message instead.");
      return;
    }

    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      onTranscript(text);
    };
    recognition.onerror = () => setRecording(false);
    recognition.onend = () => setRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
    setRecording(true);
  }

  return (
    <button className={`mic ${recording ? "recording" : ""}`} onClick={toggleRecording} title="Speak to your board">
      {recording ? "● Listening..." : "🎙️"}
    </button>
  );
}
