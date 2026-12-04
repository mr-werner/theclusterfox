// Checking typed and spoken German: forgiving about punctuation, capitals
// and ae/oe/ue/ss spellings, strict about the words themselves.

const UMLAUT_SPELLINGS = [[/ae/g, "ä"], [/oe/g, "ö"], [/ue/g, "ü"]];

/** Lower case, no punctuation, ss for ß, single spaces. */
export function normalize(s) {
  return String(s ?? "")
    .replace(/\s*\(.*?\)/g, "")
    .toLowerCase()
    .replace(/[„“”"'’‚‘«»]/g, "")
    .replace(/[.,!?;:…–—-]/g, " ")
    .replace(/ß/g, "ss")
    .replace(/\s+/g, " ")
    .trim();
}

/** Same as normalize, and treats ae/oe/ue typed for ä/ö/ü as the same. */
export function loose(s) {
  let out = normalize(s);
  for (const [re, ch] of UMLAUT_SPELLINGS) out = out.replace(re, ch);
  return out;
}

export function distance(a, b) {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = up;
    }
  }
  return prev[b.length];
}

/** Which words of target the answer got, in order (longest common subsequence). */
export function wordMatch(answer, target) {
  const a = loose(answer).split(" ").filter(Boolean);
  const t = target.split(/\s+/).filter(Boolean);
  const tl = t.map(w => loose(w));
  const dp = Array.from({ length: a.length + 1 }, () => new Array(tl.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = tl.length - 1; j >= 0; j--) dp[i][j] = a[i] === tl[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const hit = new Array(t.length).fill(false);
  for (let i = 0, j = 0; i < a.length && j < tl.length; ) {
    if (a[i] === tl[j]) {
      hit[j] = true;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  // Words that are only punctuation (a lone dash) count as hit.
  return t.map((w, i) => ({ w, ok: hit[i] || !loose(w) }));
}

/**
 * Grades an answer against the target and any other accepted answers.
 * Returns { grade: "right" | "close" | "wrong", target, note }.
 */
export function grade(answer, target, alts = []) {
  const options = [target, ...alts];
  const mine = loose(answer);
  if (!mine) return { grade: "wrong", target, note: "" };
  for (const o of options) {
    if (loose(o) === mine) {
      const note = capitalNote(answer, o);
      return { grade: "right", target: o, note };
    }
  }
  let best = { d: Infinity, o: target };
  for (const o of options) {
    const d = distance(mine, loose(o));
    if (d < best.d) best = { d, o };
  }
  const len = loose(best.o).length;
  if (best.d <= Math.max(1, Math.floor(len / 14))) return { grade: "close", target: best.o, note: "Almost: check the spelling." };
  return { grade: "wrong", target: best.o, note: "" };
}

/** Points out nouns typed in lower case. */
function capitalNote(answer, target) {
  const typed = new Set(String(answer).split(/[\s.,!?]+/));
  const missed = target
    .split(/[\s.,!?]+/)
    .slice(1)
    .filter(w => /^[A-ZÄÖÜ][a-zäöüß]/.test(w) && w !== "Sie" && !typed.has(w) && typed.has(w.toLowerCase()));
  return missed.length ? `Right! Nouns take a capital: ${[...new Set(missed)].join(", ")}.` : "";
}

// ── numbers ──────────────────────────────────────────────────────────

const ONES = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"];
const TENS = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"];

function under100(n) {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${o === 1 ? "ein" : ONES[o]}und${TENS[t]}` : TENS[t];
}

function under1000(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const head = h ? `${h === 1 ? "ein" : ONES[h]}hundert` : "";
  return head + (r ? under100(r) : "");
}

/** German number words for 0 to 999 999, e.g. 1984 → neunzehnhundertvierundachtzig is a year; this gives eintausendneunhundertvierundachtzig. */
export function numberWords(n) {
  if (n === 0) return "null";
  const th = Math.floor(n / 1000);
  const r = n % 1000;
  const head = th ? `${th === 1 ? "ein" : under1000(th)}tausend` : "";
  return head + (r ? under1000(r) : "");
}

/** How a year is said: 1984 → neunzehnhundertvierundachtzig, 2025 → zweitausendfünfundzwanzig. */
export function yearWords(y) {
  if (y >= 1100 && y < 2000) return `${under100(Math.floor(y / 100))}hundert${y % 100 ? under100(y % 100) : ""}`;
  return numberWords(y);
}
