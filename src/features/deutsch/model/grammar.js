// German case grammar as data and small pure functions: the article
// tables, how a noun changes in each case, adjective endings and relative
// pronouns. Everything the drills generate is built from these, and the
// reference tables in the app show the same objects.

import { GEN_OVERRIDES } from "../data/nouns.js";

export const CASES = [
  { id: "nom", name: "Nominativ", short: "Nom", en: "nominative", q: "Wer? Was?", role: "the subject: who or what does the action" },
  { id: "akk", name: "Akkusativ", short: "Akk", en: "accusative", q: "Wen? Was?", role: "the direct object: who or what the action is done to" },
  { id: "dat", name: "Dativ", short: "Dat", en: "dative", q: "Wem?", role: "the indirect object: who gets or benefits; also after dative prepositions and verbs" },
  { id: "gen", name: "Genitiv", short: "Gen", en: "genitive (possessive)", q: "Wessen?", role: "possession (whose?), and after genitive prepositions" },
];
export const CASE_IDS = CASES.map(c => c.id);
export const caseById = Object.fromEntries(CASES.map(c => [c.id, c]));

// Slots: m f n pl.
export const SLOTS = ["m", "f", "n", "pl"];
export const SLOT_NAME = { m: "masculine", f: "feminine", n: "neuter", pl: "plural" };

export const DEFINITE = {
  nom: { m: "der", f: "die", n: "das", pl: "die" },
  akk: { m: "den", f: "die", n: "das", pl: "die" },
  dat: { m: "dem", f: "der", n: "dem", pl: "den" },
  gen: { m: "des", f: "der", n: "des", pl: "der" },
};

// Endings for ein, kein and the possessives (the "ein-words").
export const EIN_ENDINGS = {
  nom: { m: "", f: "e", n: "", pl: "e" },
  akk: { m: "en", f: "e", n: "", pl: "e" },
  dat: { m: "em", f: "er", n: "em", pl: "en" },
  gen: { m: "es", f: "er", n: "es", pl: "er" },
};

export const RELATIVE = {
  nom: { m: "der", f: "die", n: "das", pl: "die" },
  akk: { m: "den", f: "die", n: "das", pl: "die" },
  dat: { m: "dem", f: "der", n: "dem", pl: "denen" },
  gen: { m: "dessen", f: "deren", n: "dessen", pl: "deren" },
};

// The determiners the drills use. stem is what the endings attach to.
export const DETERMINERS = [
  { id: "def", stem: null, label: "der/die/das", en: "the" },
  { id: "ein", stem: "ein", label: "ein", en: "a" },
  { id: "kein", stem: "kein", label: "kein", en: "no / not a" },
  { id: "mein", stem: "mein", label: "mein", en: "my" },
  { id: "dein", stem: "dein", label: "dein", en: "your (du)" },
  { id: "sein", stem: "sein", label: "sein", en: "his / its" },
  { id: "ihr", stem: "ihr", label: "ihr", en: "her / their" },
  { id: "unser", stem: "unser", label: "unser", en: "our" },
  { id: "euer", stem: "euer", label: "euer", en: "your (ihr)" },
  { id: "Ihr", stem: "Ihr", label: "Ihr", en: "your (Sie)" },
];
export const detById = Object.fromEntries(DETERMINERS.map(d => [d.id, d]));
export const POSSESSIVES = ["mein", "dein", "sein", "ihr", "unser", "euer", "Ihr"];

/** The ein-word with its ending: euer + e = eure. */
export function einForm(stem, ending) {
  if (stem === "euer" && ending) return `eur${ending}`;
  return stem + ending;
}

/** The determiner for a case and slot ("def" | "ein" | "kein" | possessive id). */
export function determiner(detId, caseId, slot) {
  if (detId === "def") return DEFINITE[caseId][slot];
  const det = detById[detId];
  if (!det) throw new Error(`unknown determiner ${detId}`);
  if (detId === "ein" && slot === "pl") return null;
  return einForm(det.stem, EIN_ENDINGS[caseId][slot]);
}

