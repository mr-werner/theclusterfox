// Everything DeutschFuchs remembers: which Language Transfer track you're on,
// unit check results, daily practice counts, accuracy per skill and how
// well you know each noun. Saved in this browser and, when signed in, to
// the ClusterFox account (table deutsch_user_data).

import { LT_TRACKS } from "../data/languageTransfer.js";
import { unitsById } from "../data/path.js";
import { nounsById } from "../data/nouns.js";

export const STORAGE_KEY = "deutschfox-data-v1";
export const SKILLS = ["nom", "akk", "dat", "gen", "gender", "adj", "rel", "prep", "verb", "sound", "phrase", "quiz", "order", "write", "listen", "speak", "read", "card"];
const MAX_DAYS = 400;
const MAX_TOOLS = 300;
const TOOL_ID = /^[a-z0-9:_-]{1,80}$/;

export function emptyData() {
  return {
    version: 1,
    lt: { track: 1, done: {} },
    units: {},
    days: {},
    skills: {},
    words: {},
    tools: {},
    prefs: { goal: 30, speak: true, rapid: false },
    updatedAt: null,
  };
}

const isObject = v => Boolean(v && typeof v === "object" && !Array.isArray(v));
const isDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const count = v => (Number.isFinite(v) && v >= 0 ? Math.min(Math.round(v), 1e7) : 0);

export function normalizeData(raw) {
  const base = emptyData();
  if (!isObject(raw)) return base;

  const lt = isObject(raw.lt) ? raw.lt : {};
  const done = {};
  if (isObject(lt.done)) for (const [k, v] of Object.entries(lt.done)) if (+k >= 1 && +k <= LT_TRACKS && isDay(v)) done[+k] = v;
  const track = Number.isInteger(lt.track) && lt.track >= 1 && lt.track <= LT_TRACKS ? lt.track : 1;

  const units = {};
  if (isObject(raw.units)) {
    for (const [id, u] of Object.entries(raw.units)) {
      if (!unitsById.has(id) || !isObject(u)) continue;
      units[id] = { best: Math.min(100, count(u.best)), tries: count(u.tries), passed: isDay(u.passed) ? u.passed : null, last: isDay(u.last) ? u.last : null };
    }
  }

  const days = {};
  if (isObject(raw.days)) {
    const keys = Object.keys(raw.days).filter(isDay).sort().slice(-MAX_DAYS);
    for (const k of keys) if (isObject(raw.days[k])) days[k] = { n: count(raw.days[k].n), ok: count(raw.days[k].ok) };
  }

  const skills = {};
  if (isObject(raw.skills)) for (const s of SKILLS) if (isObject(raw.skills[s])) skills[s] = { n: count(raw.skills[s].n), ok: count(raw.skills[s].ok) };

  const words = {};
  if (isObject(raw.words)) {
    for (const [id, w] of Object.entries(raw.words)) {
      if (!nounsById.has(id) || !isObject(w)) continue;
      words[id] = { s: Math.min(5, count(w.s)), miss: Math.min(99, count(w.miss)), d: isDay(w.d) ? w.d : null };
    }
  }

  const tools = {};
  if (isObject(raw.tools)) {
    const entries = Object.entries(raw.tools).filter(([id, t]) => TOOL_ID.test(id) && isObject(t));
    entries.sort((a, b) => String(b[1].d ?? "").localeCompare(String(a[1].d ?? "")));
    for (const [id, t] of entries.slice(0, MAX_TOOLS)) tools[id] = { n: count(t.n), ok: count(t.ok), d: isDay(t.d) ? t.d : null };
  }

  const prefs = isObject(raw.prefs) ? raw.prefs : {};
  return {
    ...base,
    lt: { track, done },
    units,
    days,
    skills,
    words,
    tools,
    prefs: {
      goal: [10, 20, 30, 50, 80].includes(prefs.goal) ? prefs.goal : 30,
      speak: prefs.speak !== false,
      rapid: prefs.rapid === true,
    },
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

// ── pure updates ─────────────────────────────────────────────────────

/** One answered question. */
export function recordAnswer(data, q, correct, today) {
  const day = data.days[today] ?? { n: 0, ok: 0 };
  const skill = data.skills[q.skill] ?? { n: 0, ok: 0 };
  const next = {
    ...data,
    days: { ...data.days, [today]: { n: day.n + 1, ok: day.ok + (correct ? 1 : 0) } },
    skills: SKILLS.includes(q.skill) ? { ...data.skills, [q.skill]: { n: skill.n + 1, ok: skill.ok + (correct ? 1 : 0) } } : data.skills,
  };
  if (q.tool && TOOL_ID.test(q.tool)) {
    const t = data.tools?.[q.tool] ?? { n: 0, ok: 0, d: null };
    next.tools = { ...data.tools, [q.tool]: { n: t.n + 1, ok: t.ok + (correct ? 1 : 0), d: today } };
  }
  if (q.nounId && nounsById.has(q.nounId) && (q.kind === "gender" || q.kind === "case" || q.kind === "card")) {
    const w = data.words[q.nounId] ?? { s: 0, miss: 0, d: null };
    // Gender answers and flashcards move a word fastest; case answers nudge it.
    const step = q.kind === "case" ? 0 : 1;
    const s = correct ? Math.min(5, w.s + step) : Math.max(0, w.s - (q.kind === "gender" ? 2 : 1));
    next.words = { ...data.words, [q.nounId]: { s, miss: w.miss + (correct ? 0 : 1), d: today } };
  }
  return next;
}

/** A finished unit check. */
export function recordUnit(data, unitId, score, total, today, passScore) {
  const prev = data.units[unitId] ?? { best: 0, tries: 0, passed: null, last: null };
  const pct = Math.round((score / Math.max(1, total)) * 100);
  const passed = score >= passScore;
  return {
    ...data,
    units: { ...data.units, [unitId]: { best: Math.max(prev.best, pct), tries: prev.tries + 1, passed: prev.passed ?? (passed ? today : null), last: today } },
  };
}

/** The first track at or after n that isn't done yet. */
export function nextOpenTrack(done, from = 1) {
  for (let t = Math.max(1, from); t <= LT_TRACKS; t++) if (!done[t]) return t;
  for (let t = 1; t < from; t++) if (!done[t]) return t;
  return Math.min(from, LT_TRACKS);
}

export function setTrackDone(data, track, isDone, today) {
  const done = { ...data.lt.done };
  if (isDone) done[track] = today;
  else delete done[track];
  const nextTrack = isDone && track === data.lt.track ? nextOpenTrack(done, track + 1) : data.lt.track;
  return { ...data, lt: { track: nextTrack, done } };
}

export function setTrack(data, track) {
  return { ...data, lt: { ...data.lt, track: Math.min(LT_TRACKS, Math.max(1, track)) } };
}

// ── summaries ────────────────────────────────────────────────────────

const addDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Days in a row with practice, counting today if you've practiced. */
export function streak(days, today) {
  let day = days[today]?.n ? today : addDays(today, -1);
  let n = 0;
  while (days[day]?.n) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export const accuracy = s => (s && s.n ? s.ok / s.n : null);

export function loadData() {
  try {
    return normalizeData(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"));
  } catch {
    return emptyData();
  }
}

export function saveData(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked: keeps working for this visit.
  }
}
