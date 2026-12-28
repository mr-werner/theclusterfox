// Reading levels for BookFox: an estimate of how hard a book's German is,
// on the CEFR scale learners know (A1 to C2). Plain functions, no React, so
// the build script (scripts/books/build-levels.mjs) and the browser share
// them.
//
// The estimate reads a sample of the book and weighs three things:
//   - how long the sentences are (words per sentence),
//   - how many long words there are (more than six letters, as in LIX),
//   - how many words fall outside the most common German words.
// Plays and verse read harder than their short lines suggest, so a text that
// is mostly verse or speeches scores higher. It is a guide, not a grade:
// old spelling and dialect can still fool it.

export const LEVELS = [
  { id: "A1", name: "Beginner", blurb: "Very short, simple sentences and everyday words." },
  { id: "A2", name: "Elementary", blurb: "Short sentences about familiar things." },
  { id: "B1", name: "Intermediate", blurb: "Clear stories you can follow with a dictionary nearby." },
  { id: "B2", name: "Upper intermediate", blurb: "Real novels and stories with longer sentences." },
  { id: "C1", name: "Advanced", blurb: "Rich literary German, long sentences, wide vocabulary." },
  { id: "C2", name: "Mastery", blurb: "Dense classics, philosophy and old-fashioned language." },
];
export const LEVEL_IDS = LEVELS.map(l => l.id);
export const levelById = new Map(LEVELS.map(l => [l.id, l]));
export const isLevel = v => LEVEL_IDS.includes(v);

/** The languages BookFox estimates levels for. */
export const LEVEL_LANGS = ["de"];

// Score cut-offs between levels: below 30 is A1, 30 up to 38 is A2, and so on.
// Tuned so well-known books land where German teachers usually put them:
// Grimm's fairy tales B1, Kafka's Verwandlung B2, Kant C2.
export const CUTS = [30, 38, 46, 54, 62];

const WORD = /[A-Za-zÄÖÜäöüßẞ]+/g;

/** The book's own text, without Project Gutenberg's header and licence. */
export function stripGutenberg(text) {
  let t = String(text ?? "");
  const start = /\*{3}\s*START OF (THE|THIS) PROJECT GUTENBERG[^\n]*\n/i.exec(t);
  if (start) t = t.slice(start.index + start[0].length);
  const end = /\*{3}\s*END OF (THE|THIS) PROJECT GUTENBERG/i.exec(t);
  if (end) t = t.slice(0, end.index);
  return t;
}

/** Paragraphs of running prose: headings, page furniture and short lines dropped. */
export function prose(text) {
  return String(text ?? "")
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map(p => p.replace(/\s*\n\s*/g, " ").replace(/_/g, "").replace(/\[[^\]]*\]/g, " ").trim())
    .filter(p => {
      const words = p.match(WORD) ?? [];
      if (words.length < 6) return false;
      // Mostly capitals (a heading) or mostly numbers (a table) is not prose.
      const caps = (p.match(/[A-ZÄÖÜ]/g) ?? []).length / Math.max(1, (p.match(/[A-Za-zÄÖÜäöüß]/g) ?? []).length);
      return caps < 0.4 && /[.!?]/.test(p);
    });
}

/**
 * Counts for a stretch of text. common is a Set of lower-case words (the
 * most frequent German words); without it, rare is left at null.
 */
