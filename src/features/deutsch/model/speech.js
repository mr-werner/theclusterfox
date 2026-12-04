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
