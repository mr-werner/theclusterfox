// Satzleiter: three steps from recognising the verbs to writing the whole
// sentence. This builds the word bank (the right verbs plus believable
// wrong ones) and checks the gaps.

import { verbs } from "../data/verbs.js";
import { ladderFor, LADDER_SENTENCES } from "../data/verbLadder.js";
import { present } from "./conjugate.js";
import { loose } from "./answers.js";
import { shuffle } from "./drills.js";

export const STEPS = [
  { id: 1, name: "Word bank", blurb: "Fill the verb gaps from the tiles." },
  { id: 2, name: "Type the verbs", blurb: "Same gaps, no tiles: type each verb." },
  { id: 3, name: "Whole sentence", blurb: "Write the whole German sentence from the English." },
];

/** Right answers in a row that suggest moving up a step. */
export const STEP_UP_AFTER = 6;

const AUX = {
  h: ["habe", "hast", "hat", "haben", "habt", "haben"],
  s: ["bin", "bist", "ist", "sind", "seid", "sind"],
};
const MOCHTEN = ["möchte", "möchtest", "möchte", "möchten", "möchtet", "möchten"];
const MODALS = [MOCHTEN, ...verbs.filter(v => v.modal).map(v => v.present)];
const TABLES = [AUX.h, AUX.s, ...MODALS, ...verbs.filter(v => v.present && !v.modal).map(v => v.present)];

const stemOf = inf => inf.replace(/e?n$/, "");
const byPart = new Map(verbs.map(v => [v.part, v]));
const byInf = new Map(verbs.map(v => [v.inf, v]));

/** Wrong answers a learner might reach for instead of word. */
export function distractorsFor(word) {
  const w = word.toLowerCase();
  const cap = word[0] !== w[0];
  const out = new Set();
  // A form of haben, sein, a modal or möchten: the other helper, other persons.
  const pi = AUX.h.indexOf(w) >= 0 ? AUX.h.indexOf(w) : AUX.s.indexOf(w);
  if (pi >= 0) {
    out.add((AUX.h.includes(w) ? AUX.s : AUX.h)[pi]);
  }
  for (const table of TABLES) {
    if (!table.includes(w)) continue;
    for (const f of table) out.add(f);
    // The made-up regular form of a modal: können → könne.
    if (MODALS.includes(table)) out.add(`${table[3].replace(/en$/, "")}e`);
  }
  // A participle: the regular-looking wrong one and the infinitive.
  const v = byPart.get(w);
  if (v) {
    out.add(v.inf);
    if (/^ge/.test(v.part)) out.add(`ge${stemOf(v.inf)}${/[td]$/.test(stemOf(v.inf)) ? "et" : "t"}`);
    else out.add(`ge${v.part}`);
    if (/en$/.test(v.part) && /^ge/.test(v.part)) out.add(v.part.replace(/en$/, "t"));
  }
  // An infinitive: its participle and a conjugated form.
  if (!v && /e?n$/.test(w) && !TABLES.some(t => t.includes(w))) {
    const known = byInf.get(w);
    if (known && !known.sep) {
      out.add(known.part);
      out.add(present(known)[2]);
    } else if (known) {
      out.add(known.part);
      out.add(`${stemOf(w)}t`);
    } else {
      out.add(`ge${stemOf(w)}t`);
      out.add(`${stemOf(w)}t`);
    }
  }
  out.delete(w);
  return [...out].filter(Boolean).map(f => (cap ? f.charAt(0).toUpperCase() + f.slice(1) : f));
}

/** The tiles for step 1: every gap's verb plus a few wrong ones, shuffled. */
export function wordBank(sentence, rng = Math.random) {
  const right = sentence.gaps;
  const wrong = new Set();
  for (const g of right) for (const d of shuffle(distractorsFor(g), rng).slice(0, 2)) wrong.add(d);
  for (const g of right) wrong.delete(g);
  const want = Math.max(3, right.length + 1);
  return shuffle([...right, ...shuffle([...wrong], rng).slice(0, want)], rng);
}

/** Is a typed or placed gap right? Capitals and ae/oe/ue are forgiven. */
export const gapRight = (typed, gap) => loose(typed) === loose(gap);

/** The plain German sentence and every correct version. */
export const answersOf = s => [s.de, ...s.alts];

export const ladderItems = unitId =>
  ladderFor(unitId).map(s => ({ id: `l:${s.id}`, label: s.de, sub: s.en, group: "Sentences" }));

export { ladderFor, LADDER_SENTENCES };
