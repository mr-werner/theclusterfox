// The Fahrplan: one clear plan for each day, so practice always moves
// toward the real goal, speaking with natives.
//
// The method, in short (what research on adult language learning keeps
// finding):
//   1. Lots of input you mostly understand (listening and reading).
//   2. Speaking early and every day, out loud, even alone.
//   3. Retrieval and spaced review beat rereading: quiz yourself.
//   4. A little grammar often, tied to real sentences.
//   5. Real conversations with real people, from A2 on, every week.
//
// Each day has the same shape: warm up with review, one focus that
// changes by weekday, speak, and listen. The minutes setting (15, 30, 60)
// decides how many steps there are.

import { CONVERSATIONS } from "../data/conversations.js";
import { MEDIA, fitsLevel } from "../data/media.js";
import { suffixes } from "../data/endings.js";
import { LEVELS, UNITS } from "../data/path.js";
import { levelProgress, currentLevel, nextUnit } from "./progress.js";

export const convoTool = id => `convo:${id}`;
export const MINUTES = [15, 30, 60];
const LEVEL_IDS = LEVELS.map(l => l.id);
const li = l => LEVEL_IDS.indexOf(l);

/** Whole days since 1970 for an ISO day, for stable day-by-day rotation. */
export const dayNumber = iso => Math.floor(Date.parse(`${iso}T12:00:00Z`) / 864e5);
const weekday = iso => new Date(`${iso}T12:00:00Z`).getUTCDay(); // 0 = Sunday

/** The weekly rhythm. Index = JS weekday (0 Sunday). */
export const WEEK = [
  { day: "So", name: "Sunday", focus: "talk", title: "Real conversation", blurb: "Talk to a real person: a tandem partner, a tutor or a Stammtisch. No partner yet? Role-play two conversations and record yourself." },
  { day: "Mo", name: "Monday", focus: "learn", title: "New grammar", blurb: "Start the next unit on your path: read the notes, say the phrases out loud, practice." },
  { day: "Di", name: "Tuesday", focus: "speak", title: "Speaking day", blurb: "Role-play conversations and turn English into spoken German." },
  { day: "Mi", name: "Wednesday", focus: "words", title: "Words and genders", blurb: "The ending of the week, and topic words with their articles." },
  { day: "Do", name: "Thursday", focus: "check", title: "Finish the unit", blurb: "Practice the unit again and take its check. Passing moves your path on." },
  { day: "Fr", name: "Friday", focus: "input", title: "Listen and read", blurb: "A reading text and a dictation: train your ear and eye on whole sentences." },
  { day: "Sa", name: "Saturday", focus: "media", title: "Media day", blurb: "Watch or listen to something longer you enjoy, and shadow a few lines." },
];

/** The level the plan aims at: the learner's choice, or the path's current level. */
export function planLevel(data) {
  return data.prefs.level ?? currentLevel(levelProgress(data)).id;
}

/** A pick that changes every day but stays put all day. */
const rotate = (list, n) => (list.length ? list[((n % list.length) + list.length) % list.length] : null);

export function convosFor(level) {
  const near = CONVERSATIONS.filter(c => li(c.level) <= li(level) && li(c.level) >= li(level) - 1);
  return near.length ? near : CONVERSATIONS.filter(c => c.level === "A1");
}

/** Today's conversation: the ones not practiced before today come first. */
export function convoOfDay(data, level, today, offset = 0) {
  const list = convosFor(level);
  // Practiced today still counts as fresh, so the pick doesn't change once you've done it.
  const fresh = list.filter(c => !data.tools?.[convoTool(c.id)] || data.tools[convoTool(c.id)].d === today);
  return rotate(fresh.length ? fresh : list, dayNumber(today) + offset);
}

export function mediaFor(level, { watchOnly = true } = {}) {
  return MEDIA.filter(m => fitsLevel(m, level) && (!watchOnly || m.watch) && m.kind !== "radio");
}

export function mediaOfDay(data, level, today) {
  const favs = mediaFor(level).filter(m => data.fav?.[m.id]);
  const list = mediaFor(level);
  // Every third day it's one of your saved favorites, if you have any.
  if (favs.length && dayNumber(today) % 3 === 0) return rotate(favs, dayNumber(today));
  return rotate(list, dayNumber(today));
}