/** Every form a determiner takes, for answer choices: der die das den dem des. */
export function determinerChoices(detId) {
  if (detId === "def") return ["der", "die", "das", "den", "dem", "des"];
  const stem = detById[detId].stem;
  return ["", "e", "en", "em", "er", "es"].map(e => einForm(stem, e));
}

const SIBILANT = /(s|ß|x|z|sch)$/;

/** The noun as it appears in a case: dem Kind, den Kindern, des Hundes, den Jungen. */
export function nounForm(noun, caseId, plural = false) {
  if (plural || noun.gender === "pl") {
    const pl = noun.gender === "pl" ? noun.de : noun.plural;
    if (!pl) return null;
    if (caseId === "dat" && !/[ns]$/.test(pl)) return `${pl}n`;
    return pl;
  }
  if (noun.weak) {
    if (caseId === "nom") return noun.de;
    if (caseId === "gen") return noun.gen ?? noun.oblique;
    return noun.oblique;
  }
  if (caseId === "gen" && (noun.gender === "m" || noun.gender === "n")) {
    if (noun.gen) return noun.gen;
    if (GEN_OVERRIDES[noun.de]) return GEN_OVERRIDES[noun.de];
    if (/nis$/.test(noun.de)) return `${noun.de}ses`;
    if (SIBILANT.test(noun.de)) return `${noun.de}es`;
    // One-syllable native nouns usually take -es (des Arztes, des Tages);
    // loanwords with an -s plural (Chef, Park, Job) and vowel endings take -s.
    const syllables = (noun.de.match(/[aeiouäöüy]+/gi) ?? []).length;
    if (syllables === 1 && !/[aeiouäöüy]$/i.test(noun.de) && !/s$/.test(noun.plural ?? "")) return `${noun.de}es`;
    return `${noun.de}s`;
  }
  return noun.de;
}

/** The slot a noun fills: m f n pl. */
export const slotOf = (noun, plural) => (plural || noun.gender === "pl" ? "pl" : noun.gender);

// Adjective endings. weak after der-words, mixed after ein-words, strong
// with no article.
export const ADJ_ENDINGS = {
  weak: {
    nom: { m: "e", f: "e", n: "e", pl: "en" },
    akk: { m: "en", f: "e", n: "e", pl: "en" },
    dat: { m: "en", f: "en", n: "en", pl: "en" },
    gen: { m: "en", f: "en", n: "en", pl: "en" },
  },
  mixed: {
    nom: { m: "er", f: "e", n: "es", pl: "en" },
    akk: { m: "en", f: "e", n: "es", pl: "en" },
    dat: { m: "en", f: "en", n: "en", pl: "en" },
    gen: { m: "en", f: "en", n: "en", pl: "en" },
  },
  strong: {
    nom: { m: "er", f: "e", n: "es", pl: "e" },
    akk: { m: "en", f: "e", n: "es", pl: "e" },
    dat: { m: "em", f: "er", n: "em", pl: "en" },
    gen: { m: "en", f: "er", n: "en", pl: "er" },
  },
};
export const ADJ_PATTERN = { weak: "after der, die, das (weak)", mixed: "after ein, kein, mein… (mixed)", strong: "with no article (strong)" };

export const adjPatternFor = detId => (detId === null ? "strong" : detId === "def" ? "weak" : "mixed");

// Personal pronouns by case.
export const PRONOUNS = [
  { nom: "ich", akk: "mich", dat: "mir", poss: "mein" },
  { nom: "du", akk: "dich", dat: "dir", poss: "dein" },
  { nom: "er", akk: "ihn", dat: "ihm", poss: "sein" },
  { nom: "sie", akk: "sie", dat: "ihr", poss: "ihr" },
  { nom: "es", akk: "es", dat: "ihm", poss: "sein" },
  { nom: "wir", akk: "uns", dat: "uns", poss: "unser" },
  { nom: "ihr", akk: "euch", dat: "euch", poss: "euer" },
  { nom: "sie / Sie", akk: "sie / Sie", dat: "ihnen / Ihnen", poss: "ihr / Ihr" },
];

