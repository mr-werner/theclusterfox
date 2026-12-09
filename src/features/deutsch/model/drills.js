// Generated practice. Every drill is a function that returns one question
// at a time, built from the word list, the grammar tables and the verb
// list, so practice never runs out and never repeats the same ten items.
//
// A question:
//   { key, skill, kind, before, after, cue, gloss, prompt, choices, answer,
//     why, say, nounId }
// before/after wrap the blank in a sentence; prompt is used instead when
// the question isn't a sentence. say is the finished German to read aloud.

import { nouns, nounsById, GENDER_NAME, LEVELS as NOUN_LEVELS } from "../data/nouns.js";
import { verbs, PERSONS, verbsByInf } from "../data/verbs.js";
import { SHIFTS } from "../data/sounds.js";
import { ROOTS, prefixById, verbForms, nounForms } from "../data/prefixes.js";
import { UNITS, unitsById, CHECK_LENGTH } from "../data/path.js";
import { suffixes, heads, splitCompound, ARTICLE as END_ARTICLE, HOW } from "../data/endings.js";
import {
  ADJ_ENDINGS, PREPOSITIONS, RELATIVE, caseById, contract, detById, determiner,
  determinerChoices, genderClue, nounForm, slotOf, SLOT_NAME,
} from "./grammar.js";
import { naiveForms, tenseById } from "./conjugate.js";

// ── helpers ──────────────────────────────────────────────────────────
export const pick = (list, rng = Math.random) => list[Math.floor(rng() * list.length)];
export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const uniq = list => [...new Set(list)];
const levelIndex = l => NOUN_LEVELS.indexOf(l);
/** Is an item switched on? off maps item ids the learner turned off. */
export const isOn = (off, id) => !(off && id && off[id]);
const upTo = maxLevel => n => !maxLevel || levelIndex(n.level) <= levelIndex(maxLevel);

/** Pick from a list, favoring weights. */
export function pickWeighted(list, weight, rng = Math.random) {
  const ws = list.map(weight);
  const total = ws.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < list.length; i++) {
    r -= ws[i];
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}

/** How much a word needs practice: weak and missed words come up more. */
export const wordWeight = stat => (stat ? (1 + (stat.miss ?? 0)) / (1 + 2 * (stat.s ?? 0)) : 1.5);

/** Remembers which words a run has asked, so it goes through them all before repeating. */
export const newCycle = () => ({ seen: new Set(), last: null });
/** How often a starred (extra practice) word cuts in when other words are in the run. */
export const STAR_SHARE = 0.25;

/**
 * Picks the next noun of a run. With cfg.cycle, every word comes up once
 * before any repeats (weak words first). Words starred for extra practice
 * (cfg.star) are exempt: they keep coming back, about STAR_SHARE of the
 * time. When the run is only starred words, they cycle like any other.
 */
export function pickNoun(pool, cfg, words, rng = Math.random) {
  const weight = n => wordWeight(words[n.id]);
  const c = cfg.cycle;
  if (!c) return pickWeighted(pool, weight, rng);
  const starred = n => Boolean(cfg.star?.[n.id]);
  const plain = pool.filter(n => !starred(n));
  const extra = plain.length ? pool.filter(starred) : [];
  const notLast = list => (list.length > 1 ? list.filter(n => n.id !== c.last) : list);
  let noun;
  if (extra.length && rng() < STAR_SHARE && notLast(extra).length) {
    noun = pickWeighted(notLast(extra), weight, rng);
  } else {
    const base = plain.length ? plain : pool;
    let open = base.filter(n => !c.seen.has(n.id));
    if (!open.length) {
      // Round done: start again.
      for (const n of base) c.seen.delete(n.id);
      open = base;
    }
    noun = pickWeighted(notLast(open), weight, rng);
    c.seen.add(noun.id);
  }
  c.last = noun.id;
  return noun;
}

// ── case sentences ───────────────────────────────────────────────────
const SURFACES = ["Tisch", "Stuhl", "Bett", "Sofa", "Regal", "Boden", "Schrank", "Teppich", "Kühlschrank", "Balkon"];
const FURNITURE = ["Tisch", "Stuhl", "Bett", "Sofa", "Regal", "Schrank", "Fenster", "Tür", "Kühlschrank", "Spiegel", "Herd"];
const UNDER = ["Tisch", "Stuhl", "Bett", "Sofa", "Schrank", "Baum", "Regal", "Auto"];
const WALLS = ["Wand", "Tür", "Schrank", "Fenster", "Decke"];
const WEATHER = ["Regen", "Wetter", "Wind", "Schnee", "Gewitter", "Problem", "Verspätung", "Krankheit", "Stress", "Unfall"];
const VEHICLES = ["Auto", "Taxi", "Fahrrad", "Zug", "U-Bahn", "Straßenbahn", "Flugzeug", "Schiff"];
const SPANS = ["Woche", "Stunde", "Monat", "Jahr", "Tag", "Minute"];
const IDEAS = ["Idee", "Vorschlag", "Entscheidung", "Gesetz", "Projekt", "Regierung", "Meinung", "Maßnahme", "Vertrag"];

