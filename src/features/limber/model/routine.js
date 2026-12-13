// Builds LimberFox routines. Today's routine mixes the areas you picked,
// opening each up first (mobility, then stretches) and waking it up after
// (activation, then strength), and fills the minutes you have. It turns
// with the date, so each day leads with a different area and different
// moves while the routine stays the same all day on every device.

import { AREAS, DEFAULT_FOCUS, areaById } from "../data/areas.js";
import { deskFriendly, moves, movesById } from "../data/moves.js";

export const MINUTES = [5, 10, 15, 20];
export const LEVELS = [
  { id: 1, name: "New to this", blurb: "Gentle moves, one set each" },
  { id: 2, name: "Some experience", blurb: "Adds harder moves and second sets" },
  { id: 3, name: "I move a lot", blurb: "Everything, with longer holds and extra sets" },
];
const TYPE_ORDER = { mobility: 0, stretch: 1, activate: 2, strength: 3 };

export const toIsoDay = d => {
  const x = d instanceof Date ? d : new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
export const addDays = (day, n) => {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return toIsoDay(d);
};
/** Whole days since 1 Jan 2026, used to turn the routine each day. */
export const dayNumber = day => Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse("2026-01-01T12:00:00Z")) / 86400000);

const rotate = (list, n) => (list.length ? list.map((_, i) => list[(i + (((n % list.length) + list.length) % list.length)) % list.length]) : list);

export function cleanOptions(o = {}) {
  const focus = Array.isArray(o.focus) ? [...new Set(o.focus.filter(id => areaById.has(id)))] : [];
  return {
    focus: focus.length ? focus : [...DEFAULT_FOCUS],
    minutes: MINUTES.includes(o.minutes) ? o.minutes : 10,
    level: [1, 2, 3].includes(o.level) ? o.level : 1,
    desk: Boolean(o.desk),
    band: Boolean(o.band),
  };
}

/** One move as it appears in a routine, dosed for your level. */
export function itemFor(move, level = 1, { quick = false } = {}) {
  const d = move.dose;
  const builds = move.type === "activate" || move.type === "strength";
  let sets = level === 1 ? 1 : level === 3 && builds ? d.sets + 1 : d.sets;
  let secs = d.secs ?? null;
  let reps = d.reps ?? null;
  if (secs && level === 3 && move.type === "stretch") secs += 15;
  if (quick) {
    sets = 1;
    if (secs) secs = Math.min(secs, 20);
    if (reps) reps = Math.min(reps, 6);
  }
  const item = { id: move.id, sets, reps, secs, hold: d.hold ?? null, perSide: d.perSide };
  return { ...item, seconds: itemSeconds(item) };
}

/** About how long an item takes, with a few seconds to set up each side. */
export function itemSeconds(item) {
  const sides = item.perSide ? 2 : 1;
  const work = item.secs ?? (item.reps ?? 0) * (item.hold ? item.hold + 2 : 3);
  return item.sets * sides * (work + 8) + 8;
}

/** "2 × 12", "30 s each side", "8 × 5 s hold". */
export function doseText(item) {
  const side = item.perSide ? " each side" : "";
  const sets = item.sets > 1 ? `${item.sets} × ` : "";
  if (item.secs) return `${sets}${item.secs} s${side}`;
  const hold = item.hold ? ` (${item.hold} s hold)` : "";
  return `${sets}${item.reps}${hold}${side}`;
}

export const totalMinutes = items => Math.max(1, Math.round(items.reduce((s, i) => s + i.seconds, 0) / 60));

function usable(opts) {
  const base = m => m && m.level <= opts.level && (!opts.desk || deskFriendly(m)) && (opts.band || !m.gear.includes("band"));
  // Away from a desk, a desk stand-in gives way to the floor move it copies.
  return m => base(m) && (opts.desk || !m.deskFor || !base(movesById.get(m.deskFor)));
}

// Turn a list by up to its first three, so the best moves stay near the front.
const turnTop = (list, n) => rotate(list, list.length ? n % Math.min(list.length, 3) : 0);

const byType = (a, b) => TYPE_ORDER[movesById.get(a.id).type] - TYPE_ORDER[movesById.get(b.id).type];

/**
 * A routine for these areas that fits the minutes. n turns which area leads
 * and which moves come first.
 */