// Prepositions and the case they take.
export const PREPOSITIONS = {
  akk: [
    ["durch", "through"], ["für", "for"], ["gegen", "against; around (time)"], ["ohne", "without"], ["um", "around; at (time)"], ["bis", "until"], ["entlang", "along (after the noun)"],
  ],
  dat: [
    ["aus", "out of; from"], ["bei", "at; near; with"], ["mit", "with; by (bus)"], ["nach", "after; to (places)"], ["seit", "since; for (time)"], ["von", "from; of; by"], ["zu", "to"], ["gegenüber", "opposite"], ["ab", "from (on)"],
  ],
  two: [
    ["an", "at; on (vertical)"], ["auf", "on (on top)"], ["hinter", "behind"], ["in", "in; into"], ["neben", "next to"], ["über", "over; above; about"], ["unter", "under; among"], ["vor", "in front of; before; ago"], ["zwischen", "between"],
  ],
  gen: [
    ["wegen", "because of"], ["trotz", "despite"], ["während", "during"], ["statt / anstatt", "instead of"], ["innerhalb", "within"], ["außerhalb", "outside of"], ["aufgrund", "on the basis of"], ["angesichts", "in view of"], ["hinsichtlich", "regarding"],
  ],
};

export const CONTRACTIONS = [
  ["an dem", "am"], ["an das", "ans"], ["in dem", "im"], ["in das", "ins"], ["bei dem", "beim"], ["von dem", "vom"], ["zu dem", "zum"], ["zu der", "zur"],
];
const contractionMap = Object.fromEntries(CONTRACTIONS);
export const contract = (prep, article) => contractionMap[`${prep} ${article}`] ?? null;

export const DATIVE_VERBS = [
  ["helfen", "to help"], ["danken", "to thank"], ["gefallen", "to please (I like it: es gefällt mir)"], ["gehören", "to belong to"], ["antworten", "to answer (someone)"], ["schmecken", "to taste good to"], ["passen", "to fit; suit"], ["gratulieren", "to congratulate"], ["glauben", "to believe (someone)"], ["folgen", "to follow"], ["begegnen", "to run into"], ["vertrauen", "to trust"], ["zuhören", "to listen to"], ["fehlen", "to be missing (to someone)"], ["wehtun", "to hurt"],
];

