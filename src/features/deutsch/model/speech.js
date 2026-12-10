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

function utterance(text, rate) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE";
  u.rate = rate;
  const v = germanVoice();
  if (v) u.voice = v;
  return u;
}

// The utterance playing now. Keeping a reference stops Chrome from
// garbage-collecting it mid-sentence, which loses its end event.
let current = null;

/**
 * Stops whatever is playing and plays u. Chrome sometimes drops an
 * utterance queued in the same tick as cancel(), so after stopping
 * something we wait a moment. With nothing playing we speak right away,
 * which keeps the tap's "user gesture" that iPhones need to allow sound.
 */
function play(u) {
  const synth = window.speechSynthesis;
  const busy = synth.speaking || synth.pending;
  current = u;
  synth.cancel();
  if (synth.paused) synth.resume();
  if (busy) setTimeout(() => current === u && synth.speak(u), 80);
  else synth.speak(u);
}

export function speak(text, rate = 0.95) {
  if (!canSpeak() || !text) return;
  try {
    play(utterance(text, rate));
  } catch {
    // No voice available: stay quiet.
  }
}

/**
 * Reads text aloud and calls onEnd when it has finished. Being cut off by
 * another sentence (or the returned stop function) doesn't count as
 * finishing. With no speech at all, onEnd comes after a short pause.
 */
export function speakThen(text, onEnd, rate = 0.95) {
  if (!canSpeak() || !text) {
    const t = setTimeout(() => onEnd?.(), 400);
    return () => clearTimeout(t);
  }
  let stopped = false;
  let u = null;
  try {
    u = utterance(text, rate);
    u.onend = () => {
      if (!stopped && current === u) onEnd?.();
    };
    u.onerror = e => {
      if (stopped || current !== u || e?.error === "interrupted" || e?.error === "canceled") return;
      onEnd?.();
    };
    play(u);
  } catch {
    const t = setTimeout(() => onEnd?.(), 400);
    return () => clearTimeout(t);
  }
  return () => {
    stopped = true;
    if (current === u) {
      current = null;
      window.speechSynthesis?.cancel();
    }
  };
}

/** Share of a sentence's words the recognizer heard (0–1). */
export function heardShare(transcripts, sentence) {
  const words = s => fold(s).replace(/[^\p{L}\d ]/gu, " ").split(/\s+/).filter(Boolean);
  const target = words(sentence);
  if (!target.length) return 0;
  const heard = new Set(transcripts.flatMap(words));
  return target.filter(w => heard.has(w)).length / target.length;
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
