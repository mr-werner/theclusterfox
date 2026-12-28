// Reading levels in the browser: the levels file built by
// scripts/books/build-levels.mjs, and estimates made on this device for
// German books that aren't in it (from the text you've downloaded).
import { useEffect, useState } from "react";

import { blocksSample, estimateLevel, isLevel, LEVEL_LANGS } from "../../../services/books/levels.js";
import { loadText } from "./library";

const files = new Map();

/** { built, books, byId } for a language, or null when it has no levels. */
export function loadLevels(lang) {
  if (!LEVEL_LANGS.includes(lang)) return Promise.resolve(null);
  if (!files.has(lang)) {
    files.set(
      lang,
      fetch(`/books/levels-${lang}.json`)
        .then(r => {
          if (!r.ok) throw new Error(`levels ${r.status}`);
          return r.json();
        })
        .then(f => ({ ...f, byId: new Map(f.books.map(b => [b.id, b])) }))
        .catch(error => {
          files.delete(lang);
          throw error;
        })
    );
  }
  return files.get(lang);
}

export function useLevels(lang) {
  const [state, setState] = useState({ lang: null, levels: null, error: null });
  useEffect(() => {
    let live = true;
    loadLevels(lang).then(
      levels => live && setState({ lang, levels, error: null }),
      error => live && setState({ lang, levels: null, error })
    );
    return () => {
      live = false;
    };
  }, [lang]);
  return state.lang === lang ? state : { lang, levels: null, error: null };
}

let commonPromise = null;
function loadCommon() {
  commonPromise ??= fetch("/books/de-common.json")
    .then(r => (r.ok ? r.json() : []))
    .then(list => new Set(list))
    .catch(() => {
      commonPromise = null;
      return null;
    });
  return commonPromise;
}

// Estimates made on this device: { key: { lvl, score } }.
const LOCAL_KEY = "bookfox-levels-v1";

function readLocal() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(LOCAL_KEY) ?? "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

/** The level this device worked out for a book, if any. */
export function localLevel(key) {
  const hit = readLocal()[String(key)];
  return hit && isLevel(hit.lvl) ? hit : null;
}

/**
 * Work out a German book's level from its text (downloading it if it isn't
 * on this device yet, which also keeps it for reading). Returns { lvl, score }
 * or null when the book has too little prose to judge.
 */
export async function estimateBookLevel(key) {
  const [record, common] = await Promise.all([loadText(String(key)), loadCommon()]);
  const est = estimateLevel(blocksSample(record.blocks, { start: record.start, end: record.end }), common);
  if (!est) return null;
  const hit = { lvl: est.level, score: est.score };
  try {
    const all = readLocal();
    all[String(key)] = hit;
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(all));
  } catch {
    // Storage full or blocked: the estimate still shows this visit.
  }
  return hit;
}
