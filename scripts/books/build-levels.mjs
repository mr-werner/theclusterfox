// Builds BookFox's German reading levels: the most-read German books on
// Project Gutenberg, plus the old school readers written for beginners,
// each with an estimated CEFR level (A1 to C2).
//
//   node scripts/books/build-levels.mjs [pages=25] [cacheDir]
//
// For each book it reads three slices from the middle of the plain text
// (about 90 KB in all, never the whole book), so the run is gentle on
// Gutenberg. Pass a cacheDir to keep the slices between runs while tuning.
//
// Writes public/books/levels-de.json: { built, books: [...] } where each book
// is a catalog entry plus lvl ("B1"), score, and learner: true for readers
// made for students. Also writes public/books/de-common.json, the most
// common words across those books, so the browser can estimate the level
// of any other German book you open.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { compactBook, genresOf } from "../../src/services/books/catalog.js";
import { estimateLevel, readingStats, stripGutenberg } from "../../src/services/books/levels.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = join(ROOT, "public/books");
const PAGES = Number(process.argv[2] ?? 25);
const CACHE = process.argv[3] ?? null;
const UA = { "user-agent": "TheClusterFox-BookFox/1.0 (reading levels)" };
const COMMON = 3000;

// Readers for English-speaking students of German, found by title in the
// catalog file. Their
// German is graded; the notes and word lists are in English.
const LEARNER_TITLE = /anfänger|reader|easy german|lesebuch|for beginners|notes and vocabulary/i;
const LEARNER_SUBJECT = /German language -- (Readers|Composition and exercises|Conversation and)/i;
const isLearner = b =>
  b.languages.includes("de") && b.languages.every(l => l === "de" || l === "en") && (LEARNER_TITLE.test(b.title) || b.subjects.some(x => LEARNER_SUBJECT.test(x)));

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function page(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) });
      if (res.ok) return await res.text();
      console.warn(`${url}: ${res.status}`);
    } catch (e) {
      console.warn(`${url}: ${e.message}`);
    }
    await sleep(3000 * (i + 1));
  }
  return null;
}

/** One line of a CSV file, quotes and all. */
function csvRow(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

/** "Kafka, Franz, 1883-1924; Muir, Willa [Translator]" -> Gutendex-style people. */
function people(field) {
  const authors = [];
  const translators = [];
  for (const part of String(field ?? "").split(/;\s*/).filter(Boolean)) {
    const role = /\[([^\]]+)\]\s*$/.exec(part)?.[1] ?? "";
    const plain = part.replace(/\s*\[[^\]]+\]\s*$/, "");
    const years = /,\s*(\d{3,4})?\??\s*(?:BCE)?-(\d{3,4})?\??\s*(?:BCE)?$/.exec(plain);
    const name = years ? plain.slice(0, years.index) : plain;
    const person = { name, birth_year: years?.[1] ? Number(years[1]) : null, death_year: years?.[2] ? Number(years[2]) : null };
    if (/translator/i.test(role)) translators.push(person);
    else if (!role || /author|editor/i.test(role)) authors.push(person);
  }
  return { authors, translators };
}

