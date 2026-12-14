// The verb list (Verben tab): every verb with what it means, its tables in
// the present, simple past and perfect, what kind of verb it is and how
// it's used. Built from data/verbs.js and the conjugation in conjugate.js.

import { verbs, verbsByInf, PERSONS } from "../data/verbs.js";
import { VERB_EXAMPLES } from "../data/verbExamples.js";
import { present, prateritum, perfekt } from "./conjugate.js";

export const VERB_TYPES = [
  { id: "regular", name: "Regular", blurb: "Weak verbs: stem + -te in the past, ge- … -t in the perfect. Learn one, know them all." },
  { id: "strong", name: "Irregular", blurb: "Strong verbs: the vowel changes (fahren, fuhr, gefahren), the participle ends in -en. Learn the three forms." },
  { id: "mixed", name: "Mixed", blurb: "A changed stem with regular endings: bringen, brachte, gebracht." },
  { id: "modal", name: "Modal", blurb: "können, müssen, wollen…: no ending in ich and er, and the other verb goes to the end." },
  { id: "sep", name: "Separable", blurb: "The prefix jumps to the end in the present (ich stehe auf) and ge- goes in the middle (aufgestanden)." },
];
export const typeById = Object.fromEntries(VERB_TYPES.map(t => [t.id, t]));

/** A separable verb split: { prefix, base } (aufstehen → auf + stehen). */
export function splitSeparable(verb) {
  if (!verb.sep) return null;
  const at = verb.part.indexOf("ge");
  const prefix = at > 0 ? verb.part.slice(0, at) : "";
  const baseInf = verb.inf.slice(prefix.length);
  const known = verbsByInf.get(baseInf);
  const base = { ...(known ?? { inf: baseInf, part: verb.part.slice(prefix.length), aux: verb.aux }), ...(verb.base ?? {}) };
  return { prefix, base };
}

const isStrongPast = v => v.prat && !/e$/.test(v.prat);

/** regular, strong, mixed, modal or sep. */
export function verbType(verb) {
  if (verb.modal) return "modal";
  if (verb.sep) return "sep";
  if (verb.present || isStrongPast(verb) || verb.du || verb.er) return "strong";
  if (verb.prat) return "mixed";
  return "regular";
}

/** Does the present change its vowel in du and er (fahren: fährst)? */
export const stemChanges = verb => {
  const v = verb.sep ? splitSeparable(verb).base : verb;
  return Boolean(v.du || v.er);
};

/** The three tables, six forms each, ready to show (separable verbs split). */
export function verbTables(verb) {
  const split = splitSeparable(verb);
  if (split) {
    const { prefix, base } = split;
    return {
      pres: present(base).map(f => `${f} ${prefix}`),
      prat: prateritum(base).map(f => `${f} ${prefix}`),
      perf: perfekt(verb),
    };
  }
  return { pres: present(verb), prat: prateritum(verb), perf: perfekt(verb) };
}

/** The three forms to learn: er fährt · fuhr · ist gefahren. */
export function principalParts(verb) {
  const t = verbTables(verb);
  return { er: t.pres[2], prat: t.prat[0], perf: t.perf[2] };
}

const PERSON_LABELS = PERSONS.map(p => p.label);
export const personLabels = () => PERSON_LABELS;

/** Why the verb takes haben or sein, and how its participle is built. */
export function perfectNotes(verb) {
  const notes = [];
  if (verb.aux === "s") {
    if (["sein", "bleiben", "werden"].includes(verb.inf)) notes.push(`${verb.inf} takes sein in the perfect: it's one of the few verbs that do without moving (sein, bleiben, werden).`);
    else if (["sterben", "wachsen", "einschlafen", "aufwachen"].includes(verb.inf)) notes.push(`sein, because ${verb.inf} is a change of state.`);
    else notes.push(`sein, because ${verb.inf} is movement or a change of position. Verbs of moving from A to B and of change take sein.`);
  } else {
    notes.push("haben, like most verbs: everything with an object (Ich habe das Buch gelesen) and everything that isn't movement or change.");
  }
  const part = verb.part;
  if (verb.sep) {
    const { prefix } = splitSeparable(verb);
    notes.push(`Separable, so ge- goes between ${prefix} and the rest: ${part}.`);
  } else if (/ieren$/.test(verb.inf)) {
    notes.push(`Verbs in -ieren take no ge-: ${part}.`);
  } else if (!part.startsWith("ge")) {
    notes.push(`The prefix ${verb.inf.match(/^(be|ver|er|ent|emp|ge|zer|miss)/)?.[1] ?? ""}- can't split off, so there's no ge-: ${part}.`);
  } else if (/t$/.test(part) && !verb.prat) {
    notes.push(`Regular: ge- + stem + -t: ${part}.`);
  } else if (/t$/.test(part)) {
    notes.push(`Mixed: a changed stem with a regular -t: ${part}.`);
  } else {
    notes.push(`Irregular: ge- + (changed) stem + -en: ${part}. This one has to be learned.`);
  }
  if (verb.modal) notes.push(`With another verb the perfect uses the infinitive instead of ${part}: Ich habe arbeiten ${verb.inf}. In speech the simple past is more common: ich ${prateritum(verb)[0]}.`);
  if (["sein", "haben"].includes(verb.inf)) notes.push(`In speech people mostly use the simple past for this verb: ich ${prateritum(verb)[0]}.`);
  return notes;
}

/** How the verb is used in a sentence. */
export function usageNotes(verb) {
  const notes = [];
  const t = verbTables(verb);
  if (verb.modal) notes.push(`A modal: it's conjugated in second place and the other verb waits at the end as an infinitive. Ich ${t.pres[0]} heute arbeiten.`);
  if (verb.sep) {
    const { prefix } = splitSeparable(verb);
    notes.push(`In a main clause the prefix ${prefix} goes to the very end: ich ${t.pres[0].split(" ")[0]} … ${prefix}. In a subordinate clause it stays joined: …, weil ich ${verb.inf.replace(/n$/, "")}.`);
  }
  if (stemChanges(verb)) notes.push(`The vowel changes in du and er/sie/es only: du ${t.pres[1]}, er ${t.pres[2]}. ich, wir, ihr and sie keep it: ich ${t.pres[0]}.`);
  return notes;
}

export const examplesFor = verb => VERB_EXAMPLES[verb.inf] ?? [];

/** Every verb with its type, ready for the list. */
export const VERB_LIST = verbs.map(v => ({ verb: v, type: verbType(v), stem: stemChanges(v), parts: principalParts(v) })).sort((a, b) => a.verb.inf.localeCompare(b.verb.inf, "de"));

/** The list filtered: { level, type, aux, stem, q }. */
export function filterVerbs({ level = "all", type = "all", aux = "all", stem = false, q = "" } = {}) {
  const query = q.trim().toLowerCase();
  return VERB_LIST.filter(
    e =>
      (level === "all" || e.verb.level === level) &&
      (type === "all" || e.type === type) &&
      (aux === "all" || e.verb.aux === aux) &&
      (!stem || e.stem) &&
      (!query || e.verb.inf.includes(query) || e.verb.en.toLowerCase().includes(query) || Object.values(e.parts).some(f => f.includes(query))),
  );
}