export function fillRoutine(opts, n = 0) {
  const ok = usable(opts);
  const areas = rotate(opts.focus.map(id => areaById.get(id)).filter(Boolean), n);
  const pools = areas.map(a => ({
    open: turnTop(a.open.map(id => movesById.get(id)).filter(ok), n),
    wake: turnTop(a.wake.map(id => movesById.get(id)).filter(ok), n),
  }));
  const budget = opts.minutes * 60;
  const used = new Set();
  const items = [];
  let total = 0;
  const add = move => {
    const item = itemFor(move, opts.level);
    if (total + item.seconds > budget * 1.12 && items.length) return false;
    used.add(move.id);
    items.push(item);
    total += item.seconds;
    return true;
  };

  // A whole-spine warm-up when there's time for one.
  if (opts.minutes >= 10) {
    const warm = movesById.get(opts.desk ? "seated-cat-cow" : "cat-cow");
    if (ok(warm)) add(warm);
  }

  // Take turns: each area gets an opener and a waker per round.
  for (let round = 0; round < 12 && total < budget * 0.88; round++) {
    let added = false;
    for (const pool of pools) {
      for (const kind of ["open", "wake"]) {
        if (total >= budget * 0.88) break;
        const next = pool[kind].find(m => !used.has(m.id));
        if (next && add(next)) added = true;
        else if (next) used.add(next.id); // too long for what's left; try the next one
      }
    }
    if (!added && pools.every(p => [...p.open, ...p.wake].every(m => used.has(m.id)))) break;
  }

  // Nothing fit the filters (say, desk-only and a floor-heavy area): fall back
  // to anything usable for those areas, then anything usable at all.
  if (!items.length) {
    const fallback = moves.find(m => ok(m) && m.areas.some(a => opts.focus.includes(a))) ?? moves.find(ok) ?? moves[0];
    add(fallback);
  }
  return [...items].sort(byType);
}

export function todaysRoutine(prefs, day) {
  const opts = cleanOptions(prefs);
  const n = dayNumber(day);
  const items = fillRoutine(opts, n);
  const lead = rotate(opts.focus, n)[0];
  return {
    id: "today",
    title: "Today's routine",
    subtitle: `Leading with ${areaById.get(lead).short.toLowerCase()}`,
    focus: opts.focus,
    items,
    minutes: totalMinutes(items),
  };
}

/** A short routine for one area, the same every time. */
export function areaRoutine(areaId, prefs) {
  const area = areaById.get(areaId);
  if (!area) return null;
  const opts = cleanOptions({ ...prefs, focus: [areaId], minutes: 5 });
  const items = fillRoutine({ ...opts, desk: false }, 0);
  return { id: `area:${areaId}`, title: `${area.short} fix`, subtitle: area.name, focus: [areaId], items, minutes: totalMinutes(items) };
}

// Ready-made routines: short desk breaks and two longer bookends to the day.
export const PRESETS = [
  {
    id: "desk-sit",
    name: "Sitting reset",
    blurb: "Without leaving your chair",
    desk: true,
    quick: true,
    moves: ["seated-cat-cow", "chin-tuck", "seated-twist", "seated-figure-four"],
  },
  {
    id: "desk-stand",
    name: "Stand-up reset",
    blurb: "Next to your desk",
    desk: true,
    quick: true,
    moves: ["chest-opener", "standing-hip-flexor", "glute-squeeze", "side-bend"],
  },
  {
    id: "morning",
    name: "Morning unstiffen",
    blurb: "Before you sit down for the day",
    moves: ["cat-cow", "worlds-greatest", "hip-90-90", "glute-bridge", "wall-angel"],
  },
  {
    id: "evening",
    name: "Evening unwind",
    blurb: "Floor stretches after a long day",
    moves: ["childs-pose", "supine-twist", "figure-four", "lying-hamstring", "knees-to-chest"],
  },
];
export const presetById = new Map(PRESETS.map(p => [p.id, p]));

export function presetRoutine(id, prefs) {
  const p = presetById.get(id);
  if (!p) return null;
  const level = cleanOptions(prefs).level;
  const items = p.moves.map(mid => itemFor(movesById.get(mid), Math.min(level, 2), { quick: p.quick }));
  return { id: `preset:${id}`, title: p.name, subtitle: p.blurb, focus: [], items, minutes: totalMinutes(items) };
}

/** Any routine by the id used in links: today, preset:<id>, area:<id>. */
export function routineFor(id, prefs, day) {
  if (id === "today") return todaysRoutine(prefs, day);
  if (typeof id !== "string") return null;
  if (id.startsWith("preset:")) return presetRoutine(id.slice(7), prefs);
  if (id.startsWith("area:")) return areaRoutine(id.slice(5), prefs);
  return null;
}

/** Days in a row with any routine done, counting back from today (or yesterday). */
export function streak(log, today) {
  let day = log[today] ? today : addDays(today, -1);
  let n = 0;
  while (log[day]) {
    n += 1;
    day = addDays(day, -1);
  }
  return n;
}

export const AREA_IDS = AREAS.map(a => a.id);
