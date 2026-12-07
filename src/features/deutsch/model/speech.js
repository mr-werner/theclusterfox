// Reads German aloud with the browser's own voices (no audio files).

let cachedVoice;

function germanVoice() {
  if (cachedVoice !== undefined) return cachedVoice;
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  if (!voices.length) return null;
  cachedVoice = voices.find(v => v.lang === "de-DE" && /google|natural|premium|enhanced/i.test(v.name))
    ?? voices.find(v => v.lang === "de-DE")
    ?? voices.find(v => v.lang?.startsWith("de"))
    ?? null;
  return cachedVoice;
}

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function speak(text, rate = 0.95) {
  if (!canSpeak() || !text) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    u.rate = rate;
    const v = germanVoice();
    if (v) u.voice = v;
    window.speechSynthesis.speak(u);
  } catch {
    // No voice available: stay quiet.
  }
}

export function toIsoDay(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Lowercase, no accents, ß → ss: "Grüße" matches "grusse". */
export const fold = s => s.toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Did the recognizer hear this word? Any of its guesses counts. */
// Umlauts stay: for a pronunciation check, schon is not schön.
const sayFold = s => s.normalize("NFC").toLowerCase().replace(/ß/g, "ss");

export function heardWord(transcripts, word) {
  const target = sayFold(word).replace(/[^\p{L}\d ]/gu, "");
  return transcripts.some(t => {
    const said = sayFold(t).replace(/[^\p{L}\d ]/gu, " ").split(/\s+/).filter(Boolean);
    return said.includes(target) || said.join(" ") === target;
  });
}

// ── speech recognition (Chrome, Edge, Safari) ────────────────────────
const Recognition = () => (typeof window === "undefined" ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null);
export const canListen = () => Boolean(Recognition());

/**
 * Listens for one German utterance. onText(alternatives, final) gets the
 * transcripts as they come in; onEnd() runs when listening stops.
 * Returns a function that stops listening.
 */
export function listen({ onText, onEnd, onError }) {
  const R = Recognition();
  if (!R) {
    onError?.("unsupported");
    return () => {};
  }
  const rec = new R();
  rec.lang = "de-DE";
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  rec.continuous = false;
  rec.onresult = e => {
    const result = e.results[e.results.length - 1];
    const alts = Array.from(result, r => r.transcript);
    const full = Array.from(e.results, r => r[0].transcript).join(" ");
    onText?.(result.isFinal ? [full, ...alts.slice(1)] : [full], result.isFinal);
  };
  rec.onerror = e => onError?.(e.error);
  rec.onend = () => onEnd?.();
  try {
    window.speechSynthesis?.cancel();
    rec.start();
  } catch {
    onError?.("busy");
  }
  return () => {
    try {
      rec.stop();
    } catch {
      /* already stopped */
    }
  };
}