// set: basic (no preposition), prep, twoway. {a|b} picks singular|plural.
export const CASE_TEMPLATES = [
  { id: "n1", case: "nom", set: "basic", text: "___ {N} {ist|sind} hier.", kinds: ["p", "a", "t", "f"], why: "the subject of the sentence" },
  { id: "n2", case: "nom", set: "basic", text: "Wo {ist|sind} ___ {N}?", kinds: ["p", "a", "t", "l"], why: "the subject (Wo ist …?)" },
  { id: "n3", case: "nom", set: "basic", text: "Das {ist|sind} ___ {N}.", kinds: ["p", "a", "t", "l", "f", "b", "e"], why: "after sein the noun is nominative too" },
  { id: "n4", case: "nom", set: "basic", text: "___ {N} {gefällt|gefallen} mir.", kinds: ["t", "l", "a", "e"], why: "with gefallen, the thing you like is the subject" },
  { id: "n5", case: "nom", set: "basic", text: "___ {N} {kommt|kommen} gleich.", kinds: ["p"], why: "the subject of kommen" },
  { id: "n6", case: "nom", set: "basic", text: "___ {N} {tut|tun} weh.", kinds: ["b"], why: "the thing that hurts is the subject" },
  { id: "n7", case: "nom", set: "basic", text: "___ {N} {ist|sind} wichtig.", kinds: ["x", "e"], why: "the subject of the sentence" },

  { id: "a1", case: "akk", set: "basic", text: "Ich sehe ___ {N}.", kinds: ["p", "a", "t", "l"], why: "the direct object of sehen" },
  { id: "a2", case: "akk", set: "basic", text: "Wir brauchen ___ {N}.", kinds: ["t", "f"], why: "the direct object of brauchen" },
  { id: "a3", case: "akk", set: "basic", text: "Ich kaufe ___ {N}.", kinds: ["t", "f"], why: "the direct object of kaufen" },
  { id: "a4", case: "akk", set: "basic", text: "Kennst du ___ {N}?", kinds: ["p", "l"], why: "the direct object of kennen" },
  { id: "a5", case: "akk", set: "basic", text: "Hast du ___ {N}?", kinds: ["t", "f", "a"], why: "the direct object of haben" },
  { id: "a6", case: "akk", set: "basic", text: "Es gibt hier ___ {N}.", kinds: ["t", "l", "f", "a"], dets: ["ein", "kein"], why: "es gibt always takes the accusative" },
  { id: "a7", case: "akk", set: "prep", prep: "für", text: "Das Geschenk ist für ___ {N}.", kinds: ["p"], why: "für always takes the accusative" },
  { id: "a8", case: "akk", set: "prep", prep: "ohne", text: "Wir gehen ohne ___ {N}.", kinds: ["p", "a"], why: "ohne always takes the accusative" },
  { id: "a9", case: "akk", set: "prep", prep: "durch", text: "Er läuft durch ___ {N}.", kinds: ["l"], why: "durch always takes the accusative" },
  { id: "a10", case: "akk", set: "prep", prep: "gegen", text: "Ich bin gegen ___ {N}.", nouns: IDEAS, why: "gegen always takes the accusative" },
  { id: "a11", case: "akk", set: "twoway", prep: "in", text: "Wir gehen in ___ {N}.", kinds: ["l"], noPlural: true, why: "a direction (Wohin?), so in takes the accusative" },
  { id: "a12", case: "akk", set: "twoway", prep: "auf", text: "Ich lege das Handy auf ___ {N}.", nouns: SURFACES, why: "legen is putting it somewhere (Wohin?), so auf takes the accusative" },
  { id: "a13", case: "akk", set: "twoway", prep: "neben", text: "Ich stelle die Lampe neben ___ {N}.", nouns: FURNITURE, why: "stellen is putting it somewhere (Wohin?), so neben takes the accusative" },
  { id: "a14", case: "akk", set: "twoway", prep: "an", text: "Ich hänge das Bild an ___ {N}.", nouns: WALLS, noPlural: true, why: "hanging it up is a direction (Wohin?), so an takes the accusative" },
  { id: "a15", case: "akk", set: "twoway", prep: "auf", text: "Die Katze springt auf ___ {N}.", nouns: SURFACES, why: "jumping onto is a direction (Wohin?), so auf takes the accusative" },

  { id: "d1", case: "dat", set: "basic", text: "Ich gebe ___ {N} das Buch.", kinds: ["p"], why: "the person who receives is the indirect object" },
  { id: "d2", case: "dat", set: "basic", text: "Das Handy gehört ___ {N}.", kinds: ["p"], why: "gehören takes the dative" },
  { id: "d3", case: "dat", set: "prep", prep: "mit", text: "Ich spreche mit ___ {N}.", kinds: ["p"], why: "mit always takes the dative" },
  { id: "d4", case: "dat", set: "prep", prep: "bei", text: "Ich wohne bei ___ {N}.", kinds: ["p"], why: "bei always takes the dative" },
  { id: "d5", case: "dat", set: "twoway", prep: "in", text: "Wir sind in ___ {N}.", kinds: ["l"], noPlural: true, why: "a location (Wo?), so in takes the dative" },
  { id: "d6", case: "dat", set: "prep", prep: "aus", text: "Sie kommt aus ___ {N}.", kinds: ["l"], noPlural: true, why: "aus always takes the dative" },
  { id: "d7", case: "dat", set: "basic", text: "Ich danke ___ {N}.", kinds: ["p"], why: "danken takes the dative" },
  { id: "d8", case: "dat", set: "basic", text: "Ich helfe ___ {N}.", kinds: ["p"], why: "helfen takes the dative" },
  { id: "d9", case: "dat", set: "twoway", prep: "vor", text: "Wir treffen uns vor ___ {N}.", kinds: ["l"], noPlural: true, why: "a location (Wo?), so vor takes the dative" },
  { id: "d10", case: "dat", set: "prep", prep: "mit", text: "Ich spiele mit ___ {N}.", kinds: ["a"], why: "mit always takes the dative" },
  { id: "d11", case: "dat", set: "twoway", prep: "auf", text: "Das Handy liegt auf ___ {N}.", nouns: SURFACES, why: "liegen is a location (Wo?), so auf takes the dative" },
  { id: "d12", case: "dat", set: "twoway", prep: "neben", text: "Die Lampe steht neben ___ {N}.", nouns: FURNITURE, why: "stehen is a location (Wo?), so neben takes the dative" },
  { id: "d13", case: "dat", set: "twoway", prep: "an", text: "Das Bild hängt an ___ {N}.", nouns: WALLS, noPlural: true, why: "hanging there is a location (Wo?), so an takes the dative" },
  { id: "d14", case: "dat", set: "twoway", prep: "unter", text: "Die Katze schläft unter ___ {N}.", nouns: UNDER, why: "a location (Wo?), so unter takes the dative" },
  { id: "d15", case: "dat", set: "prep", prep: "nach", text: "Nach ___ {N} gehen wir nach Hause.", kinds: ["e"], noPlural: true, why: "nach always takes the dative" },
  { id: "d16", case: "dat", set: "prep", prep: "zu", text: "Ich gehe zu ___ {N}.", kinds: ["l", "p"], noPlural: true, why: "zu always takes the dative" },
  { id: "d17", case: "dat", set: "prep", prep: "von", text: "Er kommt gerade von ___ {N}.", kinds: ["l", "p"], noPlural: true, why: "von always takes the dative" },
  { id: "d18", case: "dat", set: "prep", prep: "seit", text: "Ich warte seit ___ {N}.", nouns: SPANS, dets: ["ein"], why: "seit always takes the dative" },

  { id: "g1", case: "gen", set: "basic", text: "Das ist das Auto ___ {N}.", kinds: ["p"], why: "whose car? Possession is genitive" },
  { id: "g2", case: "gen", set: "basic", text: "Die Farbe ___ {N} ist schön.", kinds: ["t", "l"], why: "the color of what? Genitive" },
  { id: "g3", case: "gen", set: "prep", prep: "wegen", text: "Wir bleiben wegen ___ {N} hier.", kinds: ["p", "a", "e"], why: "wegen takes the genitive" },
  { id: "g4", case: "gen", set: "prep", prep: "während", text: "Während ___ {N} schlafe ich nicht.", kinds: ["e"], noPlural: true, why: "während takes the genitive" },
  { id: "g5", case: "gen", set: "prep", prep: "trotz", text: "Trotz ___ {N} gehen wir raus.", nouns: WEATHER, noPlural: true, why: "trotz takes the genitive" },
  { id: "g6", case: "gen", set: "basic", text: "Der Name ___ {N} ist lang.", kinds: ["p", "a", "l"], why: "the name of whom? Genitive" },
  { id: "g7", case: "gen", set: "prep", prep: "statt", text: "Statt ___ {N} nehme ich das Fahrrad.", nouns: VEHICLES.filter(v => v !== "Fahrrad"), noPlural: true, why: "statt takes the genitive" },
  { id: "g8", case: "gen", set: "prep", prep: "aufgrund", text: "Aufgrund ___ {N} kommt der Zug später.", nouns: WEATHER, noPlural: true, why: "aufgrund takes the genitive" },
  { id: "g9", case: "gen", set: "prep", prep: "innerhalb", text: "Innerhalb ___ {N} ist alles fertig.", nouns: SPANS, dets: ["ein"], noPlural: true, why: "innerhalb takes the genitive" },
];