/** The ending to learn this week, stepping through the ones at or below your level. */
export function endingOfWeek(level, today) {
  const list = suffixes.filter(r => li(r.level) <= li(level));
  return rotate(list, Math.floor(dayNumber(today) / 7));
}

const toolToday = (data, id, today) => data.tools?.[id]?.d === today;

/**
 * Today's steps. Each step: { id, kind, title, detail, minutes, go, auto }
 *   go    what opening it does: { tab, … } | { tool } | { practice } | { convo } | { media }
 *   auto  true when the app can already see it's done today
 */
export function dailyPlan(data, today, opts = {}) {
  const level = opts.level ?? planLevel(data);
  const minutes = MINUTES.includes(data.prefs.minutes) ? data.prefs.minutes : 30;
  const day = WEEK[weekday(today)];
  const unit = nextUnit(data);
  const missed = Object.keys(data.missed ?? {}).length;
  const n = dayNumber(today);
  const steps = [];
  const short = minutes === 15;

  // 1. Warm up: review beats new material.
  if (missed >= 5) {
    steps.push({ id: "review", kind: "fix", title: `Fix ${Math.min(missed, 10)} missed questions`, detail: "Your mistakes, asked again. Two right in a row clears one.", minutes: short ? 3 : 5, go: { tab: "fehler" }, auto: false });
  } else if (n % 2 === 0) {
    steps.push({ id: "review", kind: "review", title: "Gender sprint", detail: "der, die or das, weakest words first.", minutes: short ? 3 : 5, go: { tool: "gender" }, auto: toolToday(data, "gender", today) });
  } else {
    steps.push({ id: "review", kind: "review", title: "Endungen quiz", detail: "Guess the gender from the ending, and from the last word of long words.", minutes: short ? 3 : 5, go: { tool: "endings" }, auto: toolToday(data, "endings", today) });
  }

  // 2. Today's focus.
  const convo = convoOfDay(data, level, today);
  const focus = day.focus;
  if ((focus === "learn" || focus === "check") && unit) {
    const unitDone = data.units[unit.id]?.last === today || toolToday(data, `unit:${unit.id}`, today);
    steps.push({
      id: "focus", kind: "learn",
      title: focus === "learn" ? `New unit: ${unit.title}` : `Unit check: ${unit.title}`,
      detail: focus === "learn" ? `${unit.level} · ${unit.goal} Read the notes, say every phrase out loud, then practice.` : `${unit.level} · Practice once more, then take the 10-question check. 8 right passes.`,
      minutes: short ? 7 : 15, go: { tab: "path", unit: unit.id }, auto: unitDone,
    });
  } else if (focus === "speak" || (focus === "talk" && li(level) < 1)) {
    steps.push({ id: "focus", kind: "speak", title: "Say it in German", detail: "See the English, say the German out loud, get checked.", minutes: short ? 7 : 10, go: { tool: "speak-say" }, auto: toolToday(data, "speak-say", today) });
  } else if (focus === "talk") {
    steps.push({ id: "focus", kind: "talk", title: "Talk with a real person", detail: "15 to 30 minutes with a tandem partner or tutor. Log it here when you're done. No partner today? Role-play two conversations instead.", minutes: short ? 10 : 30, go: { tab: "fahrplan", section: "talk" }, auto: (data.talks?.[today] ?? 0) > 0 });
  } else if (focus === "words") {
    const rule = endingOfWeek(level, today);
    steps.push({ id: "focus", kind: "words", title: `Ending of the week: ${rule.end} → ${{ m: "der", f: "die", n: "das" }[rule.gender]}`, detail: `${rule.tip} Read it in Endungen, then drill it.`, minutes: short ? 7 : 10, go: { practice: { kind: "ending", rules: [rule.id] }, title: `Endungen: ${rule.end}`, tool: "endings-week" }, auto: toolToday(data, "endings-week", today) });
  } else if (focus === "input") {
    steps.push({ id: "focus", kind: "input", title: "Diktat: listen and type", detail: `Hear ${level} sentences, write what you heard.`, minutes: short ? 7 : 10, go: { tool: "dictation" }, auto: toolToday(data, "dictation", today) });
  } else {
    const m = mediaOfDay(data, level, today);
    steps.push({ id: "focus", kind: "media", title: `Watch or listen: ${m?.title ?? "something in German"}`, detail: `${m?.use ?? ""} Then shadow three lines you liked.`, minutes: short ? 10 : 25, go: { media: m?.id }, auto: false });
  }

  // 3. Speak: one conversation a day, out loud.
  if (convo) steps.push({ id: "speak", kind: "speak", title: `Gespräch: ${convo.title}`, detail: `${convo.level} · Role-play it out loud. You're the ${convo.roles.a[1].toLowerCase()}.`, minutes: 5, go: { convo: convo.id }, auto: toolToday(data, convoTool(convo.id), today) });

  // 4. Listen: input you mostly understand.
  if (!short && focus !== "media") {
    const m = mediaOfDay(data, level, today);
    if (m) steps.push({ id: "listen", kind: "listen", title: `Listen: ${m.title}`, detail: m.use, minutes: 10, go: { media: m.id }, auto: false });
  }

  // 5. Longer days: the audio course and a little writing.
  if (minutes >= 60) {
    steps.push({ id: "lt", kind: "lt", title: `Language Transfer, track ${data.lt.track}`, detail: "Pause before every answer and say it out loud.", minutes: 10, go: { tab: "audio" }, auto: Object.values(data.lt.done ?? {}).includes(today) });
    steps.push({ id: "write", kind: "write", title: "Schreiben: type it in German", detail: "English sentence in, your German out, checked word by word.", minutes: 10, go: { tool: "write" }, auto: toolToday(data, "write", today) });
  }

  const marks = data.plan?.[today] ?? {};
  return { level, minutes, day, steps: steps.map(s => ({ ...s, done: Boolean(s.auto || marks[s.id]) })) };
}

