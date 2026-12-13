// Reading self-check results: formatting, how a result compares with the
// target, and the latest and first result for each check and side.

import { checkById } from "../data/checks.js";

const IN = 2.54;

export function fmtValue(check, value, unit = "in") {
  if (check.kind === "grade") return ["Needs work", "Getting there", "Good"][value] ?? "";
  if (check.kind === "secs") return `${Math.round(value)} s`;
  const v = unit === "in" ? Math.round((value / IN) * 10) / 10 : Math.round(value * 10) / 10;
  const sign = check.signed && v > 0 ? "+" : "";
  return `${sign}${v} ${unit}`;
}

export const toCm = (v, unit) => (unit === "in" ? v * IN : v);
export const fromCm = (cm, unit) => (unit === "in" ? cm / IN : cm);

/** 0 needs work, 1 getting there, 2 good. */
export function rating(check, value) {
  if (check.kind === "grade") return value;
  if (value >= check.target) return 2;
  const near = check.kind === "secs" ? check.target * 0.6 : check.target - (check.signed ? 8 : 4);
  return value >= near ? 1 : 0;
}

/** For each check: { [side|"both"]: { latest, first } }. Results are newest first. */
export function summarize(results) {
  const out = new Map();
  for (const r of results) {
    if (!checkById.has(r.check)) continue;
    const key = r.side ?? "both";
    const byCheck = out.get(r.check) ?? {};
    const s = byCheck[key] ?? { latest: r, first: r, count: 0 };
    if (r.day > s.latest.day) s.latest = r;
    if (r.day <= s.first.day) s.first = r;
    s.count += 1;
    byCheck[key] = s;
    out.set(r.check, byCheck);
  }
  return out;
}

/** Areas whose latest check isn't "good" yet, worst first. */
export function areasToWork(results) {
  const worst = new Map();
  for (const [checkId, sides] of summarize(results)) {
    const check = checkById.get(checkId);
    for (const s of Object.values(sides)) {
      const r = rating(check, s.latest.value);
      if (r < 2) worst.set(check.area, Math.min(worst.get(check.area) ?? 2, r));
    }
  }
  return [...worst.entries()].sort((a, b) => a[1] - b[1]).map(([area]) => area);
}
