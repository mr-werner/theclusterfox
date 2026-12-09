// Everything DeutschFuchs remembers: which Language Transfer track you're on,
// unit check results, daily practice counts, accuracy per skill, how
// well you know each noun, the questions you switched off because you
// know them (off) and the questions you got wrong (missed). Saved in this browser and, when signed in, to
// the ClusterFox account (table deutsch_user_data).

import { LT_TRACKS } from "../data/languageTransfer.js";
import { unitsById } from "../data/path.js";
import { nounsById } from "../data/nouns.js";
import { saySoundById } from "../data/pronounce.js";
import { mediaById } from "../data/media.js";

export const STORAGE_KEY = "deutschfox-data-v1";
export const SKILLS = ["nom", "akk", "dat", "gen", "gender", "adj", "rel", "prep", "verb", "sound", "prefix", "phrase", "quiz", "order", "write", "listen", "speak", "read", "card"];
const MAX_DAYS = 400;
const MAX_TOOLS = 300;
const TOOL_ID = /^[a-z0-9:_-]{1,80}$/;
const MAX_OFF = 5000;
const MAX_MISSED = 150;
/** Right answers in a row that take a question off the missed list. */
export const CLEAR_AFTER = 2;
const MAX_PLAN_DAYS = 120;
const PLAN_STEP = /^[a-z]{2,12}$/;
const MAX_TALK = 600;
const PLAN_LEVELS = ["A1", "A2", "B1", "B2", "C1"];
const isKey = v => typeof v === "string" && v.length > 0 && v.length <= 200 && [...v].every(c => c.charCodeAt(0) >= 32);

