// Every exercise in one list: the path units' practice, the case gym,
// word order, writing, listening, speaking and reading. Each tool says
// which levels it covers, so the Üben tab can show them side by side.

import { LEVELS, UNITS } from "../data/path.js";
import { SENTENCES, RULES } from "../data/sentences.js";
import { TEXTS } from "../data/reading.js";
import { nounsById } from "../data/nouns.js";
import { verbs, PERSONS, pronounCue } from "../data/verbs.js";
import { drillQuestion, isOn, pick, shuffle, unitPractice } from "./drills.js";
import { tenseById } from "./conjugate.js";
import { numberWords, yearWords } from "./answers.js";
import { LADDER_UNITS } from "../data/verbLadder.js";

export const LEVEL_IDS = LEVELS.map(l => l.id);
const levelIndex = id => LEVEL_IDS.indexOf(id);
const upTo = max => item => !max || levelIndex(item.level) <= levelIndex(max);
export const levelSpan = (min = "A1", max = "C1") => (min === max ? min : `${min}–${max}`);

export const GROUPS = [
  { id: "cases", name: "Cases & articles", blurb: "Nominativ, Akkusativ, Dativ, Genitiv" },
  { id: "order", name: "Word order", blurb: "Build sentences tile by tile" },
  { id: "write", name: "Writing", blurb: "Type German from English" },
  { id: "listen", name: "Listening", blurb: "Hear it, type it" },
  { id: "speak", name: "Speaking", blurb: "Say it out loud, get checked" },
  { id: "read", name: "Reading", blurb: "Short texts with questions" },
  { id: "verbs", name: "Verbs", blurb: "Present, past and perfect" },
  { id: "grammar", name: "Grammar", blurb: "Endings, pronouns, prepositions" },
  { id: "words", name: "Words & phrases", blurb: "Gender, prefixes, sounds, everyday phrases" },
];

// ── multiple-choice tools (run in the Quiz) ──────────────────────────
const drillTool = (id, group, name, blurb, drill, min = "A1") => ({ id, group, name, blurb, type: "quiz", drill, min, max: "C1" });

const GENERAL = [
  drillTool("case-all", "cases", "All four cases", "der, den, dem, des, einen, meinem… in real sentences", { kind: "case" }),
  drillTool("case-nom", "cases", "Nominativ", "Who's doing it: der, ein, mein", { kind: "case", cases: ["nom"] }),
  drillTool("case-akk", "cases", "Akkusativ", "The direct object: den, einen, meinen", { kind: "case", cases: ["akk"] }),
  drillTool("case-dat", "cases", "Dativ", "To or for someone, after mit, bei, von: dem, einer, meinem", { kind: "case", cases: ["dat"] }, "A2"),
  drillTool("case-gen", "cases", "Genitiv (possessive)", "des Mannes, der Frau, wegen des Wetters", { kind: "case", cases: ["gen"] }, "B1"),
  drillTool("case-prep", "cases", "Cases after prepositions", "für den, mit dem, wegen des…", { kind: "case", templates: "prep" }, "A2"),
  drillTool("case-twoway", "cases", "Wo? or Wohin?", "in den Park or im Park: the two-way prepositions", { kind: "case", cases: ["akk", "dat"], templates: "twoway" }, "A2"),
  drillTool("prep", "cases", "Which case after…?", "mit, für, wegen, in: name the case", { kind: "prep" }, "A2"),
  drillTool("pron", "grammar", "Pronouns: mich or mir?", "ihn or ihm, sie or ihr, uns or euch", { kind: "pron" }, "A2"),
  drillTool("adj", "grammar", "Adjective endings", "den neuen Tisch, ein neuer Tisch, neuer Wein", { kind: "adj" }, "A2"),
  drillTool("rel", "grammar", "Relative pronouns", "der Mann, dem ich helfe; die Frau, deren Auto…", { kind: "rel" }, "B1"),
  drillTool("verb-pres", "verbs", "Verbs: present tense", "Pick the right form: du fährst, er nimmt", { kind: "verb", tenses: ["pres"] }),
  drillTool("verb-perf", "verbs", "Verbs: perfect", "haben or sein, and the participle", { kind: "verb", tenses: ["perf"] }, "A2"),
  drillTool("verb-prat", "verbs", "Verbs: simple past", "fuhr, nahm, brachte, wusste", { kind: "verb", tenses: ["prat"] }, "A2"),
  drillTool("gender", "words", "der, die or das?", "Gender sprint over the word list: every word once before any repeats, weak and starred words first.", { kind: "gender" }),
  drillTool("endings", "words", "Endungen: gender from the ending", "-ung → die, -chen → das, -ling → der, and the last word of long words: das Kranken·haus", { kind: "ending" }),
  drillTool("endings-long", "words", "Long words: the last word decides", "Kühl·schrank, Halte·stelle, Flug·zeug: der, die or das?", { kind: "ending", set: "heads" }),
  drillTool("prefix", "words", "Wurzeln: prefixes", "kommen → ankommen, bekommen, die Zukunft: what each prefix does", { kind: "prefix" }),
  drillTool("sound", "words", "Sound shifts", "Wasser = water, Pfeffer = pepper: guess from English", { kind: "sound" }),
];

