// What LimberFox puts on the TaskFox calendar: once you've set up your
// routine, one daily routine on each day (at your usual time, if you set
// one). Tapping it opens the routine ready to start.

import { normalizeData } from "../state/limberStore.js";
import { addDays, todaysRoutine, toIsoDay } from "./routine.js";
import { areaById } from "../data/areas.js";

export const TODAY_HREF = "/limber?play=today";

export function planItems(raw, from, to, today = toIsoDay(new Date())) {
  const data = normalizeData(raw);
  const { prefs } = data;
  if (!prefs.setupAt) return [];
  const out = [];
  let day = from < prefs.setupAt ? prefs.setupAt : from;
  for (let guard = 0; day <= to && guard < 400; guard++, day = addDays(day, 1)) {
    const r = todaysRoutine(prefs, day);
    const done = Boolean(data.log[day]?.routines.includes("today"));
    out.push({
      id: `d:${day}`,
      day,
      time: prefs.time,
      title: "Mobility routine",
      detail: [`about ${r.minutes} min`, r.focus.map(id => areaById.get(id).short.toLowerCase()).join(", ")].join(" · "),
      href: day === today ? TODAY_HREF : "/limber",
      action: day <= today && !done ? "Start" : "Open",
      done,
    });
  }
  return out;
}

export function launchTargets(raw) {
  const data = normalizeData(raw);
  return [
    { id: "today", title: data.prefs.setupAt ? "Today's mobility routine" : "Set up a mobility routine", href: data.prefs.setupAt ? TODAY_HREF : "/limber" },
    { id: "desk", title: "Desk reset", href: "/limber?play=preset:desk-sit" },
    { id: "morning", title: "Morning unstiffen", href: "/limber?play=preset:morning" },
    { id: "evening", title: "Evening unwind", href: "/limber?play=preset:evening" },
    { id: "checks", title: "Mobility self-checks", href: "/limber?tab=checks" },
  ];
}
