// Songs you write in KeysFox: each hand typed (or tapped in) in the same
// text form the built-in songs use, checked, and turned into a song.
import { barBeats, makeSong } from "./song.js";

export const TIME_SIGS = [
  [4, 4],
  [3, 4],
  [2, 4],
  [6, 8],
  [3, 8],
];
export const KEY_NAMES = { "-6": "G♭ / E♭m", "-5": "D♭ / B♭m", "-4": "A♭ / Fm", "-3": "E♭ / Cm", "-2": "B♭ / Gm", "-1": "F / Dm", 0: "C / Am", 1: "G / Em", 2: "D / Bm", 3: "A / F♯m", 4: "E / C♯m", 5: "B / G♯m", 6: "F♯ / D♯m" };

export const blankDraft = () => ({ id: null, title: "", composer: "", bpm: 90, timeSig: [4, 4], key: 0, pickup: 0, level: 1, right: "", left: "" });

/** The draft a written song was made from, to edit it again. */
export const draftOf = song => ({
  id: song.id,
  title: song.title ?? "",
  composer: song.composer ?? "",
  bpm: song.bpm ?? 90,
  timeSig: song.timeSig ?? [4, 4],
  key: song.key ?? 0,
  pickup: song.pickup ?? 0,
  level: song.level ?? 1,
  right: song.draft?.right ?? "",
  left: song.draft?.left ?? "",
});

const handBeats = (notes, hand) => notes.filter(n => n.hand === hand).reduce((m, n) => Math.max(m, n.t + n.d), 0);

// The same tokens parseVoice reads; anything else in a hand is a typo.
const TOKEN = /\[[^\]]+\](?:\/[\d.]+)?(?::\d)?|[A-Ga-gr][#b♯♭]*-?\d*(?:\/[\d.]+)?(?::\d)?|\|/g;
export function strayText(text) {
  const left = (text || "").replace(TOKEN, " ").trim();
  return left ? left.split(/\s+/)[0] : null;
}

let seq = 0;
/**
 * Check a draft and build the song.
 * Returns { song, problems, bars: { R, L } }; song is null when something
 * stops it playing.
 */
export function buildWritten(draft, { now = Date.now() } = {}) {
  const problems = [];
  const timeSig = Array.isArray(draft.timeSig) ? draft.timeSig : [4, 4];
  const bar = barBeats({ timeSig });
  const pickup = Math.max(0, Number(draft.pickup) || 0);
  let song = null;
  const bars = { R: 0, L: 0 };
  for (const h of ["right", "left"]) {
    const stray = strayText(draft[h]);
    if (stray) problems.push(`Can't read "${stray}" in the ${h} hand. Notes look like C4/1.`);
  }
  if (problems.length) return { song: null, problems, bars };
  try {
    song = makeSong({
      id: draft.id || `w${now.toString(36)}${(seq++).toString(36)}`,
      title: (draft.title || "").trim().slice(0, 80) || "My song",
      composer: (draft.composer || "").trim().slice(0, 80),
      bpm: Math.round(Math.min(240, Math.max(30, Number(draft.bpm) || 90))),
      timeSig,
      key: Math.max(-7, Math.min(7, Math.round(Number(draft.key) || 0))),
      pickup,
      level: Math.max(1, Math.min(4, Math.round(Number(draft.level) || 1))),
      right: draft.right || "",
      left: draft.left || "",
    });
  } catch (err) {
    problems.push(`${err.message.replace(/^Bad note/, "Can't read the note")}.`);
  }
  if (song) {
    for (const h of ["R", "L"]) bars[h] = Math.max(0, handBeats(song.notes, h) - pickup) / bar;
    if (!song.notes.length) problems.push("Add some notes to the right or left hand.");
    song = { ...song, source: "written", draft: { right: draft.right || "", left: draft.left || "" } };
  }
  return { song: problems.length ? null : song, problems, bars };
}
