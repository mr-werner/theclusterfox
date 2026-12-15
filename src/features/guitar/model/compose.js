// Checks a song being written in the Write tab: how long it is, and anything
// that would stop it playing.
import { barBeats, normalizeChord, parseChords, parseMelody } from "./arrange.js";

/** What the draft adds up to, and anything that stops it playing. */
export function checkDraft(d) {
  const out = { problems: [], notes: 0, melodyBars: 0, chordBars: 0, chords: "" };
  const len = barBeats(d.sig);
  const words = d.chords.split(/[\s|]+/).filter(Boolean);
  const unknown = words.filter(w => !normalizeChord(w));
  if (unknown.length) out.problems.push(`FretFox doesn't know the chord${unknown.length > 1 ? "s" : ""} ${[...new Set(unknown)].join(", ")}.`);
  out.chords = d.chords
    .split("|")
    .map(bar => bar.trim().split(/\s+/).filter(Boolean).map(w => normalizeChord(w) ?? w).join(" "))
    .filter(Boolean)
    .join(" | ");
  out.chordBars = d.chords ? parseChords(out.chords, d.sig).length : 0;
  if (d.melody.trim()) {
    try {
      const notes = parseMelody(d.melody, Number(d.pickup) || 0);
      out.notes = notes.length;
      let total = -(Number(d.pickup) || 0);
      let last = 1;
      for (const tok of d.melody.split(/[\s|]+/).filter(Boolean)) {
        const l = tok.split("/")[1];
        last = l === undefined ? last : Number(l);
        total += last;
      }
      out.melodyBars = total / len;
      const off = notes.find(n => n.midi < 40 || n.midi > 88);
      if (off) out.problems.push("A note is outside what a guitar can play (E2 to E6).");
    } catch (err) {
      out.problems.push(`${err.message}. Notes look like G4/1 (note, octave, then beats).`);
    }
  }
  if (!out.notes && !out.chordBars) out.problems.push("Add some chords or a melody.");
  return out;
}
