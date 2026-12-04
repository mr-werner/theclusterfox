// Level-by-level progress for the Today screen.

import { LEVELS, unitsByLevel } from "../data/path.js";
import { nouns } from "../data/nouns.js";
import { LT_TRACKS } from "../data/languageTransfer.js";

export const KNOWN = 2; // a word counts as known at this strength

export function levelProgress(data) {
  return LEVELS.map(level => {
    const units = unitsByLevel[level.id];
    const passed = units.filter(u => data.units[u.id]?.passed).length;
    const words = nouns.filter(n => n.level === level.id);
    const known = words.filter(n => (data.words[n.id]?.s ?? 0) >= KNOWN).length;
    // Units count for 70%, words for 30%.
    const share = units.length ? 0.7 * (passed / units.length) + 0.3 * (words.length ? known / words.length : 0) : 0;
    return { ...level, units: units.length, passed, words: words.length, known, share };
  });
}

/** The first unit not yet passed, in path order. */
export function nextUnit(data) {
  for (const level of LEVELS) for (const u of unitsByLevel[level.id]) if (!data.units[u.id]?.passed) return u;
  return null;
}

/** The level you're working on: the first one not finished. */
export function currentLevel(progress) {
  return progress.find(l => l.passed < l.units) ?? progress[progress.length - 1];
}

export const ltDoneCount = data => Object.keys(data.lt.done).length;
export const ltShare = data => ltDoneCount(data) / LT_TRACKS;