/** Every text in Project Gutenberg's catalog file, shaped like Gutendex's books. */
async function csvBooks() {
  const res = await fetch("https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz", { headers: UA, signal: AbortSignal.timeout(300000) });
  if (!res.ok) throw new Error(`catalog file: ${res.status}`);
  const text = new TextDecoder().decode(gunzipSync(Buffer.from(await res.arrayBuffer())));
  // Fields can hold line breaks inside quotes; join lines until the quotes balance.
  const lines = text.split("\n");
  const out = new Map();
  let buf = "";
  for (const line of lines.slice(1)) {
    buf = buf ? `${buf}\n${line}` : line;
    if ((buf.match(/"/g) ?? []).length % 2) continue;
    const [id, type, , title, language, authors, subjects, , shelves] = csvRow(buf);
    buf = "";
    if (type !== "Text" || !/^\d+$/.test(id)) continue;
    out.set(Number(id), {
      id: Number(id),
      title,
      ...people(authors),
      languages: language.split(/;\s*/).filter(Boolean),
      subjects: subjects.split(/;\s*/).filter(Boolean),
      bookshelves: shelves.split(/;\s*/).filter(Boolean),
      media_type: "Text",
      copyright: false,
      formats: { "text/html": "" },
      download_count: 0,
    });
  }
  return out;
}

/** Three ~30 KB slices of a book's plain text, from 15%, 35% and 55% of the way in. */
async function sample(id) {
  const file = CACHE && join(CACHE, `${id}.txt`);
  if (file && existsSync(file)) return readFileSync(file, "utf8");
  const url = `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;
  try {
    const head = await fetch(url, { method: "HEAD", headers: UA, signal: AbortSignal.timeout(30000) });
    if (!head.ok) return null;
    const size = Number(head.headers.get("content-length")) || 0;
    const slices = [];
    const at = size > 120000 ? [0.15, 0.35, 0.55] : [0];
    for (const f of at) {
      const from = Math.floor(size * f);
      const to = size > 120000 ? from + 30000 : size;
      const res = await fetch(url, { headers: { ...UA, range: `bytes=${from}-${to}` }, signal: AbortSignal.timeout(30000) });
      if (!res.ok) return null;
      // Drop the partial lines at either end of a slice.
      const text = new TextDecoder("utf-8").decode(await res.arrayBuffer());
      slices.push(size > 120000 ? text.slice(text.indexOf("\n") + 1, text.lastIndexOf("\n")) : stripGutenberg(text));
      await sleep(400);
    }
    const out = slices.join("\n\n");
    if (file) writeFileSync(file, out);
    return out;
  } catch (e) {
    console.warn(`book ${id}: ${e.message}`);
    return null;
  }
}

if (CACHE) mkdirSync(CACHE, { recursive: true });

// 1. Which books: the most-read German books (from Gutenberg's own search,
//    sorted by downloads) and the learner readers, with their details from
//    Gutenberg's catalog file.
const catalog = await csvBooks();
const raw = new Map();
const learnerIds = new Set();
for (let n = 0; n < PAGES; n++) {
  const html = await page(`https://www.gutenberg.org/ebooks/search/?query=l.de&sort_order=downloads&start_index=${n * 25 + 1}`);
  const hits = [...(html ?? "").matchAll(/href="\/ebooks\/(\d+)"[\s\S]*?<span class="extra">([\d,]+) downloads/g)];
  for (const [, id, downloads] of hits) {
    const b = catalog.get(Number(id));
    if (b) raw.set(b.id, { ...b, download_count: Number(downloads.replace(/,/g, "")) });
  }
  process.stdout.write(`\r${raw.size} German books listed`);
  if (!hits.length) break;
  await sleep(1000);
}
console.log();
for (const b of catalog.values()) {
  if (!isLearner(b)) continue;
  learnerIds.add(b.id);
  if (!raw.has(b.id)) raw.set(b.id, b);
}
console.log(`${learnerIds.size} learner readers`);

const list = [...raw.values()].filter(b => b.media_type === "Text" && !b.copyright);

// 2. Read a sample of each.
// Three books at a time: quick enough, and still gentle on Gutenberg.
const texts = new Map();
let done = 0;
const queue = [...list];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let b = queue.shift(); b; b = queue.shift()) {
      const t = await sample(b.id);
      if (t) texts.set(b.id, t);
      done += 1;
      process.stdout.write(`\r${done}/${list.length} sampled`);
    }
  })
);
console.log();

// 3. The most common words across all the samples (each book counts at most
//    a share of every word, so one long book can't skew the list).
const counts = new Map();
for (const t of texts.values()) {
  const seen = new Map();
  for (const w of t.toLowerCase().match(/[a-zäöüß]+/g) ?? []) seen.set(w, (seen.get(w) ?? 0) + 1);
  const total = [...seen.values()].reduce((a, b) => a + b, 0) || 1;
  for (const [w, n] of seen) counts.set(w, (counts.get(w) ?? 0) + Math.min(n / total, 0.02));
}
const common = [...counts].sort((a, b) => b[1] - a[1]).slice(0, COMMON).map(([w]) => w);
const commonSet = new Set(common);

// 4. Each book's level.
const books = [];
for (const b of list) {
  const t = texts.get(b.id);
  if (!t) continue;
  const est = estimateLevel(t, commonSet);
  if (!est) continue;
  const c = compactBook(b);
  books.push({ ...c, g: genresOf(b), lvl: est.level, score: est.score, ...(learnerIds.has(b.id) ? { learner: true } : {}) });
}
books.sort((a, b) => b.downloads - a.downloads);

if (process.env.DEBUG_LEVELS) {
  for (const b of [...books].sort((a, z) => a.score - z.score)) {
    const s = readingStats(texts.get(b.id), commonSet);
    console.log(b.lvl, String(b.score).padStart(5), `asl ${s.asl.toFixed(1)} long ${(s.long * 100).toFixed(0)}% rare ${(s.rare * 100).toFixed(0)}%`, b.id, b.title.slice(0, 70), b.learner ? "[learner]" : "");
  }
}

writeFileSync(join(OUT, "levels-de.json"), JSON.stringify({ built: new Date().toISOString().slice(0, 10), books }));
writeFileSync(join(OUT, "de-common.json"), JSON.stringify(common));
const per = {};
for (const b of books) per[b.lvl] = (per[b.lvl] ?? 0) + 1;
console.log(`${books.length} books with levels`, per);