// ── the other kinds of tools ─────────────────────────────────────────
const SKILL_TOOLS = [
  { id: "order", group: "order", type: "order", name: "Satzbau: build the sentence", blurb: "Put the tiles in order: verb second, verb at the end, separable prefixes…" },
  { id: "write", group: "write", type: "write", name: "Schreiben: type it in German", blurb: "English sentence in, your German out. Checked word by word." },
  { id: "conj-type", group: "verbs", type: "conj", name: "Konjugieren: type the verb", blurb: "du + fahren → fährst. No choices to lean on." },
  { id: "dictation", group: "listen", type: "listen", name: "Diktat: listen and type", blurb: "Hear a sentence, write what you heard." },
  { id: "numbers", group: "listen", type: "numbers", name: "Zahlen: numbers by ear", blurb: "siebenundvierzig → 47, years and prices", max: "B1" },
  { id: "speak-read", group: "speak", type: "speak", mode: "read", name: "Sprechen: read aloud", blurb: "Read the German out loud and see which words came through." },
  { id: "speak-say", group: "speak", type: "speak", mode: "say", name: "Sprechen: say it in German", blurb: "See the English, say the German. The fastest way to speaking." },
].map(t => ({ min: "A1", max: "C1", ...t }));

function unitGroup(unit) {
  const kinds = new Set(unit.drills.map(d => d.kind));
  if (kinds.has("case")) return "cases";
  if (kinds.has("verb")) return "verbs";
  if (kinds.has("adj") || kinds.has("rel") || kinds.has("pron") || kinds.has("prep")) return "grammar";
  return "words";
}

const UNIT_TOOLS = UNITS.map(u => ({
  id: `unit:${u.id}`,
  group: unitGroup(u),
  type: "unit",
  unitId: u.id,
  name: u.title,
  blurb: u.goal,
  min: u.level,
  max: u.level,
  fromPath: true,
}));

// Satzleiter: English → German in three steps, for the verb units.
const LADDER_TOOLS = LADDER_UNITS.map(id => {
  const u = UNITS.find(x => x.id === id);
  return {
    id: `ladder:${id}`,
    group: "verbs",
    type: "ladder",
    unitId: id,
    name: `Satzleiter: ${u.title}`,
    blurb: "English in, German out, in three steps: word bank, type the verbs, write the whole sentence.",
    min: u.level,
    max: u.level,
    fromPath: true,
  };
});
/** The Satzleiter tool for a path unit, if it has one. */
export const ladderToolFor = unitId => LADDER_TOOLS.find(t => t.unitId === unitId) ?? null;

const READ_TOOLS = TEXTS.map(t => ({ id: `read:${t.id}`, group: "read", type: "read", textId: t.id, name: t.title, blurb: `${t.topic} · ${t.questions.length} questions`, min: t.level, max: t.level }));

export const TOOLS = [...SKILL_TOOLS, ...GENERAL, ...LADDER_TOOLS, ...READ_TOOLS, ...UNIT_TOOLS];
export const toolsById = new Map(TOOLS.map(t => [t.id, t]));

/** Does the tool have anything at this level? */
export const toolCovers = (tool, level) => !level || (levelIndex(tool.min) <= levelIndex(level) && levelIndex(level) <= levelIndex(tool.max));

