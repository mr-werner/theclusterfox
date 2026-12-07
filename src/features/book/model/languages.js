// Book languages: names for the codes Project Gutenberg uses, and the
// languages worth offering as shelves (Gutenberg's biggest, most first).

export const LANGS = {
  en: "English", fr: "French", de: "German", es: "Spanish", it: "Italian", fi: "Finnish", nl: "Dutch", pt: "Portuguese",
  la: "Latin", el: "Greek", sv: "Swedish", da: "Danish", zh: "Chinese", ja: "Japanese", ru: "Russian", hu: "Hungarian",
  eo: "Esperanto", pl: "Polish", tl: "Tagalog", ca: "Catalan", cy: "Welsh", no: "Norwegian", cs: "Czech", ar: "Arabic",
  enm: "Middle English", ang: "Old English", he: "Hebrew",
};

/** Languages with the most books on Project Gutenberg, for browsing. */
export const BROWSE_LANGS = ["en", "fr", "fi", "de", "nl", "it", "es", "pt", "zh", "hu", "la", "sv", "eo", "da", "el", "ca", "tl", "pl", "cy", "ja", "ru", "no", "cs"];

export const isLang = code => typeof code === "string" && /^[a-z]{2,3}$/.test(code);

/** "de" → "German". Unknown codes fall back to the browser's own names. */
export function langName(code) {
  if (!code) return "English";
  if (LANGS[code]) return LANGS[code];
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** How many books in each language a list has, most first (ties by name). */
export function languageCounts(books) {
  const counts = new Map();
  for (const b of books) {
    const l = b.lang ?? "en";
    counts.set(l, (counts.get(l) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || langName(a[0]).localeCompare(langName(b[0]))).map(([code, n]) => ({ code, n }));
}
