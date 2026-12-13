// Everything LimberFox remembers: your focus areas and routine settings,
// the days you did a routine, and your self-check results. Saved in this
// browser and, when signed in, to the ClusterFox account.

import { checkById } from "../data/checks.js";
import { cleanOptions, MINUTES } from "../model/routine.js";

export const STORAGE_KEY = "limberfox-data-v1";
export const MAX_RESULTS = 400;
export const MAX_DAYS = 400;
export const BREAK_EVERY = [0, 30, 45, 60, 90];

export function emptyData() {
  return {
    version: 1,
    prefs: { ...cleanOptions({}), unit: "in", time: null, breakEvery: 0, sound: true, setupAt: null },
    log: {},
    results: [],
    updatedAt: null,
  };
}

const isObject = v => Boolean(v && typeof v === "object" && !Array.isArray(v));
export const isDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const ROUTINE_ID = /^(today|preset:[a-z-]{1,30}|area:[a-zA-Z]{1,30})$/;

export function cleanResult(r) {
  if (!isObject(r) || !checkById.has(r.check) || !isDay(r.day) || !Number.isFinite(r.value)) return null;
  const check = checkById.get(r.check);
  let value = r.value;
  if (check.kind === "grade" && ![0, 1, 2].includes(value)) return null;
  if (check.kind === "secs" && (value < 0 || value > 1200)) return null;
  if (check.kind === "length" && (value < -100 || value > 100 || (!check.signed && value < 0))) return null;
  value = Math.round(value * 10) / 10;
  return {
    id: typeof r.id === "string" && r.id ? r.id.slice(0, 40) : `r${Math.random().toString(36).slice(2, 8)}`,
    day: r.day,
    check: r.check,
    side: check.perSide && (r.side === "left" || r.side === "right") ? r.side : null,
    value,
  };
}

function cleanLog(raw) {
  if (!isObject(raw)) return {};
  const days = Object.keys(raw).filter(isDay).sort().slice(-MAX_DAYS);
  const out = {};
  for (const day of days) {
    const e = raw[day];
    if (!isObject(e)) continue;
    const routines = Array.isArray(e.routines) ? [...new Set(e.routines.filter(id => typeof id === "string" && ROUTINE_ID.test(id)))].slice(0, 30) : [];
    const minutes = Number.isFinite(e.minutes) ? Math.max(0, Math.min(600, Math.round(e.minutes))) : 0;
    if (routines.length) out[day] = { routines, minutes };
  }
  return out;
}

export function normalizeData(raw) {
  const base = emptyData();
  if (!isObject(raw)) return base;
  const p = isObject(raw.prefs) ? raw.prefs : {};
  return {
    ...base,
    prefs: {
      ...cleanOptions(p),
      minutes: MINUTES.includes(p.minutes) ? p.minutes : 10,
      unit: p.unit === "cm" ? "cm" : "in",
      time: typeof p.time === "string" && /^\d{2}:\d{2}$/.test(p.time) ? p.time : null,
      breakEvery: BREAK_EVERY.includes(p.breakEvery) ? p.breakEvery : 0,
      sound: p.sound !== false,
      setupAt: isDay(p.setupAt) ? p.setupAt : null,
    },
    log: cleanLog(raw.log),
    results: Array.isArray(raw.results)
      ? raw.results.map(cleanResult).filter(Boolean).sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, MAX_RESULTS)
      : [],
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  };
}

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