function fill(text, nounText, plural) {
  return text.replace(/\{([^|}]+)\|([^}]+)\}/g, (_, sg, pl) => (plural ? pl : sg)).replace("{N}", nounText);
}

function splitBlank(sentence) {
  const i = sentence.indexOf("___");
  return { before: sentence.slice(0, i), after: sentence.slice(i + 3) };
}

const detCue = detId => (detId === "def" ? "der/die/das" : detById[detId].label);

// Specialist words (engineering, flying, slang) come up in their topic's
// own practice, not in the general drills.
const SPECIALIST = new Set(["engineering", "flying", "slang"]);
const general = n => !SPECIALIST.has(n.topic);

/** Nouns that fit a template. */
function nounsFor(tpl, cfg) {
  let list = tpl.nouns ? tpl.nouns.map(id => nounsById.get(id)).filter(Boolean) : nouns.filter(n => tpl.kinds.includes(n.kind) && general(n));
  if (cfg.kinds && !tpl.nouns) list = list.filter(n => cfg.kinds.includes(n.kind));
  if (cfg.weakOnly) list = list.filter(n => n.weak);
  if (cfg.maxLevel) list = list.filter(upTo(cfg.maxLevel));
  return list;
}

export function caseTemplates(cfg, { all = false } = {}) {
  const cases = cfg.cases ?? ["nom", "akk", "dat", "gen"];
  return CASE_TEMPLATES.filter(t => {
    if (!cases.includes(t.case)) return false;
    if (!all && !isOn(cfg.off, `t:${t.id}`)) return false;
    if (cfg.templates === "prep" && !t.prep) return false;
    if (cfg.templates === "twoway" && t.set !== "twoway") return false;
    if (cfg.templates === "basic" && t.set !== "basic") return false;
    if (cfg.weakOnly && !nounsFor(t, cfg).length) return false;
    return true;
  });
}

/** One article question: "Ich sehe ___ Hund." → den. */
export function caseQuestion(cfg = {}, rng = Math.random, words = {}) {
  const templates = caseTemplates(cfg);
  if (!templates.length) return null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const tpl = pick(templates, rng);
    const dets = (tpl.dets ?? cfg.dets ?? ["def", "ein"]).filter(d => !cfg.dets || cfg.dets.includes(d));
    if (!dets.length) continue;
    const detId = pick(dets, rng);
    const pool = nounsFor(tpl, cfg);
    if (!pool.length) continue;
    const noun = pickWeighted(pool, n => wordWeight(words[n.id]), rng);
    const forcePlural = noun.gender === "pl";
    const plural = forcePlural || (!tpl.noPlural && noun.plural && detId !== "ein" && !cfg.weakOnly && rng() < (cfg.pluralShare ?? 0.2));
    if (forcePlural && (detId === "ein" || tpl.noPlural)) continue;
    if (detId === "ein" && !noun.plural) continue; // no "ein Reis"
    const slot = slotOf(noun, plural);
    const answer = determiner(detId, tpl.case, slot);
    const form = nounForm(noun, tpl.case, plural);
    if (!answer || !form) continue;
    const sentence = fill(tpl.text, form, plural);
    const c = caseById[tpl.case];
    const short = tpl.prep && detId === "def" ? contract(tpl.prep, answer) : null;
    const weakNote = noun.weak && tpl.case !== "nom" && !plural ? ` ${noun.de} is a weak noun, so it becomes ${form}.` : "";
    const plNote = plural && tpl.case === "dat" && form !== (noun.gender === "pl" ? noun.de : noun.plural) ? " Dative plural nouns add -n." : "";
    const genNote = tpl.case === "gen" && !plural && !noun.weak && (noun.gender === "m" || noun.gender === "n") ? ` The noun adds -s/-es: ${form}.` : "";
    return {
      key: `case:${tpl.id}:${detId}:${noun.id}:${plural ? "pl" : "sg"}`,
      item: `t:${tpl.id}`,
      kind: "case",
      skill: tpl.case,
      nounId: noun.id,
      ...splitBlank(sentence),
      cue: detCue(detId),
      gloss: `${plural ? noun.plural ?? noun.de : noun.de} = ${noun.en}${plural ? " (plural)" : ""}`,
      choices: determinerChoices(detId),
      answer,
      why: `${c.name}: ${tpl.why}. ${noun.de} is ${plural ? "plural" : GENDER_NAME[noun.gender]}, so ${answer}.${weakNote}${plNote}${genNote}${short ? ` People say ${short}.` : ""}`,
      say: sentence.replace("___", answer),
    };
  }
  return null;
}

