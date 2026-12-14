// The full list behind every practice. Generated questions are built from
// items: sentence frames, nouns, verbs, prepositions, phrases, unit
// questions, sentences. Listing the items lets the learner see everything a
// practice can ask and switch off what they already know.
//
// Item ids (shared across the app, so "I know this" holds everywhere):
//   t:<case frame>  r:<relative frame>  pn:<pronoun frame>  p:<preposition>
//   v:<verb>  s:<shift>:<english>  w:<noun or topic word>
//   q:<unit>:<i>  ph:<unit>:<i>  x:<sentence>  l:<unit>:<i> (Satzleiter)

import { unitsById } from "../data/path.js";
import { nounsById, LEVELS as NOUN_LEVELS } from "../data/nouns.js";
import { verbs, verbsByInf } from "../data/verbs.js";
import { SHIFTS } from "../data/sounds.js";
import { ROOTS, verbForms, nounForms } from "../data/prefixes.js";
import { caseById, PREPOSITIONS } from "./grammar.js";
import { REL_TEMPLATES, PRON_TEMPLATES, caseTemplates, genderPool, endingPool } from "./drills.js";
import { orderPool, textPool } from "./tools.js";
import { ladderItems } from "./ladder.js";
import { ARTICLE, sayWord } from "./themes.js";

export { isOn } from "./drills.js";

const frame = text => text.replace(/\{([^|}]+)\|[^}]+\}/g, "$1").replace("{N}", "…");
const caseName = id => caseById[id]?.name ?? id;
const levelIndex = l => NOUN_LEVELS.indexOf(l);
const PREP_GROUP = { akk: "Accusative", dat: "Dative", two: "Two-way", gen: "Genitive" };

const ART = { m: "der", f: "die", n: "das" };
const nounItem = n => ({ id: `w:${n.id}`, label: `${ARTICLE[n.gender] ?? ""} ${n.de}`.trim(), sub: n.en, level: n.level, group: "Words" });

/** Items behind one drill config ({ kind, …options }). */
export function drillItems(drill) {
  const cfg = { ...drill, off: null };
  switch (drill.kind) {
    case "case":
    case "adj":
      return caseTemplates(cfg, { all: true }).map(t => ({
        id: `t:${t.id}`,
        label: frame(t.text),
        sub: `${caseName(t.case)}${t.prep ? ` · after ${t.prep}` : ""}`,
        group: "Sentence frames",
      }));
    case "rel":
      return REL_TEMPLATES.map(t => ({ id: `r:${t.id}`, label: `Das ist der …, ${frame(t.text).split(", ")[1] ?? ""}`, sub: `${caseName(t.case)}: ${t.why}`, group: "Sentence frames" }));
    case "pron": {
      const cases = drill.cases ?? ["akk", "dat"];
      return PRON_TEMPLATES.map((t, i) => ({ t, i }))
        .filter(({ t }) => cases.includes(t.case))
        .map(({ t, i }) => ({ id: `pn:${i}`, label: t.text, sub: caseName(t.case), group: "Sentence frames" }));
    }
    case "prep": {
      const groups = drill.groups ?? ["akk", "dat", "two", "gen"];
      return groups.flatMap(g => PREPOSITIONS[g].map(([p, en]) => ({ id: `p:${p}`, label: p, sub: en, group: PREP_GROUP[g] })));
    }
    case "verb": {
      let pool = drill.verbs ? drill.verbs.map(v => verbsByInf.get(v)).filter(Boolean) : verbs;
      if (drill.maxLevel) pool = pool.filter(v => levelIndex(v.level) <= levelIndex(drill.maxLevel));
      return pool.map(v => ({ id: `v:${v.inf}`, label: v.inf, sub: v.en, level: v.level, group: "Verbs" }));
    }
    case "sound": {
      const shifts = drill.shifts ? SHIFTS.filter(s => drill.shifts.includes(s.id)) : SHIFTS;
      return shifts.flatMap(s => s.pairs.map(([en, de]) => ({ id: `s:${s.id}:${en}`, label: `${en} → ${de}`, sub: s.title, group: `${s.from} → ${s.to}` })));
    }
    case "prefix": {
      const roots = drill.roots ? ROOTS.filter(r => drill.roots.includes(r.inf)) : ROOTS;
      return roots.flatMap(r => [
        ...r.verbs.map(v => ({ id: verbForms(r, v).id, label: verbForms(r, v).say, sub: v.en, level: r.level, group: r.inf })),
        ...r.nouns.map(n => ({ id: nounForms(r, n).id, label: nounForms(r, n).label, sub: n.en, level: r.level, group: r.inf })),
      ]);
    }
    case "gender":
      return genderPool(cfg, { all: true }).map(nounItem);
    case "ending":
      return endingPool(cfg, { all: true }).map(x =>
        x.type === "rule"
          ? { id: x.id, label: `${x.rule.end} → ${ART[x.rule.gender]}`, sub: "the rule itself", level: x.rule.level, group: "Endings" }
          : x.type === "head"
            ? { id: x.id, label: `${ART[x.w.gender]} ${x.w.de}`, sub: `${x.w.en}${x.exception ? " · exception" : ""}`, group: `Long words: …${x.head.head.toLowerCase()}` }
            : { id: x.id, label: `${ART[x.w.gender]} ${x.w.de}`, sub: `${x.w.en}${x.exception ? " · exception" : ""}`, level: x.rule.level, group: `Endings: ${x.rule.end}` });
    default:
      return [];
  }
}

