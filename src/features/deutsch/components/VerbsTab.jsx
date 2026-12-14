import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, Play, Search, Volume2, X } from "lucide-react";

import { LEVELS } from "../data/nouns";
import { PERSONS } from "../data/verbs";
import { VERB_TYPES, typeById, filterVerbs, verbTables, perfectNotes, usageNotes, examplesFor, splitSeparable } from "../model/verbList";
import { isOn } from "../model/items";
import { speak } from "../model/speech";
import { useItems } from "../state/exercise";
import ItemPicker from "./ItemPicker";

const AUX_NAME = { h: "haben", s: "sein" };
const TENSE_COLS = [
  { id: "pres", name: "Präsens", en: "present" },
  { id: "prat", name: "Präteritum", en: "simple past" },
  { id: "perf", name: "Perfekt", en: "spoken past" },
];

function Say({ text, label }) {
  return (
    <button type="button" className="df-say" onClick={() => speak(text)} aria-label={label ?? `Listen: ${text}`}>
      <Volume2 size={15} aria-hidden="true" />
    </button>
  );
}

function VerbCard({ entry, onClose }) {
  const { verb, type } = entry;
  const tables = verbTables(verb);
  const examples = examplesFor(verb);
  const split = splitSeparable(verb);
  const notes = [...usageNotes(verb), ...perfectNotes(verb)];
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 180 || r.top > window.innerHeight * 0.6) window.scrollTo({ top: Math.max(0, r.top + window.scrollY - 190), behavior: "smooth" });
  }, [verb.inf]);
  return (
    <div ref={box} className={`df-wordcard df-verbcard is-aux-${verb.aux}`} role="dialog" aria-label={verb.inf}>
      <button type="button" className="df-icon-btn df-wordcard-x" onClick={onClose} aria-label="Close">
        <X size={18} />
      </button>
      <p className="df-eyebrow">
        {verb.level} · {typeById[type].name}
        {entry.stem ? " · vowel change" : ""} · Perfekt with {AUX_NAME[verb.aux]}
      </p>
      <h3>
        {verb.inf}
        <Say text={verb.inf} />
      </h3>
      <p className="df-muted">
        {verb.en}
        {split && ` · ${split.prefix} + ${split.base.inf}`}
      </p>
      <p className="df-verb-parts" lang="de">
        <span>
          <small>now</small> er {entry.parts.er}
        </span>
        <span>
          <small>past</small> er {entry.parts.prat}
        </span>
        <span>
          <small>perfect</small> er {entry.parts.perf}
        </span>
      </p>
      <div className="df-table-wrap">
        <table className="df-table is-compact df-verb-table" lang="de">
          <thead>
            <tr>
              <th />
              {TENSE_COLS.map(c => (
                <th key={c.id} title={c.en}>
                  {c.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PERSONS.map((p, i) => (
              <tr key={p.id}>
                <th>{p.label}</th>
                {TENSE_COLS.map(c => (
                  <td key={c.id}>{tables[c.id][i]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="df-verb-notes">
        {notes.map(n => (
          <li key={n}>{n}</li>
        ))}
      </ul>
      {examples.length > 0 && (
        <ul className="df-examples">
          {examples.map(([de, en]) => (
            <li key={de}>
              <Say text={de} />
              <span>
                <b lang="de">{de}</b>
                <small>{en}</small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Every verb: what it means, how it conjugates, haben or sein. Filter and quiz. */
export default function VerbsTab({ verbId, onOpen, onPractice }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const [type, setType] = useState("all");
  const [aux, setAux] = useState("all");
  const [stem, setStem] = useState(false);
  const [guide, setGuide] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const { off, setOff } = useItems();

  const list = useMemo(() => filterVerbs({ level, type, aux, stem, q: query }), [level, type, aux, stem, query]);
  const isHidden = e => !isOn(off, `v:${e.verb.inf}`);
  const hiddenCount = list.filter(isHidden).length;
  const visible = showHidden ? list : list.filter(e => !isHidden(e));
  const drillable = list.filter(e => !isHidden(e)).map(e => e.verb);
  const presentable = drillable.filter(v => !v.sep);
  const openEntry = verbId ? filterVerbs().find(e => e.verb.inf === verbId) : null;
  const items = useMemo(() => list.map(e => ({ id: `v:${e.verb.inf}`, label: e.verb.inf, sub: e.verb.en, level: e.verb.level, group: typeById[e.type].name })), [list]);

  const label = [level !== "all" ? level : null, type !== "all" ? typeById[type].name.toLowerCase() : null, aux !== "all" ? `with ${AUX_NAME[aux]}` : null, stem ? "vowel change" : null].filter(Boolean).join(", ");
  const quiz = (tenses, name, pool) => onPractice({ kind: "verb", verbs: pool.map(v => v.inf), tenses }, `Verbs: ${name}${label ? ` (${label})` : ""}`);

  return (
    <div className="df-words df-verbs">
      <section className="df-card df-words-bar">
        <label className="df-search">
          <Search size={18} aria-hidden="true" />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a verb: fahren, to drive, fuhr…" aria-label="Search verbs in German or English" />
        </label>
        <div className="df-filters">
          <select value={level} onChange={e => setLevel(e.target.value)} aria-label="Level">
            <option value="all">All levels</option>
            {LEVELS.map(l => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select value={aux} onChange={e => setAux(e.target.value)} aria-label="Perfekt with">
            <option value="all">haben and sein</option>
            <option value="h">Perfekt with haben</option>
            <option value="s">Perfekt with sein</option>
          </select>
          <button type="button" className={`df-btn ${stem ? "is-on" : ""}`} aria-pressed={stem} onClick={() => setStem(v => !v)} title="Only verbs whose vowel changes in du and er: fahren → du fährst">
            Vowel change (du fährst)
          </button>
        </div>
        <div className="df-gender-switch df-verb-types" role="tablist" aria-label="Kind of verb">
          {[{ id: "all", name: "All" }, ...VERB_TYPES].map(t => (
            <button key={t.id} type="button" role="tab" aria-selected={type === t.id} onClick={() => setType(t.id)} title={t.blurb}>
              {t.name} <small>{filterVerbs({ level, aux, stem, q: query, type: t.id }).length}</small>
            </button>
          ))}
        </div>
        <div className="df-row df-verb-quiz">
          <button type="button" className="df-btn is-primary" onClick={() => quiz(["pres"], "present", presentable)} disabled={!presentable.length}>
            <Play size={16} aria-hidden="true" /> Quiz the present {presentable.length}
          </button>
          <button type="button" className="df-btn is-primary" onClick={() => quiz(["perf"], "Perfekt", drillable)} disabled={!drillable.length}>
            <Play size={16} aria-hidden="true" /> Quiz the Perfekt {drillable.length}
          </button>
          <button type="button" className="df-btn" onClick={() => quiz(["prat"], "simple past", presentable)} disabled={!presentable.length}>
            <Play size={16} aria-hidden="true" /> Simple past
          </button>
          <button type="button" className="df-btn" onClick={() => quiz(["pres", "perf", "prat"], "all tenses", drillable)} disabled={!drillable.length}>
            <Play size={16} aria-hidden="true" /> Mixed
          </button>
        </div>
        <p className="df-muted">
          {list.length} verbs ·{" "}
          {hiddenCount > 0 && (
            <>
              {hiddenCount} hidden (
              <button type="button" className="df-link" onClick={() => setShowHidden(v => !v)}>
                {showHidden ? "hide them" : "show them"}
              </button>
              ) ·{" "}
            </>
          )}
          <button type="button" className="df-link" onClick={() => setGuide(g => !g)}>
            {guide ? "Hide" : "Show"} how German verbs work
          </button>
        </p>
        <p className="df-muted df-small">
          Tap a verb for its meaning, every form with ich, du, er…, the past with haben or sein, and example sentences. <EyeOff size={13} aria-hidden="true" /> hides a verb you know from the list and every verb drill. Separable verbs are only quizzed in the Perfekt.
        </p>
        <ItemPicker items={items} title={label || query.trim() ? "These verbs" : "Every verb"} noun="verbs" />
      </section>

      {guide && (
        <section className="df-card df-rules">
          <h2>How German verbs work</h2>
          <div className="df-rule-grid">
            {VERB_TYPES.map(t => (
              <div key={t.id} className="df-rule">
                <b>{t.name}</b>
                <p>{t.blurb}</p>
              </div>
            ))}
            <div className="df-rule">
              <b>Perfekt: haben or sein</b>
              <p>The spoken past: haben or sein in second place, the participle at the end. sein for moving from A to B and for changes (gehen, fahren, werden), plus sein and bleiben. Everything else takes haben.</p>
            </div>
            <div className="df-rule">
              <b>The endings</b>
              <p>ich -e, du -st, er/sie/es -t, wir -en, ihr -t, sie/Sie -en. Stems in -t or -d add an e: du arbeitest.</p>
            </div>
          </div>
        </section>
      )}

      {openEntry && <VerbCard entry={openEntry} onClose={() => onOpen(null)} />}

      <ul className="df-verb-list">
        {visible.length === 0 && <li className="df-muted">No verbs match. Clear a filter or the search.</li>}
        {visible.map(e => {
          const hidden = isHidden(e);
          return (
            <li key={e.verb.inf} className={`${hidden ? "is-off" : ""} is-aux-${e.verb.aux}`}>
              <button type="button" onClick={() => onOpen(e.verb.inf)} aria-pressed={verbId === e.verb.inf}>
                <b lang="de">{e.verb.inf}</b>
                <small>{e.verb.en}</small>
                <span className="df-verb-row-parts" lang="de">
                  {e.parts.er} · {e.parts.prat} · {e.parts.perf}
                </span>
                <span className="df-verb-tags">
                  <em>{typeById[e.type].name}</em>
                  <em className={`is-aux-${e.verb.aux}`}>{AUX_NAME[e.verb.aux]}</em>
                  <em>{e.verb.level}</em>
                </span>
              </button>
              <button
                type="button"
                className="df-hide-btn"
                onClick={() => setOff([`v:${e.verb.inf}`], !hidden)}
                aria-label={hidden ? `Show ${e.verb.inf} again` : `Hide ${e.verb.inf}: I know it`}
                title={hidden ? "Hidden: drills skip it. Click to bring it back." : "I know this: hide it from the list and drills"}
              >
                {hidden ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