// ── gender ───────────────────────────────────────────────────────────
/** The nouns a gender drill draws from. */
export function genderPool(cfg = {}, { all = false } = {}) {
  let pool = nouns.filter(n => n.gender !== "pl");
  if (cfg.levels) pool = pool.filter(n => cfg.levels.includes(n.level));
  if (cfg.topics) pool = pool.filter(n => cfg.topics.includes(n.topic));
  if (cfg.maxLevel) pool = pool.filter(upTo(cfg.maxLevel));
  if (cfg.ids) pool = pool.filter(n => cfg.ids.includes(n.id));
  else if (!cfg.topics) pool = pool.filter(general);
  return all ? pool : pool.filter(n => isOn(cfg.off, `w:${n.id}`));
}

export function genderQuestion(cfg = {}, rng = Math.random, words = {}) {
  const pool = genderPool(cfg);
  if (!pool.length) return null;
  const noun = pickNoun(pool, cfg, words, rng);
  const art = { m: "der", f: "die", n: "das" }[noun.gender];
  const clue = genderClue(noun);
  const clueText = clue ? (clue.follows ? ` Clue: ${clue.rule.label} → ${clue.rule.gender === "m" ? "der" : clue.rule.gender === "f" ? "die" : "das"} (${clue.rule.share}).` : ` Watch out: an exception to ${clue.rule.label}.`) : "";
  return {
    key: `gender:${noun.id}`,
    item: `w:${noun.id}`,
    kind: "gender",
    skill: "gender",
    nounId: noun.id,
    prompt: noun.de,
    gloss: noun.en,
    choices: ["der", "die", "das"],
    answer: art,
    why: `${art} ${noun.de}${noun.plural ? `, plural die ${noun.plural}` : ""}.${clueText}`,
    say: `${art} ${noun.de}`,
  };
}

// ── adjective endings ────────────────────────────────────────────────
const ADJECTIVES = {
  p: [["nett", "nice"], ["jung", "young"], ["alt", "old"], ["freundlich", "friendly"], ["neu", "new"], ["klein", "little"]],
  a: [["klein", "little"], ["groß", "big"], ["alt", "old"], ["jung", "young"], ["schön", "beautiful"], ["schnell", "fast"]],
  t: [["neu", "new"], ["alt", "old"], ["groß", "big"], ["klein", "small"], ["schön", "nice"], ["rot", "red"], ["blau", "blue"], ["billig", "cheap"]],
  l: [["neu", "new"], ["alt", "old"], ["groß", "big"], ["klein", "small"], ["schön", "beautiful"], ["ruhig", "quiet"]],
  f: [["frisch", "fresh"], ["lecker", "tasty"], ["gut", "good"], ["warm", "warm"], ["kalt", "cold"]],
  e: [["lang", "long"], ["kurz", "short"], ["schön", "nice"], ["wichtig", "important"]],
  x: [["wichtig", "important"], ["interessant", "interesting"], ["gut", "good"], ["neu", "new"]],
};
export const ADJ_CHOICES = ["e", "en", "er", "es", "em"];
// Templates where a plural or mass noun reads naturally with no article.
const STRONG_OK = new Set(["n1", "n3", "a1", "a2", "a3", "a5", "d3", "d10"]);

export function adjQuestion(cfg = {}, rng = Math.random, words = {}) {
  const patterns = cfg.patterns ?? ["weak", "mixed", "strong"];
  for (let attempt = 0; attempt < 60; attempt++) {
    const pattern = pick(patterns, rng);
    let templates = caseTemplates(cfg);
    if (pattern === "strong") templates = templates.filter(t => STRONG_OK.has(t.id));
    else templates = templates.filter(t => !t.dets || t.dets.includes(pattern === "weak" ? "def" : "ein"));
    if (!templates.length) continue;
    const tpl = pick(templates, rng);
    const pool = nounsFor(tpl, cfg).filter(n => ADJECTIVES[n.kind]);
    if (!pool.length) continue;
    const noun = pickWeighted(pool, n => wordWeight(words[n.id]), rng);
    let plural;
    let detId;
    if (pattern === "strong") {
      detId = null;
      // Plural, or a mass noun like Kaffee, Milch, Wasser.
      if (noun.gender === "pl") plural = true;
      else if (!noun.plural && noun.kind === "f") plural = false;
      else if (noun.plural && !tpl.noPlural) plural = true;
      else continue;
      if (tpl.case === "gen") continue;
    } else {
      detId = pattern === "weak" ? "def" : pick(["ein", "kein", "mein", "dein", "unser", "ihr"], rng);
      plural = noun.gender === "pl" || (!tpl.noPlural && noun.plural && detId !== "ein" && rng() < 0.2);
      if (plural && (tpl.noPlural || detId === "ein")) continue;
      if (detId === "ein" && !noun.plural) continue;
    }
    if (tpl.dets && detId && !tpl.dets.includes(detId)) continue;
    const slot = slotOf(noun, plural);
    const article = detId ? determiner(detId, tpl.case, slot) : "";
    const form = nounForm(noun, tpl.case, plural);
    if ((detId && !article) || !form) continue;
    const [adj, adjEn] = pick(ADJECTIVES[noun.kind], rng);
    const ending = ADJ_ENDINGS[pattern][tpl.case][slot];
    const filled = fill(tpl.text, form, plural);
    const lead = `${article ? `${article} ` : ""}${adj}`;
    const sentence = filled.replace("___", `${lead}___`);
    const c = caseById[tpl.case];
    const patternText = pattern === "weak" ? `after ${article} the article already shows the case, so the adjective takes the weak ending` : pattern === "mixed" ? `after ${article} (an ein-word) the adjective takes the mixed ending` : "with no article the adjective shows the case itself (strong ending)";
    return {
      key: `adj:${tpl.id}:${detId}:${noun.id}:${adj}`,
      item: `t:${tpl.id}`,
      kind: "adj",
      skill: "adj",
      nounId: noun.id,
      ...splitBlank(sentence),
      cue: adj,
      gloss: `${adj} = ${adjEn}; ${noun.de} = ${noun.en}${plural ? " (plural)" : ""}`,
      choices: ADJ_CHOICES.map(e => `-${e}`),
      answer: `-${ending}`,
      why: `${c.name}, ${plural ? "plural" : SLOT_NAME[slot]}: ${patternText}: ${adj}${ending}.`,
      say: sentence.replace("___", ending),
    };
  }
  return null;
}