/** Everything a path unit's practice can ask. */
export function unitItems(unitOrId) {
  const unit = typeof unitOrId === "string" ? unitsById.get(unitOrId) : unitOrId;
  if (!unit) return [];
  const out = [
    ...unit.quiz.map(([prompt, choices, a], i) => ({ id: `q:${unit.id}:${i}`, label: prompt, sub: choices[a], group: "Questions" })),
    ...unit.phrases.map(([de, en], i) => ({ id: `ph:${unit.id}:${i}`, label: de, sub: en, group: "Phrases" })),
    ...unit.drills.flatMap(d => drillItems({ maxLevel: unit.level, ...d })),
  ];
  return dedupe(out);
}

/** Everything an Üben tool can ask (empty when it has no list, e.g. numbers). */
export function toolItems(tool, level = null) {
  if (!tool) return [];
  if (tool.type === "unit") return unitItems(tool.unitId);
  if (tool.type === "quiz") return drillItems(level ? { ...tool.drill, maxLevel: level } : tool.drill);
  if (tool.type === "order") return orderPool(level).map(s => ({ id: `x:${s.id}`, label: s.de + s.end, sub: s.en, level: s.level, group: "Sentences" }));
  if (tool.type === "write" || tool.type === "listen" || tool.type === "speak") {
    return dedupe(textPool(level).map(i => ({ id: i.item, label: i.de, sub: i.en, level: i.level, group: i.item.startsWith("ph:") ? "Phrases" : "Sentences" })));
  }
  if (tool.type === "conj") return drillItems({ kind: "verb", maxLevel: level });
  if (tool.type === "ladder") return ladderItems(tool.unitId);
  return [];
}

/** Topic words (flashcards, word lists): nouns share their ids with the word list. */
export const wordItemId = e => (String(e.id).startsWith("w:") ? e.id : `w:${e.id}`);
export const entryItems = entries =>
  dedupe(entries.map(e => ({ id: wordItemId(e), label: sayWord(e), sub: e.en, level: e.level, group: e.noun ? "Nouns" : "Verbs, adjectives and phrases" })));

export const nounItems = list => list.map(n => nounItem(nounsById.get(n.id) ?? n));

function dedupe(list) {
  const seen = new Set();
  return list.filter(i => i.id && !seen.has(i.id) && seen.add(i.id));
}

/** How often each item was missed, from the missed list. */
export function missesByItem(missed) {
  const out = new Map();
  for (const m of Object.values(missed ?? {})) if (m.item) out.set(m.item, (out.get(m.item) ?? 0) + m.n);
  return out;
}