/** The questions of a multiple-choice tool at a level (null: every level). */
/** run: { cycle, star } so word drills go through every word before repeating. */
export function quizMaker(tool, level, words, rng = Math.random, off = null, run = {}) {
  const tag = q => (q ? { ...q, tool: tool.id, level: q.level ?? nounsById.get(q.nounId)?.level ?? level ?? undefined } : null);
  if (tool.type === "unit") {
    const unit = UNITS.find(u => u.id === tool.unitId);
    return () => tag(unitPractice(unit, rng, words, off, run));
  }
  const drill = { ...tool.drill, ...(level ? { maxLevel: level } : {}), off, ...run };
  return () => tag(drillQuestion(drill, rng, words));
}

// ── item pools for word order, writing, listening and speaking ───────
const phraseItems = UNITS.flatMap(u =>
  u.phrases.map(([de, en], i) => ({ id: `p:${u.id}:${i}`, item: `ph:${u.id}:${i}`, level: u.level, de, en, alts: [], source: u.title })).filter(p => !/…/.test(p.de)),
);
const sentenceItems = SENTENCES.map(s => ({ id: s.id, item: `x:${s.id}`, level: s.level, de: s.de + s.end, en: s.en, alts: s.alts.map(a => a + s.end), source: RULES[s.rule]?.name }));

/** Sentences for word order at a level (null: all), minus any turned off. */
export const orderPool = (level, off = null) => SENTENCES.filter(s => (!level || s.level === level) && isOn(off, `x:${s.id}`));

/** German with English for writing, dictation and speaking, minus any turned off. */
export const textPool = (level, off = null) => [...sentenceItems, ...phraseItems].filter(i => (!level || i.level === level) && isOn(off, i.item));

/** Deals items in a shuffled order, reshuffling when the deck runs out. */
export function dealer(list, rng = Math.random) {
  let deck = [];
  let last = null;
  return () => {
    if (!list.length) return null;
    if (!deck.length) {
      deck = shuffle(list, rng);
      if (deck.length > 1 && deck[deck.length - 1] === last) deck.unshift(deck.pop());
    }
    last = deck.pop();
    return last;
  };
}

// ── typed conjugation ────────────────────────────────────────────────
const TENSES_BY_LEVEL = { A1: ["pres"], A2: ["pres", "perf"], B1: ["pres", "perf", "prat"], B2: ["pres", "perf", "prat"], C1: ["pres", "perf", "prat"] };

export function conjItem(level, rng = Math.random, off = null) {
  const tenses = TENSES_BY_LEVEL[level ?? "C1"];
  const open = verbs.filter(v => upTo(level)(v) && isOn(off, `v:${v.inf}`));
  if (!open.length) return null;
  let tenseId = pick(tenses, rng);
  let pool = tenseId === "perf" ? open : open.filter(v => !v.sep);
  if (!pool.length) {
    tenseId = "perf";
    pool = open;
  }
  const verb = pick(pool, rng);
  const tense = tenseById[tenseId];
  const forms = tense.fn(verb);
  const p = Math.floor(rng() * PERSONS.length);
  const person = pronounCue(PERSONS[p].id, rng);
  return {
    id: `c:${verb.inf}:${tenseId}:${p}`,
    item: `v:${verb.inf}`,
    level: verb.level,
    person,
    verb,
    tense,
    answer: forms[p],
    table: forms.map((f, i) => `${PERSONS[i].label} ${f}`).join(" · "),
  };
}

// ── numbers ──────────────────────────────────────────────────────────
export function numberItem(rng = Math.random) {
  const kind = pick(["small", "small", "two", "three", "four", "year", "price"], rng);
  const int = (a, b) => a + Math.floor(rng() * (b - a + 1));
  if (kind === "year") {
    const y = int(1900, 2030);
    return { id: `y${y}`, kind, answer: String(y), say: yearWords(y), words: yearWords(y), hint: "a year" };
  }
  if (kind === "price") {
    const e = int(1, 99);
    const c = pick([0, 10, 20, 49, 50, 75, 90, 95, 99], rng);
    const answer = c ? `${e},${String(c).padStart(2, "0")}` : String(e);
    const words = `${numberWords(e)} Euro${c ? ` ${numberWords(c)}` : ""}`;
    return { id: `e${answer}`, kind, answer, say: words, words, hint: "a price in euros (write 3,50)" };
  }
  const n = kind === "small" ? int(0, 20) : kind === "two" ? int(21, 99) : kind === "three" ? int(100, 999) : int(1000, 9999);
  return { id: `n${n}`, kind, answer: String(n), say: numberWords(n), words: numberWords(n), hint: "" };
}