// ── relative pronouns ────────────────────────────────────────────────
const HOMES = ["Haus", "Wohnung", "Stadt", "Dorf", "Straße", "Land", "Zimmer", "Hotel"];
export const REL_TEMPLATES = [
  { id: "r1", case: "nom", text: "{ist|sind} {D} {N}, ___ hier {wohnt|wohnen}.", kinds: ["p"], why: "it is the subject of wohnt" },
  { id: "r2", case: "akk", text: "{ist|sind} {D} {N}, ___ ich gut kenne.", kinds: ["p", "l"], why: "it is the direct object of kenne" },
  { id: "r3", case: "dat", text: "{ist|sind} {D} {N}, ___ ich oft helfe.", kinds: ["p"], why: "helfen takes the dative" },
  { id: "r4", case: "dat", text: "{ist|sind} {D} {N}, mit ___ ich arbeite.", kinds: ["p"], why: "mit takes the dative" },
  { id: "r5", case: "gen", text: "{ist|sind} {D} {N}, ___ Auto dort steht.", kinds: ["p"], why: "whose car: genitive" },
  { id: "r6", case: "akk", text: "{ist|sind} {D} {N}, ___ ich gestern gekauft habe.", kinds: ["t"], why: "it is the direct object of gekauft" },
  { id: "r7", case: "dat", text: "{ist|sind} {D} {N}, in ___ ich wohne.", nouns: HOMES, why: "a location (Wo?) after in: dative" },
  { id: "r8", case: "nom", text: "{ist|sind} {D} {N}, ___ mir so gut {gefällt|gefallen}.", kinds: ["t", "l"], why: "it is the subject of gefällt" },
  { id: "r9", case: "dat", text: "{ist|sind} {D} {N}, von ___ ich dir erzählt habe.", kinds: ["p", "t", "l"], why: "von takes the dative" },
];
export const REL_CHOICES = ["der", "die", "das", "den", "dem", "denen", "dessen", "deren"];

export function relQuestion(cfg = {}, rng = Math.random, words = {}) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const tpls = REL_TEMPLATES.filter(t => isOn(cfg.off, `r:${t.id}`));
    if (!tpls.length) return null;
    const tpl = pick(tpls, rng);
    const pool = nounsFor(tpl, cfg);
    if (!pool.length) continue;
    const noun = pickWeighted(pool, n => wordWeight(words[n.id]), rng);
    const plural = noun.gender === "pl" || (noun.plural && rng() < 0.3);
    if (plural && !noun.plural && noun.gender !== "pl") continue;
    const slot = slotOf(noun, plural);
    const answer = RELATIVE[tpl.case][slot];
    const d = plural ? "die" : { m: "der", f: "die", n: "das" }[noun.gender];
    const nounText = plural ? (noun.gender === "pl" ? noun.de : noun.plural) : noun.de;
    const sentence = `Das ${fill(tpl.text, nounText, plural).replace("{D}", d)}`;
    const c = caseById[tpl.case];
    return {
      key: `rel:${tpl.id}:${noun.id}:${plural ? "pl" : "sg"}`,
      item: `r:${tpl.id}`,
      kind: "rel",
      skill: "rel",
      nounId: noun.id,
      ...splitBlank(sentence),
      cue: "der/die/das…",
      gloss: `${nounText} = ${noun.en}${plural ? " (plural)" : ""}`,
      choices: REL_CHOICES,
      answer,
      why: `It points back to ${d} ${nounText} (${plural ? "plural" : SLOT_NAME[slot]}), and ${tpl.why}: ${c.name} → ${answer}.`,
      say: sentence.replace("___", answer),
    };
  }
  return null;
}

// ── which case after a preposition ───────────────────────────────────
const PREP_ANSWERS = { akk: "Akkusativ", dat: "Dativ", gen: "Genitiv", two: "Akk or Dat" };
export function prepQuestion(cfg = {}, rng = Math.random) {
  const groups = cfg.groups ?? ["akk", "dat", "two", "gen"];
  const open = groups.flatMap(g => PREPOSITIONS[g].filter(([p]) => isOn(cfg.off, `p:${p}`)).map(pe => [g, pe]));
  if (!open.length) return null;
  const [group, [prep, en]] = pick(open, rng);
  const choices = ["Akkusativ", "Dativ", "Genitiv", "Akk or Dat"].filter(c => groups.includes(Object.keys(PREP_ANSWERS).find(k => PREP_ANSWERS[k] === c)) || c === PREP_ANSWERS[group]);
  const why = group === "two"
    ? `${prep} (${en}) is a two-way preposition: accusative for a direction (Wohin?), dative for a location (Wo?).`
    : `${prep} (${en}) always takes the ${PREP_ANSWERS[group]}.`;
  return {
    key: `prep:${prep}`,
    item: `p:${prep}`,
    kind: "prep",
    skill: "prep",
    prompt: prep,
    gloss: en,
    choices: choices.length >= 2 ? choices : ["Akkusativ", "Dativ", "Genitiv", "Akk or Dat"],
    answer: PREP_ANSWERS[group],
    why,
  };
}