export function readingStats(text, common = null) {
  const paras = prose(text);
  let words = 0;
  let sentences = 0;
  let long = 0;
  let rare = 0;
  for (const p of paras) {
    // A sentence ends at . ! ? (and the quote marks that follow them).
    const parts = p.split(/(?<=[.!?…])["'»«“”‘’)]*\s+(?=["'»«“”‘’(]*[A-ZÄÖÜ0-9-])/);
    for (const s of parts) {
      const w = s.match(WORD) ?? [];
      if (!w.length) continue;
      // Count an over-long "sentence" (a list, a poem without stops) as several.
      sentences += Math.max(1, Math.ceil(w.length / 60));
      words += w.length;
      for (const x of w) {
        if (x.length > 6) long += 1;
        if (common && !common.has(x.toLowerCase())) rare += 1;
      }
    }
  }
  return {
    words,
    sentences,
    asl: sentences ? words / sentences : 0,
    long: words ? long / words : 0,
    rare: common && words ? rare / words : null,
    ...form(text),
  };
}

// A speaker's name opening a speech: "FAUST.", "Mephistopheles:", "ODOARDO (zu Claudia)."
const SPEAKER = /^\s*(?:[A-ZÄÖÜ]{2,}(?:[ -][A-ZÄÖÜ]{2,})*|[A-ZÄÖÜ][a-zäöüß]+(?: [A-ZÄÖÜ][a-zäöüß]+)?)\s*(?:\([^)]{0,60}\))?\s*[.:](?:\s|$)/;

/**
 * How much of a text is verse (short lines inside a paragraph) and how much
 * is speeches in a play, each 0..1.
 */
export function form(text) {
  const paras = String(text ?? "")
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean);
  let inner = 0;
  let short = 0;
  let speeches = 0;
  for (const p of paras) {
    const lines = p.split("\n");
    for (const l of lines.slice(0, -1)) {
      inner += 1;
      if (l.trim().length < 50) short += 1;
    }
    const name = lines.length === 1 && /^[A-ZÄÖÜ][^.!?,;]{0,40}$/.test(p) && p.split(/\s+/).length <= 4; // "Erster Soldat"
    if (name || (SPEAKER.test(p) && !/^\s*(Ja|Nein|Ach|Oh|O|Ei|Na|Nun|So|Hm|Gut|Still|Halt|Herr|Frau)[.:]/.test(p))) speeches += 1;
  }
  return { verse: inner >= 20 ? short / inner : 0, speeches: paras.length ? speeches / paras.length : 0 };
}

/** One number for how hard the text reads: higher is harder. */
export function levelScore(stats) {
  if (!stats?.words) return null;
  let score = stats.asl + 100 * stats.long; // LIX
  if (stats.rare !== null && stats.rare !== undefined) score += 60 * (stats.rare - 0.1);
  const clamp = v => Math.min(1, Math.max(0, v));
  const play = Math.max(clamp(((stats.verse ?? 0) - 0.3) / 0.3), clamp(((stats.speeches ?? 0) - 0.1) / 0.2));
  return score + 15 * play;
}

/** "A1".."C2" for a score. */
export function levelOfScore(score) {
  if (!Number.isFinite(score)) return null;
  const i = CUTS.findIndex(c => score < c);
  return LEVEL_IDS[i === -1 ? LEVEL_IDS.length - 1 : i];
}

/** The estimate for a text: { level, score, words } or null when there's too little prose. */
export function estimateLevel(text, common = null) {
  const stats = readingStats(text, common);
  if (stats.words < 300) return null;
  const score = Math.round(levelScore(stats) * 10) / 10;
  return { level: levelOfScore(score), score, words: stats.words };
}

/** Easiest first. */
export const levelRank = id => (isLevel(id) ? LEVEL_IDS.indexOf(id) : LEVEL_IDS.length);

/**
 * Prose from a book's reading blocks for estimating its level: three
 * stretches from 15%, 35% and 55% of the way through, like the build
 * script's samples. Verse is left out.
 */
export function blocksSample(blocks, { start = 0, end = blocks?.length ?? 0, words = 4000 } = {}) {
  const paras = (blocks ?? []).slice(start, end).filter(b => b.t === "p" && typeof b.x === "string");
  if (!paras.length) return "";
  const out = [];
  for (const f of [0.15, 0.35, 0.55]) {
    let n = 0;
    for (let i = Math.floor(paras.length * f); i < paras.length && n < words; i++) {
      out.push(paras[i].x);
      n += paras[i].x.split(/\s+/).length;
    }
  }
  return out.join("\n\n");
}