export function emptyData() {
  return {
    version: 1,
    lt: { track: 1, done: {} },
    units: {},
    days: {},
    skills: {},
    words: {},
    tools: {},
    off: {},
    missed: {},
    star: {},
    said: {},
    plan: {},
    talks: {},
    fav: {},
    prefs: { goal: 30, speak: true, rapid: false, minutes: 30, level: null },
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

  const off = {};
  if (isObject(raw.off)) {
    for (const [id, d] of Object.entries(raw.off).slice(0, MAX_OFF)) if (isKey(id) && isDay(d)) off[id] = d;
  }

  // Words marked for extra practice.
  const star = {};
  if (isObject(raw.star)) for (const [id, d] of Object.entries(raw.star)) if (nounsById.has(id) && isDay(d)) star[id] = d;

  // Sounds you've ticked off as mastered.
  const said = {};
  if (isObject(raw.said)) for (const [id, d] of Object.entries(raw.said)) if (saySoundById.has(id) && isDay(d)) said[id] = d;

  const missed = {};
  if (isObject(raw.missed)) {
    const entries = Object.entries(raw.missed).filter(([k, m]) => isKey(k) && isObject(m) && isDay(m.d));
    entries.sort((a, b) => b[1].d.localeCompare(a[1].d));
    for (const [k, m] of entries.slice(0, MAX_MISSED)) {
      missed[k] = {
        n: Math.max(1, count(m.n)),
        ok: Math.min(CLEAR_AFTER - 1, count(m.ok)),
        d: m.d,
        tool: typeof m.tool === "string" && TOOL_ID.test(m.tool) ? m.tool : null,
        item: isKey(m.item) ? m.item : null,
        q: snapshot(m.q),
      };
    }
  }

  // Daily plan steps ticked off, by day.
  const plan = {};
  if (isObject(raw.plan)) {
    const keys = Object.keys(raw.plan).filter(isDay).sort().slice(-MAX_PLAN_DAYS);
    for (const k of keys) {
      if (!isObject(raw.plan[k])) continue;
      const steps = Object.keys(raw.plan[k]).filter(id => PLAN_STEP.test(id)).slice(0, 12);
      if (steps.length) plan[k] = Object.fromEntries(steps.map(id => [id, 1]));
    }
  }

  // Minutes of real conversation, by day.
  const talks = {};
  if (isObject(raw.talks)) {
    const keys = Object.keys(raw.talks).filter(isDay).sort().slice(-MAX_DAYS);
    for (const k of keys) {
      const m = count(raw.talks[k]);
      if (m > 0) talks[k] = Math.min(MAX_TALK, m);
    }
  }

  // Media saved as favorites.
  const fav = {};
  if (isObject(raw.fav)) for (const [id, d] of Object.entries(raw.fav)) if (mediaById.has(id) && isDay(d)) fav[id] = d;

  const prefs = isObject(raw.prefs) ? raw.prefs : {};
  return {
    ...base,
    lt: { track, done },
    units,
    days,
    skills,
    words,
    tools,
    off,
    missed,
    star,
    said,
    plan,
    talks,
    fav,
    prefs: {
      goal: [10, 20, 30, 50, 80].includes(prefs.goal) ? prefs.goal : 30,
      speak: prefs.speak !== false,
      rapid: prefs.rapid === true,
      minutes: [15, 30, 60].includes(prefs.minutes) ? prefs.minutes : 30,
      level: PLAN_LEVELS.includes(prefs.level) ? prefs.level : null,
    },
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

// ── pure updates ─────────────────────────────────────────────────────

const text = (v, max = 400) => (typeof v === "string" ? v.slice(0, max) : undefined);

/** What the missed list keeps of a question: enough to show it and ask it again. */
export function snapshot(q) {
  if (!isObject(q)) return {};
  const out = {};
  for (const f of ["kind", "skill", "prompt", "before", "after", "cue", "gloss", "answer", "why", "say", "level", "picked", "nounId", "item"]) {
    const v = text(q[f]);
    if (v !== undefined) out[f] = v;
  }
  if (Array.isArray(q.choices)) out.choices = q.choices.filter(c => typeof c === "string").slice(0, 10).map(c => c.slice(0, 200));
  if (q.sayPrompt === true) out.sayPrompt = true;
  return out;
}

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
  if (isKey(q.key)) {
    const m = data.missed?.[q.key];
    if (!correct) {
      const rest = { ...data.missed };
      delete rest[q.key];
      // Newest first, so the oldest drop off when the list is full.
      const entries = [[q.key, { n: (m?.n ?? 0) + 1, ok: 0, d: today, tool: q.tool && TOOL_ID.test(q.tool) ? q.tool : m?.tool ?? null, item: isKey(q.item) ? q.item : m?.item ?? null, q: snapshot({ ...q, ...(q.show ?? {}) }) }], ...Object.entries(rest)];
      next.missed = Object.fromEntries(entries.slice(0, MAX_MISSED));
    } else if (m) {
      const rest = { ...data.missed };
      if (m.ok + 1 >= CLEAR_AFTER) delete rest[q.key];
      else rest[q.key] = { ...m, ok: m.ok + 1 };
      next.missed = rest;
    }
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

/** Switch items off (I know these) or back on. */
export function setItemsOff(data, ids, isOff, today) {
  const off = { ...data.off };
  for (const id of ids) {
    if (!isKey(id)) continue;
    if (isOff) off[id] = today;
    else delete off[id];
  }
  return { ...data, off };
}

/** Mark nouns for extra practice, or take them off the list. */
export function setStarred(data, ids, isStarred, today) {
  const star = { ...data.star };
  for (const id of ids) {
    if (!nounsById.has(id)) continue;
    if (isStarred) star[id] = today;
    else delete star[id];
  }
  return { ...data, star };
}

/** Tick a sound off as mastered, or put it back in practice. */
export function setSaid(data, id, mastered, today) {
  if (!saySoundById.has(id)) return data;
  const said = { ...data.said };
  if (mastered) said[id] = today;
  else delete said[id];
  return { ...data, said };
}

/** Tick a step of a day's plan off, or back on. */
export function setPlanStep(data, day, id, done) {
  if (!isDay(day) || !PLAN_STEP.test(id)) return data;
  const steps = { ...(data.plan?.[day] ?? {}) };
  if (done) steps[id] = 1;
  else delete steps[id];
  const plan = { ...data.plan };
  if (Object.keys(steps).length) plan[day] = steps;
  else delete plan[day];
  return { ...data, plan };
}

/** Add minutes of real conversation to a day (negative takes them off). */
export function logTalk(data, day, minutes) {
  if (!isDay(day) || !Number.isFinite(minutes)) return data;
  const next = Math.max(0, Math.min(MAX_TALK, (data.talks?.[day] ?? 0) + Math.round(minutes)));
  const talks = { ...data.talks };
  if (next) talks[day] = next;
  else delete talks[day];
  return { ...data, talks };
}

/** Save a media item as a favorite, or take it off. */
export function setFav(data, id, on, today) {
  if (!mediaById.has(id)) return data;
  const fav = { ...data.fav };
  if (on) fav[id] = today;
  else delete fav[id];
  return { ...data, fav };
}

/** Take questions off the missed list (no keys: all of them). */
export function forgetMissed(data, keys = null) {
  if (!keys) return { ...data, missed: {} };
  const missed = { ...data.missed };
  for (const k of keys) delete missed[k];
  return { ...data, missed };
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