// ── personal pronouns ────────────────────────────────────────────────
export const PRON_TEMPLATES = [
  { case: "akk", text: "Ich sehe ___.", skip: ["ich", "wir"] },
  { case: "akk", text: "Das ist für ___.", skip: [] },
  { case: "akk", text: "Kennst du ___?", skip: ["du", "ihr"] },
  { case: "akk", text: "Ich rufe ___ morgen an.", skip: ["ich", "wir"] },
  { case: "akk", text: "Wir besuchen ___ am Sonntag.", skip: ["wir", "ihr"] },
  { case: "dat", text: "Ich helfe ___.", skip: ["ich", "wir"] },
  { case: "dat", text: "Das Buch gehört ___.", skip: [] },
  { case: "dat", text: "Kommst du mit ___?", skip: ["du", "ihr"] },
  { case: "dat", text: "Wie geht es ___?", skip: [] },
  { case: "dat", text: "Ich gebe ___ das Geld.", skip: ["ich", "wir"] },
];
const PRON_SIMPLE = [
  { nom: "ich", akk: "mich", dat: "mir" },
  { nom: "du", akk: "dich", dat: "dir" },
  { nom: "er", akk: "ihn", dat: "ihm" },
  { nom: "sie (she)", akk: "sie", dat: "ihr" },
  { nom: "wir", akk: "uns", dat: "uns" },
  { nom: "ihr", akk: "euch", dat: "euch" },
  { nom: "Sie", akk: "Sie", dat: "Ihnen" },
  { nom: "sie (they)", akk: "sie", dat: "ihnen" },
];
export function pronQuestion(cfg = {}, rng = Math.random) {
  const cases = cfg.cases ?? ["akk", "dat"];
  const tpls = PRON_TEMPLATES.filter((t, i) => cases.includes(t.case) && isOn(cfg.off, `pn:${i}`));
  if (!tpls.length) return null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const tpl = pick(tpls, rng);
    const p = pick(PRON_SIMPLE, rng);
    if (tpl.skip.includes(p.nom)) continue;
    const answer = p[tpl.case];
    const other = tpl.case === "akk" ? "dat" : "akk";
    const choices = shuffle(uniq([answer, p[other], p.nom.split(" ")[0], ...shuffle(PRON_SIMPLE, rng).map(x => x[tpl.case])]).slice(0, 4), rng);
    const sentence = tpl.text;
    return {
      key: `pron:${tpl.text}:${p.nom}`,
      item: `pn:${PRON_TEMPLATES.indexOf(tpl)}`,
      kind: "pron",
      skill: tpl.case,
      ...splitBlank(sentence),
      cue: p.nom,
      choices,
      answer,
      why: `${caseById[tpl.case].name}: ${p.nom.split(" ")[0]} → ${answer} (accusative ${p.akk}, dative ${p.dat}).`,
      say: sentence.replace("___", answer),
    };
  }
  return null;
}

// ── verbs ────────────────────────────────────────────────────────────
export function verbQuestion(cfg = {}, rng = Math.random) {
  const tenses = cfg.tenses ?? ["pres"];
  for (let attempt = 0; attempt < 30; attempt++) {
    const tenseId = pick(tenses, rng);
    const tense = tenseById[tenseId];
    let pool = cfg.verbs ? cfg.verbs.map(v => verbsByInf.get(v)).filter(Boolean) : verbs;
    if (cfg.maxLevel) pool = pool.filter(upTo(cfg.maxLevel));
    pool = pool.filter(v => isOn(cfg.off, `v:${v.inf}`));
    if (tenseId !== "perf") pool = pool.filter(v => !v.sep);
    if (!pool.length) continue;
    if (!pool.length) return null;
    const verb = pick(pool, rng);
    const forms = tense.fn(verb);
    const personIndex = Math.floor(rng() * PERSONS.length);
    const answer = forms[personIndex];
    const naive = naiveForms(verb, tenseId);
    const distract = uniq([naive[personIndex], ...forms, ...naive].filter(f => f && f !== answer));
    const choices = shuffle([answer, ...shuffle(distract, rng).slice(0, 3)], rng);
    const person = PERSONS[personIndex];
    const pronoun = person.id === "er" ? pick(["er", "sie", "es"], rng) : person.id === "sie" ? pick(["sie", "Sie"], rng) : person.label;
    return {
      key: `verb:${tenseId}:${verb.inf}:${person.id}`,
      item: `v:${verb.inf}`,
      kind: "verb",
      skill: "verb",
      before: `${pronoun} `,
      after: "",
      cue: `${verb.inf}, ${tense.name}`,
      gloss: `${verb.inf} = ${verb.en}`,
      choices,
      answer,
      why: `${verb.inf} in the ${tense.en}: ${forms.map((f, i) => `${PERSONS[i].id === "er" ? "er" : PERSONS[i].id} ${f}`).join(" · ")}`,
      say: `${pronoun} ${answer}`,
    };
  }
  return null;
}

// ── sound shifts ─────────────────────────────────────────────────────
const plainGerman = de => de.replace(/\s*\(.*\)$/, "");
export function soundQuestion(cfg = {}, rng = Math.random) {
  const shifts = cfg.shifts ? SHIFTS.filter(s => cfg.shifts.includes(s.id)) : SHIFTS;
  const open = shifts.flatMap(s => s.pairs.filter(([e]) => isOn(cfg.off, `s:${s.id}:${e}`)).map(pair => [s, pair]));
  if (!open.length) return null;
  const [shift, [en, de]] = pick(open, rng);
  const others = shuffle(SHIFTS.filter(s => s.id !== shift.id).flatMap(s => s.pairs.map(p => plainGerman(p[1]))), rng);
  const answer = plainGerman(de);
  const choices = shuffle(uniq([answer, ...others]).slice(0, 4), rng);
  return {
    key: `sound:${shift.id}:${en}`,
    item: `s:${shift.id}:${en}`,
    kind: "sound",
    skill: "sound",
    prompt: en,
    gloss: `${shift.from} → ${shift.to}`,
    choices,
    answer,
    why: `${en} → ${de}: ${shift.title}.`,
    say: answer,
  };
}

