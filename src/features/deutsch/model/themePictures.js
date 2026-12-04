// Which picture a word gets: an emoji, or the spot in a scene where it is drawn.

import { PICTURES } from "../data/pictures.js";
import { SCENES, sceneSpots } from "../data/scenes.js";

// Where each word is drawn: id → [{ sceneId, spot }].
const drawnAt = new Map();
for (const [sceneId, scene] of Object.entries(SCENES)) {
  for (const spot of sceneSpots(scene)) {
    if (spot.size) continue;
    if (!drawnAt.has(spot.id)) drawnAt.set(spot.id, []);
    drawnAt.get(spot.id).push({ sceneId, spot });
  }
}

/**
 * The best picture for a word, preferring how the group's own scene shows it:
 * { kind: "scene", sceneId, spot } | { kind: "emoji", emoji } | null.
 */
export function pictureFor(id, sceneId = null) {
  const own = sceneId && SCENES[sceneId] ? sceneSpots(SCENES[sceneId]).find(s => s.id === id) : null;
  if (own && !own.size) return { kind: "scene", sceneId, spot: own };
  if (own?.emoji) return { kind: "emoji", emoji: own.emoji };
  if (PICTURES[id]) return { kind: "emoji", emoji: PICTURES[id] };
  const drawn = drawnAt.get(id)?.[0];
  return drawn ? { kind: "scene", ...drawn } : null;
}

/**
 * Pictures for a group's words, one word per picture: when two words would
 * share one (die Oma, die Großmutter), only the first keeps it, so a
 * flashcard never has two right answers.
 */
export function groupPictures(group, entries) {
  const out = new Map();
  const used = new Set();
  for (const e of entries) {
    const pic = pictureFor(e.id, group?.scene);
    if (!pic) continue;
    const key = pic.kind === "emoji" ? pic.emoji : `${pic.sceneId}:${pic.spot.x},${pic.spot.y}`;
    if (used.has(key)) continue;
    used.add(key);
    out.set(e.id, pic);
  }
  return out;
}
