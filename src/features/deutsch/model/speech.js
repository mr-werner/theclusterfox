// Reads German aloud with the browser's own voices (no audio files).
//
// Phones are fussy about this, Android Chrome most of all:
// - The voice list arrives late, so we pick the voice again once it does.
// - A German voice can be listed but not installed. It then fails or stays
//   silent, so we try once more with the plain "de-DE" language and let the
//   phone choose, and if that is silent too we say so on screen.
// - Calling cancel() right before speak() can swallow the new sentence, so
//   we only cancel when something is actually playing, and wait after it.

let cachedVoice;

function germanVoice() {
  if (cachedVoice !== undefined) return cachedVoice;
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  if (!voices.length) return null;
  // Android has used "de_DE" as well as "de-DE".
  const lang = v => (v.lang ?? "").replace("_", "-").toLowerCase();
  const german = voices.filter(v => lang(v).startsWith("de"));
  const local = german.filter(v => v.localService);
  cachedVoice = local.find(v => lang(v) === "de-de" && /google|natural|premium|enhanced/i.test(v.name))
    ?? german.find(v => lang(v) === "de-de" && /google|natural|premium|enhanced/i.test(v.name))
    ?? local.find(v => lang(v) === "de-de")
    ?? german.find(v => lang(v) === "de-de")
    ?? german[0]
    ?? null;
  return cachedVoice;
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  // Pick again once the list arrives or changes (Chrome loads it late).
  const refresh = () => {
    cachedVoice = undefined;
  };
  if (window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener("voiceschanged", refresh);
  else window.speechSynthesis.onvoiceschanged = refresh;
  window.speechSynthesis.getVoices?.();
}

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

// ── trouble reporting ────────────────────────────────────────────────
// When nothing could be played, listeners hear why ("none": no speech in
// this browser, "silent": the phone's voice didn't start). A sentence that
// plays clears it again.
const troubleListeners = new Set();
let trouble = null;
function setTrouble(t) {
  if (t === trouble) return;
  trouble = t;
  troubleListeners.forEach(f => f(t));
}
export const speechTrouble = () => trouble;
export function onSpeechTrouble(f) {
  troubleListeners.add(f);
  return () => troubleListeners.delete(f);
}

function utterance(text, rate, withVoice = true) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "de-DE";
  u.rate = rate;
  const v = withVoice ? germanVoice() : null;
  if (v) u.voice = v;
  return u;
}

// The utterance playing now. Keeping a reference stops Chrome from
// garbage-collecting it mid-sentence, which loses its end event.
let current = null;

// How long a sentence may take to start before we call it stuck. The
// last try waits longer: a voice fetched over the network can be slow.
const START_WAIT = 1500;
const LAST_WAIT = 3500;

/**
 * Stops whatever is playing and plays u. Chrome sometimes drops an
 * utterance queued in the same tick as cancel(), so after stopping
 * something we wait a moment. With nothing playing we speak right away,
 * which keeps the tap's "user gesture" that iPhones need to allow sound.
 *
 * If u errors or hasn't started after a moment, it is played once more
 * without a chosen voice (retry() makes that copy). The copy's own
 * handlers come from retry, so the caller's onend/onerror still work.
 */
function play(u, retry, wait = START_WAIT) {
  const synth = window.speechSynthesis;
  const busy = synth.speaking || synth.pending;
  current = u;
  let started = false;
  let gaveUp = false;
  const fail = () => {
    if (started || gaveUp || current !== u) return;
    gaveUp = true;
    clearTimeout(watch);
    const again = retry?.();
    if (again) {
      synth.cancel();
      setTimeout(() => current === u && play(again, null, LAST_WAIT), 80);
    } else {
      setTrouble("silent");
      u.onfailed?.();
    }
  };
  const watch = setTimeout(fail, wait + (busy ? 80 : 0));
  u.addEventListener("start", () => {
    started = true;
    clearTimeout(watch);
    setTrouble(null);
  });
  u.addEventListener("error", e => {
    if (e?.error === "interrupted" || e?.error === "canceled") {
      clearTimeout(watch);
      return;
    }
    fail();
  });
  if (busy) synth.cancel();
  if (synth.paused) synth.resume();
  if (busy) setTimeout(() => current === u && synth.speak(u), 80);
  else synth.speak(u);
}

export function speak(text, rate = 0.95) {
  if (!text) return;
  if (!canSpeak()) {
    setTrouble("none");
    return;
  }
  try {
    const u = utterance(text, rate);
    play(u, () => (u.voice ? utterance(text, rate, false) : null));
  } catch {
    setTrouble("none");
  }
}

/**
 * Reads text aloud and calls onEnd when it has finished. Being cut off by
 * another sentence (or the returned stop function) doesn't count as
 * finishing. With no speech at all, onEnd comes after a short pause.
 */
export function speakThen(text, onEnd, rate = 0.95) {
  if (!canSpeak() || !text) {
    if (text) setTrouble("none");
    const t = setTimeout(() => onEnd?.(), 400);
    return () => clearTimeout(t);
  }
  let stopped = false;
  let first = null;
  let playing = null;
  const mine = u => current === u || current === first;
  const wire = u => {
    playing = u;
    u.onend = () => {
      if (!stopped && mine(u)) onEnd?.();
    };
    // Errors are handled by play(): it retries, then calls onfailed.
    u.onfailed = () => {
      if (!stopped) setTimeout(() => onEnd?.(), 400);
    };
    return u;
  };
  try {
    first = wire(utterance(text, rate));
    play(first, () => (first.voice ? wire(utterance(text, rate, false)) : null));
  } catch {
    const t = setTimeout(() => onEnd?.(), 400);
    return () => clearTimeout(t);
  }
  return () => {
    stopped = true;
    if (current === first || current === playing) {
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