// Gender clues from a noun's ending or meaning, most reliable first.
// share is roughly how often the rule holds in everyday vocabulary.
export const GENDER_RULES = [
  { id: "chen", gender: "n", match: /(chen|lein)$/, label: "-chen, -lein", share: "always", tip: "Little things are neuter: das Mädchen, das Brötchen." },
  { id: "ung", gender: "f", match: /ung$/, label: "-ung", share: "always", tip: "die Zeitung, die Wohnung, die Meinung." },
  { id: "heit", gender: "f", match: /(heit|keit)$/, label: "-heit, -keit", share: "always", tip: "die Freiheit, die Möglichkeit." },
  { id: "schaft", gender: "f", match: /schaft$/, label: "-schaft", share: "always", tip: "die Freundschaft, die Wissenschaft." },
  { id: "ion", gender: "f", match: /ion$/, label: "-ion", share: "always", tip: "die Information, die Religion." },
  { id: "tat", gender: "f", match: /tät$/, label: "-tät", share: "always", tip: "die Universität." },
  { id: "in", gender: "f", match: /(erin|arin|tin|gin|fin|ndin)$/, label: "-in (women)", share: "always", tip: "Female versions of people: die Lehrerin, die Ärztin." },
  { id: "ei", gender: "f", match: /ei$/, label: "-ei", share: "almost always", tip: "die Bäckerei, die Polizei. Watch: das Ei." },
  { id: "ie", gender: "f", match: /ie$/, label: "-ie", share: "almost always", tip: "die Familie, die Industrie. Watch: das Knie." },
  { id: "ik", gender: "f", match: /ik$/, label: "-ik", share: "almost always", tip: "die Musik, die Politik, die Fabrik." },
  { id: "ur", gender: "f", match: /ur$/, label: "-ur", share: "mostly", tip: "die Natur, die Kultur, die Tastatur." },
  { id: "ling", gender: "m", match: /ling$/, label: "-ling", share: "always", tip: "der Frühling, der Schmetterling." },
  { id: "ismus", gender: "m", match: /ismus$/, label: "-ismus", share: "always", tip: "der Tourismus." },
  { id: "ment", gender: "n", match: /ment$/, label: "-ment", share: "mostly", tip: "das Medikament, das Dokument. Watch: der Moment." },
  { id: "ist", gender: "m", match: /(ist|ent|ant)$/, label: "-ist, -ent, -ant (people)", share: "mostly", tip: "der Tourist, der Student, der Elefant. Watch: das Talent, das Restaurant." },
  { id: "ig", gender: "m", match: /(ig|ich|or)$/, label: "-ig, -ich, -or", share: "mostly", tip: "der Honig, der Teppich, der Motor." },
  { id: "um", gender: "n", match: /um$/, label: "-um", share: "mostly", tip: "das Museum, das Zentrum, das Datum. Watch: der Raum." },
  { id: "nis", gender: "n", match: /nis$/, label: "-nis", share: "mostly", tip: "das Ergebnis, das Zeugnis. Watch: die Erkenntnis, die Kenntnis." },
  { id: "o", gender: "n", match: /o$/, label: "-o", share: "mostly", tip: "das Auto, das Kino, das Büro. Watch: der Zoo." },
  { id: "ge", gender: "n", match: /^Ge/, label: "Ge-", share: "often", tip: "das Gemüse, das Gesicht, das Gebäude. Watch: die Geschichte, der Geburtstag." },
  { id: "e", gender: "f", match: /e$/, label: "-e", share: "about 9 in 10", tip: "die Lampe, die Straße. Watch: der Junge, der Käse, das Auge, das Ende." },
  { id: "er", gender: "m", match: /er$/, label: "-er", share: "about 6 in 10", tip: "der Lehrer, der Computer. Watch: das Fenster, die Butter, die Mutter." },
  { id: "en", gender: "m", match: /en$/, label: "-en", share: "often", tip: "der Garten, der Kuchen. Nouns made from verbs are neuter: das Essen, das Leben." },
];

export const MEANING_RULES = [
  { gender: "m", label: "Days, months, seasons", ex: "der Montag, der Januar, der Sommer" },
  { gender: "m", label: "Weather and compass points", ex: "der Regen, der Schnee, der Wind, der Norden" },
  { gender: "m", label: "Male people and animals", ex: "der Vater, der Hahn" },
  { gender: "m", label: "Most alcohol and car brands", ex: "der Wein, der Schnaps, der BMW (but das Bier)" },
  { gender: "f", label: "Female people and animals", ex: "die Mutter, die Kuh (but das Mädchen, das Weib)" },
  { gender: "f", label: "Numbers as nouns, most rivers in Germany", ex: "die Eins, die Elbe (but der Rhein)" },
  { gender: "n", label: "Verbs used as nouns", ex: "das Essen, das Leben, das Schwimmen" },
  { gender: "n", label: "Most countries, cities, metals and colors", ex: "(das) Deutschland, das Gold, das Blau" },
  { gender: "n", label: "Young of animals", ex: "das Kalb, das Lamm, das Küken" },
  { gender: "*", label: "Compound nouns take the last word's gender", ex: "das Haus + die Tür = die Haustür" },
];

/** The first ending rule a noun matches, and whether it follows it. */
export function genderClue(noun) {
  if (noun.gender === "pl") return null;
  for (const rule of GENDER_RULES) {
    if (rule.match.test(noun.de)) return { rule, follows: rule.gender === noun.gender };
  }
  return null;
}
