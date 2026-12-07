// Look a word up in Wiktionary (en.wiktionary.org), which defines words of
// every language in English and answers browsers directly. The book's own
// language comes first, so a word in a German book gets its German meaning.

const API = "https://en.wiktionary.org/api/rest_v1/page/definition/";

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };

/** Wiktionary's definition HTML as plain text. */
export function plainText(html) {
  return String(html ?? "")
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x?[0-9a-f]+|[a-z]+|#39);/gi, (m, e) => {
      if (ENTITIES[e.toLowerCase()]) return ENTITIES[e.toLowerCase()];
      if (e[0] === "#") {
        const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : m;
      }
      return m;
    })
    .replace(/\s+/g, " ")
    .trim();
}

/** "Simple past of walk" → "walk": the word a form points back to. */
export function formOf(html) {
  const h = String(html ?? "");
  const marked = /form-of-definition-link[\s\S]*?<a [^>]*title="([^"#]+)"/.exec(h);
  if (marked) return marked[1];
  const m = /\b(?:plural|past|participle|comparative|superlative|spelling|form)\b[^<]{0,60}\bof\s*(?:<[^a][^>]*>\s*)*<a [^>]*title="([^"#:]+)"/i.exec(h);
  return m ? m[1] : null;
}

const clip = (t, max = 240) => (t.length > max ? `${t.slice(0, max - 1).replace(/[\s,;:]+\S*$/, "")}…` : t);

/** The meanings worth showing: the book's language first, then English. */
export function pickEntries(json, lang = "en", { parts = 3, defs = 3 } = {}) {
  if (!json || typeof json !== "object") return [];
  const order = [...new Set([lang, "en", ...Object.keys(json)])].filter(k => Array.isArray(json[k]));
  for (const code of order) {
    const entries = json[code]
      .map(e => ({
        pos: e.partOfSpeech ?? "",
        language: e.language ?? "",
        defs: (e.definitions ?? []).map(d => ({ text: plainText(d.definition), base: formOf(d.definition) })).filter(d => d.text.length > 1),
      }))
      .filter(e => e.defs.length);
    // Codes and symbols ("Translingual") only when there's nothing else.
    const plain = entries.filter(e => e.language !== "Translingual");
    const shown = (plain.length ? plain : entries)
      .slice(0, parts)
      .map(e => ({ ...e, defs: e.defs.slice(0, defs).map(d => ({ ...d, text: clip(d.text) })) }));
    if (shown.length) return shown.map(e => ({ ...e, code }));
  }
  return [];
}

const cache = new Map();

async function fetchWord(word) {
  const res = await fetch(API + encodeURIComponent(word.replace(/ /g, "_")), { headers: { accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`The dictionary answered ${res.status}`);
  return res.json();
}

/**
 * { word, entries, base?, baseEntries? } for a word, or entries: [] when
 * Wiktionary doesn't have it. Inflected forms (walked, Häuser) also bring
 * the meaning of the word they come from.
 */
export function define(raw, lang = "en") {
  const word = String(raw ?? "").trim().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
  const key = `${lang}:${word}`;
  if (cache.has(key)) return cache.get(key);
  const job = (async () => {
    let entries = [];
    let found = word;
    for (const w of [...new Set([word, word.toLowerCase(), word[0] ? word[0].toUpperCase() + word.slice(1).toLowerCase() : word])]) {
      if (!w) continue;
      entries = pickEntries(await fetchWord(w), lang);
      if (entries.length) {
        found = w;
        break;
      }
    }
    const out = { word: found, entries };
    const first = entries[0];
    if (first && first.defs.every(d => d.base) && first.defs[0].base !== found) {
      const base = first.defs[0].base;
      out.base = base;
      out.baseEntries = pickEntries(await fetchWord(base).catch(() => null), first.code).slice(0, 2);
    }
    return out;
  })();
  cache.set(key, job);
  job.catch(() => cache.delete(key));
  return job;
}

/** The word's full Wiktionary page, at the language's section when known. */
export const wiktionaryUrl = (word, language) => `https://en.wiktionary.org/wiki/${encodeURIComponent(word.replace(/ /g, "_"))}${language ? `#${encodeURIComponent(language.replace(/ /g, "_"))}` : ""}`;
