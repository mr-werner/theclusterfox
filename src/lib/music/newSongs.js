// Songs are added to the Guitar and Piano apps regularly. Each new built-in
// song carries the day it was added ("2026-12-15"), and is shown as new for
// a month.
export const NEW_FOR_DAYS = 30;

export function isNewSong(song, now = new Date(), days = NEW_FOR_DAYS) {
  if (!song?.added) return false;
  const t = Date.parse(`${song.added}T00:00:00`);
  return Number.isFinite(t) && now - t >= 0 && now - t < days * 864e5;
}