/**
 * More to do after today's plan, for going at your own pace: the next
 * units on the path, more conversations, another thing to listen to and
 * the next ending. Same step shape as dailyPlan (ids start with "x").
 */
export function extraSteps(data, today, opts = {}) {
  const level = opts.level ?? planLevel(data);
  const plan = opts.plan ?? dailyPlan(data, today, { level });
  const inPlan = new Set(plan.steps.map(s => s.go.unit ?? s.go.convo ?? s.go.media).filter(Boolean));
  const n = dayNumber(today);
  const out = [];

  const planUnit = plan.steps.some(s => s.go.unit);
  const units = UNITS.filter(u => !data.units[u.id]?.passed && !inPlan.has(u.id)).slice(0, 2);
  units.forEach((u, i) => {
    const touched = data.units[u.id]?.last === today || toolToday(data, `unit:${u.id}`, today);
    out.push({ id: `xunit${i}`, kind: "learn", title: `${i === 0 ? (planUnit ? "After that" : "Next unit") : "Then"}: ${u.title}`, detail: `${u.level} · ${u.goal}`, minutes: 15, go: { tab: "path", unit: u.id }, done: touched });
  });

  const convos = convosFor(level);
  const fresh = convos.filter(c => !inPlan.has(c.id) && (!data.tools?.[convoTool(c.id)] || data.tools[convoTool(c.id)].d === today));
  const pool = fresh.length ? fresh : convos.filter(c => !inPlan.has(c.id));
  for (let k = 0; k < Math.min(2, pool.length); k++) {
    const c = rotate(pool, n + k);
    if (out.some(s => s.go.convo === c.id)) continue;
    out.push({ id: `xconvo${k}`, kind: "speak", title: `Gespräch: ${c.title}`, detail: `${c.level} · Role-play it, then switch roles.`, minutes: 5, go: { convo: c.id }, done: toolToday(data, convoTool(c.id), today) });
  }

  const media = mediaFor(level).filter(m => !inPlan.has(m.id));
  const m = rotate(media, n + 1);
  if (m) out.push({ id: "xlisten", kind: "listen", title: `Listen: ${m.title}`, detail: m.use, minutes: 15, go: { media: m.id }, done: false });

  const rule = endingOfWeek(level, addDaysIso(today, 7));
  if (rule) out.push({ id: "xending", kind: "words", title: `Ending: ${rule.end} → ${{ m: "der", f: "die", n: "das" }[rule.gender]}`, detail: rule.tip, minutes: 5, go: { practice: { kind: "ending", rules: [rule.id] }, title: `Endungen: ${rule.end}`, tool: "endings-more" }, done: toolToday(data, "endings-more", today) });

  out.push({ id: "xsay", kind: "speak", title: "Say it in German", detail: "English in, spoken German out. As many as you like.", minutes: 10, go: { tool: "speak-say" }, done: toolToday(data, "speak-say", today) });
  return out;
}

