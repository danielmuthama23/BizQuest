// speechService.js
// Wraps Whisper (speech-to-text) and Azure AI Speech (text-to-speech).
// If credentials aren't configured, the frontend transparently falls back
// to the browser's built-in Web Speech API (SpeechRecognition /
// speechSynthesis) so voice interaction still works offline for a demo.

const hasWhisper = !!process.env.AZURE_WHISPER_ENDPOINT && !!process.env.AZURE_WHISPER_API_KEY;
const hasSpeech = !!process.env.AZURE_SPEECH_KEY && !!process.env.AZURE_SPEECH_REGION;

/**
 * Transcribe an audio buffer using Whisper. Returns null (signalling the
 * frontend to use the local Web Speech API instead) when not configured.
 */
export async function transcribe(audioBuffer, mimeType = "audio/webm") {
  if (!hasWhisper) return null;

  const res = await fetch(`${process.env.AZURE_WHISPER_ENDPOINT}/audio/transcriptions`, {
    method: "POST",
    headers: {
      "api-key": process.env.AZURE_WHISPER_API_KEY,
      "Content-Type": mimeType,
    },
    body: audioBuffer,
  });

  if (!res.ok) throw new Error(`Whisper transcription failed: ${res.status}`);
  const data = await res.json();
  return data.text;
}

/**
 * Synthesize speech using Azure AI Speech. Returns null (signalling the
 * frontend to use speechSynthesis instead) when not configured.
 */
export async function synthesize(text, voice = "en-US-JennyNeural") {
  if (!hasSpeech) return null;

  const res = await fetch(
    `https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`,
    {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": process.env.AZURE_SPEECH_KEY,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-16khz-64kbitrate-mono-mp3",
      },
      body: `<speak version='1.0' xml:lang='en-US'><voice name='${voice}'>${escapeXml(text)}</voice></speak>`,
    }
  );

  if (!res.ok) throw new Error(`Azure Speech synthesis failed: ${res.status}`);
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer).toString("base64");
}

function escapeXml(str) {
  return str.replace(/[<>&'"]/g, (c) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;",
  }[c]));
}

export const isLiveMode = { whisper: hasWhisper, speech: hasSpeech };
