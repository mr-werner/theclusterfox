// Conjugation for the verb drills: present, simple past (Präteritum) and
// perfect, built from data/verbs.js.

const stemOf = inf => inf.replace(/e?n$/, "");

// arbeit-, find-, öffn- take an extra e before -st and -t.
const needsE = stem => /[td]$/.test(stem) || /[^aeiouäöülrhmn][mn]$/.test(stem);
// heiß-, tanz-, reis-: du heißt, not du heißst.
const sibilant = stem => /(s|ß|x|z)$/.test(stem);

const ENDINGS = ["e", "st", "t", "en", "t", "en"];

/** Present tense, six forms: ich du er wir ihr sie. */
export function present(verb) {
  if (verb.present) return verb.present;
  const stem = stemOf(verb.inf);
  const forms = ENDINGS.map((ending, i) => {
    if (i === 1 && sibilant(stem)) return `${stem}t`;
    if ((i === 1 || i === 2 || i === 4) && needsE(stem)) return `${stem}e${ending}`;
    return stem + ending;
  });
  if (verb.du) forms[1] = verb.du;
  if (verb.er) forms[2] = verb.er;
  return forms;
}

/** Simple past, six forms. */
export function prateritum(verb) {
  if (verb.prat && !/e$/.test(verb.prat)) {
    // Strong: fuhr, fuhrst, fuhr, fuhren, fuhrt, fuhren.
    const s = verb.prat;
    const st = sibilant(s) ? "est" : "st";
    const t = /[td]$/.test(s) ? "et" : "t";
    return [s, s + st, s, `${s}en`, s + t, `${s}en`];
  }
  // Weak, or a mixed verb with its own stem (brachte, wusste, wurde).
  const base = verb.prat ?? (() => {
    const stem = stemOf(verb.inf);
    return needsE(stem) ? `${stem}ete` : `${stem}te`;
  })();
  return [base, `${base}st`, base, `${base}n`, `${base}t`, `${base}n`];
}

const AUX = {
  h: ["habe", "hast", "hat", "haben", "habt", "haben"],
  s: ["bin", "bist", "ist", "sind", "seid", "sind"],
};

/** Perfect, six forms: "bin gefahren". */
export function perfekt(verb) {
  return AUX[verb.aux].map(a => `${a} ${verb.part}`);
}

export const TENSES = [
  { id: "pres", name: "Präsens", en: "present", fn: present },
  { id: "prat", name: "Präteritum", en: "simple past", fn: prateritum },
  { id: "perf", name: "Perfekt", en: "perfect (spoken past)", fn: perfekt },
];
export const tenseById = Object.fromEntries(TENSES.map(t => [t.id, t]));

/** What a learner who forgot the irregularity would write. */
export function naiveForms(verb, tense) {
  const plain = { inf: verb.inf, part: verb.part, aux: verb.aux };
  if (tense === "pres") return present(plain);
  if (tense === "prat") return prateritum(plain);
  const stem = stemOf(verb.inf);
  const wrongPart = /^ge/.test(verb.part) ? `ge${stem}t` : `ge${verb.part}`;
  const otherAux = verb.aux === "h" ? "s" : "h";
  return AUX[otherAux].map(a => `${a} ${verb.part}`).concat(AUX[verb.aux].map(a => `${a} ${wrongPart}`));
}
