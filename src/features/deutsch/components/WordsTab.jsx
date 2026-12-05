import { useMemo, useState } from "react";
import { Eye, EyeOff, Play, Search, Star, Volume2, X } from "lucide-react";

import { nouns, LEVELS, GENDER_NAME } from "../data/nouns";
import { themes, themesOf } from "../model/themes";
import { CASES, GENDER_RULES, MEANING_RULES, determiner, genderClue, nounForm } from "../model/grammar";
import { fold, speak } from "../model/speech";
import { KNOWN } from "../model/progress";
import { isOn, nounItems } from "../model/items";
import { useItems } from "../state/exercise";
import ItemPicker from "./ItemPicker";

const COLUMNS = [
  { id: "m", art: "der", name: "der · masculine" },
  { id: "f", art: "die", name: "die · feminine" },
  { id: "n", art: "das", name: "das · neuter" },
];
const ART = { m: "der", f: "die", n: "das", pl: "die" };

function Strength({ s }) {
  return (
    <span className="df-dots" title={`Known: ${s}/5`} aria-label={`Strength ${s} of 5`}>
      {[1, 2, 3, 4, 5].map(i => (
        <i key={i} className={i <= s ? "is-on" : ""} />
      ))}
    </span>
  );
}

function WordCard({ noun, stat, onClose, onTheme }) {
  const clue = genderClue(noun);
  const hasPlural = noun.gender === "pl" || noun.plural;
  return (
    <div className={`df-wordcard is-${noun.gender}`} role="dialog" aria-label={noun.de}>
      <button type="button" className="df-icon-btn df-wordcard-x" onClick={onClose} aria-label="Close">
        <X size={18} />
      </button>
      <p className="df-eyebrow">
        {noun.level} · {GENDER_NAME[noun.gender]}
        {noun.weak ? " · weak noun (n-Deklination)" : ""}
      </p>
      <h3>
        <span className={`df-art is-${ART[noun.gender]}`}>{ART[noun.gender]}</span> {noun.de}
        <button type="button" className="df-say" onClick={() => speak(`${ART[noun.gender]} ${noun.de}`)} aria-label="Listen">
          <Volume2 size={16} />
        </button>
      </h3>
      <p className="df-muted">
        {noun.en}
        {noun.gender !== "pl" && (noun.plural ? ` · plural: die ${noun.plural}` : " · no everyday plural")}
      </p>
      {clue && (
        <p className={`df-clue ${clue.follows ? "" : "is-exception"}`}>
          {clue.follows ? `Clue: ${clue.rule.label} → ${ART[clue.rule.gender]} (${clue.rule.share}).` : `Exception: ${clue.rule.label} is usually ${ART[clue.rule.gender]}.`}
        </p>
      )}
      <table className="df-table is-compact">
        <thead>
          <tr>
            <th />
            {noun.gender !== "pl" && <th>the</th>}
            {noun.gender !== "pl" && noun.plural && <th>a</th>}
            {hasPlural && <th>plural</th>}
          </tr>
        </thead>
        <tbody>
          {CASES.map(c => (
            <tr key={c.id}>
              <th>{c.short}</th>
              {noun.gender !== "pl" && (
                <td>
                  {determiner("def", c.id, noun.gender)} {nounForm(noun, c.id)}
                </td>
              )}
              {noun.gender !== "pl" && noun.plural && (
                <td>
                  {determiner("ein", c.id, noun.gender)} {nounForm(noun, c.id)}
                </td>
              )}
              {hasPlural && (
                <td>
                  {determiner("def", c.id, "pl")} {nounForm(noun, c.id, true)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <Strength s={stat?.s ?? 0} />
      {onTheme && (
        <p className="df-tw-also">
          <span>Topics:</span>
          {themesOf(noun.id).map(t => (
            <button key={t.id} type="button" onClick={() => onTheme(t.id)}>
              {t.icon} {t.en}
            </button>
          ))}
        </p>
      )}
    </div>
  );
}

const inTheme = new Map(themes.map(t => [t.id, new Set(t.groups.flatMap(g => g.nounIds))]));

export default function WordsTab({ data, onPractice, onTheme }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const [topic, setTopic] = useState("all");
  const [show, setShow] = useState("all");
  const [open, setOpen] = useState(null);
  const [rules, setRules] = useState(false);
  const { off, setOff, star, setStar } = useItems();
  const [showHidden, setShowHidden] = useState(false);
  const [onlyStar, setOnlyStar] = useState(false);
  const starCount = Object.keys(star).length;

  const list = useMemo(() => {
    const q = fold(query.trim().replace(/^(der|die|das)\s+/i, ""));
    return nouns
      .filter(n => level === "all" || n.level === level)
      .filter(n => topic === "all" || inTheme.get(topic)?.has(n.id))
      .filter(n => !onlyStar || star[n.id])
      .filter(n => !q || fold(n.de).includes(q) || fold(n.en).includes(q) || (n.plural && fold(n.plural).includes(q)))
      .sort((a, b) => {
        if (q) {
          const ae = fold(a.de).startsWith(q) ? 0 : 1;
          const be = fold(b.de).startsWith(q) ? 0 : 1;
          if (ae !== be) return ae - be;
        }
        return a.de.localeCompare(b.de, "de");
      });
  }, [query, level, topic, onlyStar, onlyStar ? star : null]); // eslint-disable-line react-hooks/exhaustive-deps

  const isHidden = n => !isOn(off, `w:${n.id}`);
  const hiddenCount = list.filter(isHidden).length;
  const visible = showHidden ? list : list.filter(n => !isHidden(n));
  const byGender = g => visible.filter(n => n.gender === g || (g === "f" && n.gender === "pl"));
  const drillable = list.filter(n => n.gender !== "pl" && isOn(off, `w:${n.id}`));
  const items = useMemo(() => nounItems(list), [list]);
  const known = list.filter(n => (data.words[n.id]?.s ?? 0) >= KNOWN).length;
  const openNoun = open ? nouns.find(n => n.id === open) : null;
  const filterLabel = [onlyStar ? "extra practice" : null, level !== "all" ? level : null, topic !== "all" ? themes.find(t => t.id === topic)?.en : null].filter(Boolean).join(", ");

  return (
    <div className="df-words">
      <section className="df-card df-words-bar">
        <label className="df-search">
          <Search size={18} aria-hidden="true" />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a word: Tisch, table, Mädchen…" aria-label="Search nouns in German or English" />
        </label>
        <div className="df-filters">
          <select value={level} onChange={e => setLevel(e.target.value)} aria-label="Level">
            <option value="all">All levels</option>
            {LEVELS.map(l => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select value={topic} onChange={e => setTopic(e.target.value)} aria-label="Topic">
            <option value="all">All topics</option>
            {themes.map(t => (
              <option key={t.id} value={t.id}>{t.en}</option>
            ))}
          </select>
          <button
            type="button"
            className={`df-btn df-star-filter ${onlyStar ? "is-on" : ""}`}
            aria-pressed={onlyStar}
            onClick={() => setOnlyStar(v => !v)}
            title="Show only the words you marked for extra practice"
          >
            <Star size={16} aria-hidden="true" fill={onlyStar ? "currentColor" : "none"} /> Extra practice {starCount}
          </button>
          <button
            type="button"
            className="df-btn is-primary"
            onClick={() => onPractice({ kind: "gender", ids: drillable.map(n => n.id) }, `Gender sprint${filterLabel ? `: ${filterLabel}` : ""}`)}
            disabled={!drillable.length}
          >
            <Play size={16} aria-hidden="true" /> {onlyStar ? "Drill extra practice" : "Drill these"} {drillable.length}
          </button>
        </div>
        <p className="df-muted">
          {list.length} nouns · {known} known ·{" "}
          {hiddenCount > 0 && (
            <>
              {hiddenCount} hidden (
              <button type="button" className="df-link" onClick={() => setShowHidden(v => !v)}>
                {showHidden ? "hide them" : "show them"}
              </button>
              ) ·{" "}
            </>
          )}
          <button type="button" className="df-link" onClick={() => setRules(r => !r)}>
            {rules ? "Hide" : "Show"} the gender rules
          </button>
        </p>
        <p className="df-muted df-small">
          <Star size={13} aria-hidden="true" /> Tap the star on a word that trips you up to add it to your extra practice list; open that list with the Extra practice button and drill just those.{" "}
          <EyeOff size={13} aria-hidden="true" /> Tap the eye on a word you know to hide it from the list and every drill.
        </p>
        {onlyStar && list.length === 0 && <p className="df-muted">No words marked{filterLabel !== "extra practice" ? " with these filters" : ""} yet. Tap the star next to a word to add it.</p>}
        <ItemPicker items={items} title={filterLabel || query.trim() ? "These words" : "Every word"} noun="words" />
        <div className="df-gender-switch" role="tablist" aria-label="Show gender">
          {[{ id: "all", name: "All" }, ...COLUMNS.map(c => ({ id: c.id, name: c.art }))].map(o => (
            <button key={o.id} type="button" role="tab" aria-selected={show === o.id} className={o.id !== "all" ? `is-${ART[o.id]}` : ""} onClick={() => setShow(o.id)}>
              {o.name} {o.id !== "all" && <small>{byGender(o.id).length}</small>}
            </button>
          ))}
        </div>
      </section>

      {rules && (
        <section className="df-card df-rules">
          <h2>Guessing gender</h2>
          <div className="df-rule-grid">
            {GENDER_RULES.map(r => (
              <div key={r.id} className={`df-rule is-${ART[r.gender]}`}>
                <b>
                  {r.label} → {ART[r.gender]}
                </b>
                <small>{r.share}</small>
                <p>{r.tip}</p>
              </div>
            ))}
          </div>
          <h3>By meaning</h3>
          <ul className="df-cols">
            {MEANING_RULES.map(r => (
              <li key={r.label}>
                <b className={r.gender === "*" ? "" : `is-${ART[r.gender]}`}>{r.gender === "*" ? "Any" : ART[r.gender]}</b> {r.label}: <i>{r.ex}</i>
              </li>
            ))}
          </ul>
        </section>
      )}

      {openNoun && <WordCard noun={openNoun} stat={data.words[openNoun.id]} onClose={() => setOpen(null)} onTheme={onTheme} />}

      <section className={`df-gender-cols ${show !== "all" ? "is-single" : ""}`}>
        {COLUMNS.filter(c => show === "all" || show === c.id).map(c => {
          const words = byGender(c.id);
          return (
            <div key={c.id} className={`df-gcol is-${c.art}`}>
              <h2>
                <span>{c.art}</span> <small>{c.name.split(" · ")[1]} · {words.length}</small>
              </h2>
              {words.length === 0 && <p className="df-muted">None here.</p>}
              <ul>
                {words.map(n => {
                  const hidden = isHidden(n);
                  return (
                    <li key={n.id} className={hidden ? "is-off" : ""}>
                      <button type="button" onClick={() => setOpen(n.id)} aria-pressed={open === n.id}>
                        <b>{n.de}</b>
                        <small>{n.gender === "pl" ? `${n.en} (plural only)` : n.en}</small>
                        <Strength s={data.words[n.id]?.s ?? 0} />
                      </button>
                      <button
                        type="button"
                        className={`df-hide-btn df-star-btn ${star[n.id] ? "is-on" : ""}`}
                        onClick={() => setStar([n.id], !star[n.id])}
                        aria-pressed={Boolean(star[n.id])}
                        aria-label={star[n.id] ? `Take ${n.de} off extra practice` : `Add ${n.de} to extra practice`}
                        title={star[n.id] ? "On your extra practice list. Click to take it off." : "Add to extra practice"}
                      >
                        <Star size={16} fill={star[n.id] ? "currentColor" : "none"} />
                      </button>
                      <button
                        type="button"
                        className="df-hide-btn"
                        onClick={() => setOff([`w:${n.id}`], !hidden)}
                        aria-label={hidden ? `Show ${n.de} again` : `Hide ${n.de}: I know it`}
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
        })}
      </section>
    </div>
  );
}