// ── prefixes (Wurzeln) ───────────────────────────────────────────────
// One item per prefixed verb or noun. A verb is asked four ways: what it
// means, which prefix gives a meaning, how it splits in the present, and
// its perfect. Wrong choices come from the same root, so the prefix is
// the only thing that tells them apart.
const PREFIX_WAYS = ["meaning", "pick", "split", "perfekt"];
export function prefixQuestion(cfg = {}, rng = Math.random) {
  const roots = cfg.roots ? ROOTS.filter(r => cfg.roots.includes(r.inf)) : ROOTS;
  const open = roots.flatMap(root => [
    ...root.verbs.map(v => ({ root, v, f: verbForms(root, v) })),
    ...root.nouns.map(n => ({ root, n, f: nounForms(root, n) })),
  ]).filter(x => isOn(cfg.off, x.f.id));
  if (!open.length) return null;
  const x = pick(open, rng);
  const { root, f } = x;
  const base = { key: "", item: f.id, kind: "prefix", skill: "prefix", say: f.say };
  const allNouns = ROOTS.flatMap(r => r.nouns);

  if (x.n) {
    const others = root.nouns.length >= 4 ? root.nouns : allNouns;
    const choices = shuffle(uniq([x.n.en, ...shuffle(others.filter(o => o.en !== x.n.en), rng).map(o => o.en)]).slice(0, 4), rng);
    const pre = prefixById.get(x.n.p);
    return {
      ...base,
      key: `prefix:${f.id}`,
      prompt: f.label,
      gloss: `${x.n.p}- (${pre?.means ?? ""}) + ${root.stem} (${root.stemEn})`,
      choices,
      answer: x.n.en,
      why: `${f.label} = ${x.n.en}${x.n.lit ? `: literally "${x.n.lit}"` : ""}. From ${root.inf}.`,
    };
  }

  const { v } = x;
  const pre = prefixById.get(v.p);
  const sepWord = f.sep ? "separable" : "inseparable";
  const why = `${v.p}- is ${sepWord} here (${pre.means}): er ${f.er}, ${f.perfekt}.`;
  const way = cfg.ways ? pick(cfg.ways, rng) : pick(PREFIX_WAYS, rng);
  const family = root.verbs.filter(o => o !== v);
  if (way === "meaning" || way === "pick") {
    const picks = shuffle(family, rng).filter(o => o.en !== v.en).slice(0, 3);
    if (way === "meaning") {
      return {
        ...base,
        key: `prefix:${f.id}:meaning`,
        prompt: f.say,
        gloss: `${v.p}- (${pre.means}) + ${root.inf} (${root.en})`,
        choices: shuffle([v.en, ...picks.map(o => o.en)], rng),
        answer: v.en,
        why: `${f.say} = ${v.en}${v.lit ? `: literally "${v.lit}"` : ""}. ${why}`,
      };
    }
    const forms = picks.map(o => verbForms(root, o).say).filter(s => s !== f.say);
    return {
      ...base,
      key: `prefix:${f.id}:pick`,
      prompt: v.en,
      gloss: `${root.inf} + which prefix?`,
      choices: shuffle(uniq([f.say, ...forms]), rng),
      answer: f.say,
      why: `${v.en} = ${f.say}. ${why}`,
    };
  }
  if (way === "split") {
    const glued = `er ${f.lead}${root.er}`;
    const split = `er ${root.er} … ${v.p}`;
    return {
      ...base,
      key: `prefix:${f.id}:split`,
      prompt: f.say,
      gloss: "Present tense, er:",
      choices: [glued, split],
      answer: `er ${f.er}`,
      why,
      say: `er ${f.er.replace(" … ", " ")}`,
    };
  }
  const bare = root.part.replace(/^ge/, "");
  const aux = f.aux === "s" ? "ist" : "hat";
  const other = f.aux === "s" ? "hat" : "ist";
  const wrong = f.sep ? [`ge${f.lead}${bare}`, `${f.lead}${bare}`] : [`ge${f.lead}${bare}`, `${f.lead}${root.part}`];
  return {
    ...base,
    key: `prefix:${f.id}:perfekt`,
    prompt: f.say,
    gloss: "Perfekt, er:",
    choices: shuffle(uniq([f.perfekt, ...wrong.map(w => `${aux} ${w}`), `${other} ${f.part}`]), rng),
    answer: f.perfekt,
    why: `${f.sep ? `Separable, so ge- goes between ${v.p} and ${root.inf}` : `Inseparable, so no ge-`}: er ${f.perfekt}.`,
    say: `er ${f.perfekt}`,
  };
}

// ── Endungen: gender from the ending ─────────────────────────────────
// Items: e:<rule>:<word> for a suffix word, e:<rule> for "-ung is…?",
// k:<head>:<word> for a compound. Exceptions come up about a quarter of
// the time, so they stick too.
const GENDER_WORD = { m: "der (masculine)", f: "die (feminine)", n: "das (neuter)" };

export function endingPool(cfg = {}, { all = false } = {}) {
  const set = cfg.set ?? "all";
  const rules = suffixes.filter(r => (!cfg.rules || cfg.rules.includes(r.id)) && (!cfg.maxLevel || levelIndex(r.level) <= levelIndex(cfg.maxLevel)));
  const hs = heads.filter(h => !cfg.heads || cfg.heads.includes(h.id));
  const out = [];
  if (set !== "heads" && !cfg.heads) {
    for (const r of rules) {
      out.push({ id: `e:${r.id}`, type: "rule", rule: r });
      for (const w of r.words) out.push({ id: `e:${r.id}:${w.de}`, type: "word", rule: r, w, exception: false });
      for (const w of r.except) out.push({ id: `e:${r.id}:${w.de}`, type: "word", rule: r, w, exception: true });
    }
  }
  if (set !== "suffixes" && !cfg.rules) {
    for (const h of hs) {
      for (const w of h.words) out.push({ id: `k:${h.id}:${w.de}`, type: "head", head: h, w, exception: false });
      for (const w of h.except) out.push({ id: `k:${h.id}:${w.de}`, type: "head", head: h, w, exception: true });
    }
  }
  return all ? out : out.filter(x => isOn(cfg.off, x.id));
}

export function endingQuestion(cfg = {}, rng = Math.random) {
  const pool = endingPool(cfg);
  if (!pool.length) return null;
  const odd = pool.filter(x => x.exception);
  const plain = pool.filter(x => !x.exception);
  const x = odd.length && (!plain.length || rng() < 0.25) ? pick(odd, rng) : pick(plain, rng);
  const base = { key: `ending:${x.id}`, item: x.id, kind: "ending", skill: "gender", choices: ["der", "die", "das"] };
  if (x.type === "rule") {
    const r = x.rule;
    const ex = r.words.slice(0, 2).map(w => `${END_ARTICLE[r.gender]} ${w.de}`).join(", ");
    return {
      ...base,
      prompt: `Nouns ending in ${r.end} are…`,
      gloss: "der, die or das?",
      choices: ["der", "die", "das"],
      answer: END_ARTICLE[r.gender],
      why: `${r.end} → ${GENDER_WORD[r.gender]}, ${HOW[r.how].label}: ${ex}.${r.except.length ? ` Watch: ${r.except.slice(0, 2).map(w => `${END_ARTICLE[w.gender]} ${w.de}`).join(", ")}.` : ""}`,
      say: ex,
    };
  }
  const art = END_ARTICLE[x.w.gender];
  if (x.type === "head") {
    const h = x.head;
    const [front, back] = splitCompound(x.w.de, h.head);
    const why = x.exception
      ? `${art} ${x.w.de}: an exception. ${x.w.why}.`
      : `${front}·${back}: the last word decides, and it's ${END_ARTICLE[h.gender]} ${h.head} (${h.en}). So ${art} ${x.w.de}.`;
    return { ...base, prompt: x.w.de, gloss: x.w.en, answer: art, why, say: `${art} ${x.w.de}` };
  }
  const r = x.rule;
  const why = x.exception
    ? `${art} ${x.w.de}: an exception to ${r.end} → ${END_ARTICLE[r.gender]}. ${x.w.why}.`
    : `${r.end} → ${END_ARTICLE[r.gender]} (${HOW[r.how].label}). ${art} ${x.w.de}.`;
  return { ...base, prompt: x.w.de, gloss: x.w.en, answer: art, why, say: `${art} ${x.w.de}` };
}