const addDaysIso = (iso, k) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + k);
  return d.toISOString().slice(0, 10);
};

/** How many plan steps were done on each of the last n days, oldest first (end: the last day shown). */
export function planHistory(data, today, n = 7, end = today) {
  const out = [];
  const base = new Date(`${end}T12:00:00Z`);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    out.push({ iso, done: Object.keys(data.plan?.[iso] ?? {}).length, talk: data.talks?.[iso] ?? 0, answers: data.days?.[iso]?.n ?? 0, wd: WEEK[d.getUTCDay()].day });
  }
  return out;
}

/** This week, Monday to Sunday. */
export function planWeek(data, today) {
  const d = new Date(`${today}T12:00:00Z`);
  const toSunday = (7 - d.getUTCDay()) % 7;
  d.setUTCDate(d.getUTCDate() + toSunday);
  return planHistory(data, today, 7, d.toISOString().slice(0, 10)).map(x => ({ ...x, future: x.iso > today }));
}

// ── the road to speaking ───────────────────────────────────────────
// Guided hours are the Goethe-Institut's rough guide for a course
// (45-minute lessons, from zero). Talk hours are our own targets for real
// conversation: the thing that turns knowledge into fluency.
export const STAGES = [
  {
    level: "A1", title: "Survive", hours: "60–150", talkGoal: 0,
    can: ["Introduce yourself and keep a one-minute chat going", "Order food, buy a ticket, ask the way", "Understand slow, clear speech about everyday things"],
    do: ["Every A1 unit on the path", "Role-play every A1 conversation", "Language Transfer tracks 1 to 40", "Nicos Weg A1 and Easy German A1"],
  },
  {
    level: "A2", title: "Get by on your own", hours: "150–260", talkGoal: 2,
    can: ["Handle shops, the doctor, the bank and the hotel without English", "Talk about last weekend and next weekend", "Follow nachrichtenleicht and Easy German A2"],
    do: ["Every A2 unit", "All A2 conversations, both roles", "Your first tandem or tutor chat", "Nicos Weg A2"],
  },
  {
    level: "B1", title: "Talk about your life", hours: "260–490", talkGoal: 15,
    can: ["Keep a 30-minute conversation going with a patient native", "Tell a story and give your opinion with reasons", "Follow podcasts for learners and slow news"],
    do: ["Every B1 unit", "A real conversation every week", "Jojo sucht das Glück or Easy German Podcast", "Your first German book"],
  },
  {
    level: "B2", title: "Natural conversation", hours: "450–600", talkGoal: 40,
    can: ["Chat with natives at normal speed without many pauses", "Watch German series with German subtitles", "Argue a point at work or with friends"],
    do: ["Every B2 unit", "Two conversations a week", "A German series from start to finish", "News at normal speed (tagesschau in 100 Sekunden)"],
  },
  {
    level: "C1", title: "Like a local", hours: "600–750", talkGoal: 80,
    can: ["Follow fast speech, jokes and slang", "Speak in meetings and on the phone with ease", "Read novels and newspapers for pleasure"],
    do: ["Every C1 unit", "German as a normal part of your week", "Native podcasts and radio"],
  },
];

export const talkHours = data => Object.values(data.talks ?? {}).reduce((a, b) => a + b, 0) / 60;

/** How far along each stage you are: units, conversations, words and real talk. */
export function stageProgress(data) {
  const levels = levelProgress(data);
  const talked = talkHours(data);
  return STAGES.map(s => {
    const lp = levels.find(l => l.id === s.level);
    const convos = CONVERSATIONS.filter(c => c.level === s.level);
    const practiced = convos.filter(c => data.tools?.[convoTool(c.id)]).length;
    const parts = [
      { id: "units", label: "Units passed", have: lp?.passed ?? 0, need: lp?.units ?? 0 },
      { id: "words", label: "Nouns known", have: lp?.known ?? 0, need: lp?.words ?? 0 },
      ...(convos.length ? [{ id: "convos", label: "Conversations practiced", have: practiced, need: convos.length }] : []),
      ...(s.talkGoal ? [{ id: "talk", label: "Hours of real conversation", have: Math.round(talked * 10) / 10, need: s.talkGoal }] : []),
    ].filter(p => p.need > 0);
    const share = parts.length ? parts.reduce((a, p) => a + Math.min(1, p.have / p.need), 0) / parts.length : 0;
    return { ...s, parts, share };
  });
}
