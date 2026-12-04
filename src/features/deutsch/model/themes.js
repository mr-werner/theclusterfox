// Themes put together: every word (noun or not) as one entry, which
// groups each word belongs to, and the sentences that use it.

import { nouns, nounsById, GENDER_NAME } from "../data/nouns.js";
import { THEMES, POS } from "../data/themes.js";

const MORE = { id: "mehr", de: "Weitere Wörter", en: "More words" };

/** A word that isn't a noun: "sonnig|adj|sunny|A1" → { id: "w:sonnig", … }. */
export function parseExtra(line) {
  const [de, pos, en, level, id] = line.split("|").map(s => s.trim());
  return { id: `w:${id || de}`, de, pos, en, level, noun: false };
}

const listIds = words => (words ? words.split(/\s+/).filter(Boolean) : []);

/** Themes with each group's entries resolved and "More words" filled in. */
function build() {
  const extras = new Map();
  const themes = THEMES.map(theme => {
    const named = new Set();
    const groups = theme.groups.map(g => {
      const ids = listIds(g.words);
      for (const id of ids) {
        if (!nounsById.has(id)) throw new Error(`themes: ${theme.id}/${g.id} names unknown noun ${id}`);
        named.add(id);
      }
      const extra = (g.extra ?? []).map(parseExtra);
      for (const e of extra) if (!extras.has(e.id)) extras.set(e.id, e);
      return { ...g, themeId: theme.id, nounIds: ids, extraIds: extra.map(e => e.id), say: g.say ?? [] };
    });
    return { ...theme, groups, named };
  });
  // Nouns tagged for a theme but not in any of its groups go to "More words".
  const inSomeGroup = new Set(themes.flatMap(t => [...t.named]));
  for (const theme of themes) {
    const rest = nouns.filter(n => theme.catch.includes(n.topic) && !inSomeGroup.has(n.id)).map(n => n.id);
    if (rest.length) theme.groups.push({ ...MORE, themeId: theme.id, nounIds: rest, extraIds: [], say: [] });
    delete theme.named;
  }
  return { themes, extras };
}

const built = build();
export const themes = built.themes;
export const extrasById = built.extras;
export const themeById = new Map(themes.map(t => [t.id, t]));

/** A word by id: a noun from nouns.js, or a non-noun entry ("w:…"). */
export function entryById(id) {
  const n = nounsById.get(id);
  if (n) return { ...n, noun: true };
  return extrasById.get(id) ?? null;
}

/** All of a group's entries, nouns first. */
export const groupEntries = g => [...g.nounIds, ...g.extraIds].map(entryById).filter(Boolean);

/** Every entry of a theme, once each. */
export function themeEntries(theme) {
  const seen = new Set();
  const out = [];
  for (const g of theme.groups) for (const e of groupEntries(g)) if (!seen.has(e.id)) (seen.add(e.id), out.push(e));
  return out;
}

/** Which themes and groups a word is in: [{ theme, group }]. */
const membership = new Map();
for (const t of themes) for (const g of t.groups) for (const id of [...g.nounIds, ...g.extraIds]) {
  if (!membership.has(id)) membership.set(id, []);
  membership.get(id).push({ theme: t, group: g });
}
export const groupsOf = id => membership.get(id) ?? [];
export const themesOf = id => [...new Map(groupsOf(id).map(m => [m.theme.id, m.theme])).values()];

// ── sentences ───────────────────────────────────────────────────────

const words = s => s.toLowerCase().split(/[^a-zäöüß-]+/i).filter(Boolean);

/** The forms of a word to look for in a sentence. */
function formsOf(e) {
  if (!e.noun) {
    const core = e.de.replace(/[!?.…]/g, "").replace(/^sich /, "").trim().toLowerCase();
    return core.includes(" ") ? [] : [core];
  }
  const f = [e.de, e.plural, e.oblique, e.gen, `${e.de}s`, `${e.de}es`, e.plural && !/[ns]$/.test(e.plural) ? `${e.plural}n` : null];
  return f.filter(Boolean).map(x => x.toLowerCase());
}

/** Sentences from the word's groups (or every theme) that use it. */
export function sentencesFor(e, preferGroup = null) {
  const forms = new Set(formsOf(e));
  if (!forms.size) {
    // A phrase: its own group's sentences that contain it.
    const needle = e.de.replace(/[!?.…]/g, "").trim().toLowerCase();
    return groupsOf(e.id).flatMap(m => m.group.say).filter(([de]) => de.toLowerCase().includes(needle)).slice(0, 3);
  }
  const pools = preferGroup ? [preferGroup, ...groupsOf(e.id).map(m => m.group)] : groupsOf(e.id).map(m => m.group);
  const all = [...new Set([...pools, ...themes.flatMap(t => t.groups)])];
  const out = [];
  for (const g of all) for (const s of g.say) {
    if (out.length >= 3) return out;
    if (!out.includes(s) && words(s[0]).some(w => forms.has(w) || [...forms].some(f => f.length > 4 && w.endsWith(f) && w.length - f.length <= 12 && w !== f && /^[a-zäöüß]+$/.test(w)))) out.push(s);
  }
  return out;
}

export const ARTICLE = { m: "der", f: "die", n: "das", pl: "die" };

/** "der Tisch", "die Eltern", "sonnig". */
export const sayWord = e => (e.noun ? `${ARTICLE[e.gender]} ${e.de}` : e.de);

/** "masculine · plural: die Tische", or "adjective". */
export function wordFacts(entry) {
  if (!entry.noun) return POS[entry.pos] ?? entry.pos;
  const parts = [GENDER_NAME[entry.gender]];
  if (entry.gender !== "pl") parts.push(entry.plural ? `plural: die ${entry.plural}` : "no plural");
  if (entry.weak) parts.push("weak noun");
  return parts.join(" · ");
}