// ── path units ───────────────────────────────────────────────────────
export function phraseQuestion(unit, rng, reverse = false, off = null) {
  const open = unit.phrases.map((p, i) => i).filter(i => isOn(off, `ph:${unit.id}:${i}`));
  if (!open.length) return null;
  const pi = pick(open, rng);
  const [de, en] = unit.phrases[pi];
  const item = `ph:${unit.id}:${pi}`;
  const level = UNITS.filter(u => u.level === unit.level).flatMap(u => u.phrases);
  if (reverse) {
    const choices = shuffle(uniq([en, ...shuffle(level.map(p => p[1]).filter(p => p !== en), rng)]).slice(0, 4), rng);
    return { key: `phrase-de:${unit.id}:${de}`, item, kind: "phrase", skill: "phrase", prompt: de, gloss: "What does it mean?", choices, answer: en, why: `${de} = ${en}`, say: de, sayPrompt: true };
  }
  const choices = shuffle(uniq([de, ...shuffle(level.map(p => p[0]).filter(p => p !== de), rng)]).slice(0, 4), rng);
  return { key: `phrase:${unit.id}:${de}`, item, kind: "phrase", skill: "phrase", prompt: en, gloss: "Pick the German", choices, answer: de, why: `${de} = ${en}`, say: de };
}

export function quizQuestion(unit, q, i, rng) {
  const [prompt, choices, a, why] = q;
  return { key: `quiz:${unit.id}:${i}`, item: `q:${unit.id}:${i}`, kind: "quiz", skill: "quiz", prompt, choices: shuffle(choices, rng), answer: choices[a], why };
}

export const GENERATORS = { case: caseQuestion, gender: genderQuestion, adj: adjQuestion, rel: relQuestion, prep: prepQuestion, pron: pronQuestion, verb: verbQuestion, sound: soundQuestion, prefix: prefixQuestion, ending: endingQuestion };

/** A question from a drill config ({ kind, …options }). */
export function drillQuestion(drill, rng = Math.random, words = {}) {
  const gen = GENERATORS[drill.kind];
  return gen ? gen(drill, rng, words) : null;
}

/** Review drills that top up a unit check: the cases never stop coming back. */
const REVIEW = {
  A1: [{ kind: "case", cases: ["nom", "akk"], dets: ["def", "ein", "kein"] }, { kind: "gender", levels: ["A1"] }],
  A2: [{ kind: "case", cases: ["akk", "dat"], dets: ["def", "ein", "mein"] }, { kind: "adj", patterns: ["weak", "mixed"] }],
  B1: [{ kind: "case", dets: ["def", "ein", "mein", "unser"] }, { kind: "adj", patterns: ["weak", "mixed", "strong"] }, { kind: "rel" }],
  B2: [{ kind: "case", dets: ["def", "ein", "mein", "dein", "unser", "ihr"] }, { kind: "adj" }, { kind: "rel" }],
  C1: [{ kind: "case", dets: ["def", "ein", "mein", "unser", "ihr", "euer"] }, { kind: "adj" }, { kind: "rel" }],
};

/** The ten questions of a unit's check. */
export function unitCheck(unitId, rng = Math.random, words = {}) {
  const unit = unitsById.get(unitId);
  if (!unit) return [];
  const items = [];
  const seen = new Set();
  const add = q => {
    if (q && !seen.has(q.key) && items.length < CHECK_LENGTH) {
      seen.add(q.key);
      items.push(q);
    }
  };
  shuffle(unit.quiz.map((q, i) => quizQuestion(unit, q, i, rng)), rng).slice(0, unit.drills.length ? 4 : 6).forEach(add);
  const phraseCount = unit.drills.length ? 2 : 3;
  for (let i = 0, n = 0; i < 20 && n < phraseCount; i++) {
    const before = items.length;
    add(phraseQuestion(unit, rng, i % 2 === 1));
    if (items.length > before) n++;
  }
  const drills = unit.drills.map(d => ({ maxLevel: unit.level, ...d }));
  for (let i = 0; drills.length && items.length < CHECK_LENGTH && i < 80; i++) add(drillQuestion(drills[i % drills.length], rng, words));
  const review = REVIEW[unit.level].map(d => ({ maxLevel: unit.level, ...d }));
  for (let i = 0; items.length < CHECK_LENGTH && i < 60; i++) add(drillQuestion(review[i % review.length], rng, words));
  return shuffle(items, rng);
}

/**
 * One endless-practice question for a unit: its drills, its quiz and its
 * phrases. Items in off are skipped; when one source has nothing left
 * switched on, the others fill in.
 */
export function unitPractice(unit, rng = Math.random, words = {}, off = null, run = {}) {
  const drills = unit.drills.map(d => ({ maxLevel: unit.level, ...d, off, ...run }));
  const quiz = unit.quiz.map((q, i) => i).filter(i => isOn(off, `q:${unit.id}:${i}`));
  const sources = [];
  if (drills.length) sources.push([2, () => drillQuestion(pick(drills, rng), rng, words)]);
  if (quiz.length) sources.push([drills.length ? 1 : 2, () => {
    const i = pick(quiz, rng);
    return quizQuestion(unit, unit.quiz[i], i, rng);
  }]);
  sources.push([drills.length ? 1 : 2, () => phraseQuestion(unit, rng, rng() < 0.5, off)]);
  for (let attempt = 0; attempt < 12; attempt++) {
    const [, make] = pickWeighted(sources, s => s[0], rng);
    const q = make();
    if (q) return { ...q, level: q.level ?? unit.level };
  }
  for (const [, make] of sources) {
    const q = make();
    if (q) return { ...q, level: q.level ?? unit.level };
  }
  return null;
}
