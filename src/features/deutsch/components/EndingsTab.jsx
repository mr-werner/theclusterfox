import { useMemo, useState } from "react";
import { Eye, EyeOff, Play } from "lucide-react";

import { suffixes, heads, splitCompound, COMPOUND_TIPS, HOW, ARTICLE } from "../data/endings";
import { nouns } from "../data/nouns";
import { speak } from "../model/speech";

const G = { m: "is-der", f: "is-die", n: "is-das" };
const GROUPS = [
  { gender: "f", title: "die", blurb: "The most reliable endings of all: -ung, -heit, -keit, -schaft, -ion, -tät never break." },
  { gender: "m", title: "der", blurb: "People, tools and seasons: -ling, -ismus, -ist, -er." },
  { gender: "n", title: "das", blurb: "Little things, Latin words and verbs used as nouns: -chen, -ment, -um, das Essen." },
];

/** Words in the app's noun list that end like the rule, split into followers and exceptions. */
function listMatches(rule, known) {
  const hits = nouns.filter(n => n.gender !== "pl" && rule.match.test(n.de) && (!rule.kinds || rule.kinds.includes(n.kind)) && !known.has(n.de));
  return { follow: hits.filter(n => n.gender === rule.gender), odd: hits.filter(n => n.gender !== rule.gender) };
}

function Word({ w, hide, shown, onReveal }) {
  const hidden = hide && !shown;
  return (
    <button
      type="button"
      className={`df-end-word ${G[w.gender]} ${hidden ? "is-hidden" : ""}`}
      onClick={() => (hidden ? onReveal() : speak(`${ARTICLE[w.gender]} ${w.de}`))}
      title={hidden ? "Tap to show the article" : `${w.en} · tap to hear`}
    >
      <b className="df-art">{hidden ? "???" : ARTICLE[w.gender]}</b> <span lang="de">{w.de}</span>
      <small>{w.en}</small>
    </button>
  );
}

function useReveal() {
  const [shown, setShown] = useState(() => new Set());
  return [shown, id => setShown(s => new Set(s).add(id)), () => setShown(new Set())];
}

export default function EndingsTab({ view, onView, onPractice }) {
  const tab = view === "long" ? "long" : "endings";
  const [hide, setHide] = useState(false);
  const [shown, reveal, resetShown] = useReveal();
  const toggleHide = () => {
    setHide(!hide);
    resetShown();
  };
  return (
    <div className="df-endings">
      <section className="df-card df-sounds-intro">
        <div>
          <h2>The end of a word gives away its gender</h2>
          <p className="df-muted">
            You don't have to learn every article one by one. About two thirds of German nouns follow their ending, and long words take the gender of their <b>last</b> word: <b className="df-art is-das">das</b> Haus, so <b className="df-art is-das">das</b> Kranken·haus. Learn these patterns and their few exceptions, and you can guess the gender of words you've never seen.
          </p>
        </div>
        <div className="df-end-actions">
          <button type="button" className="df-btn is-primary" onClick={() => onPractice({ kind: "ending", set: "suffixes" }, "Endungen: all endings")}>
            <Play size={16} aria-hidden="true" /> Quiz me on endings
          </button>
          <button type="button" className="df-btn" onClick={() => onPractice({ kind: "ending", set: "heads" }, "Long words: the last word decides")}>
            <Play size={16} aria-hidden="true" /> Quiz me on long words
          </button>
        </div>
      </section>

      <div className="df-row df-end-bar">
        <div className="df-chips is-tabs" role="tablist" aria-label="Endungen">
          <button type="button" role="tab" aria-selected={tab === "endings"} aria-pressed={tab === "endings"} onClick={() => onView("endings")}>
            Endings ({suffixes.length})
          </button>
          <button type="button" role="tab" aria-selected={tab === "long"} aria-pressed={tab === "long"} onClick={() => onView("long")}>
            Long words: the last word ({heads.length})
          </button>
        </div>
        <button type="button" className="df-btn is-ghost is-small" onClick={toggleHide} aria-pressed={hide}>
          {hide ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />} {hide ? "Show articles" : "Hide articles to test yourself"}
        </button>
      </div>

      {tab === "endings" ? <Suffixes hide={hide} shown={shown} reveal={reveal} onPractice={onPractice} /> : <Heads hide={hide} shown={shown} reveal={reveal} onPractice={onPractice} />}
    </div>
  );
}

function Suffixes({ hide, shown, reveal, onPractice }) {
  return GROUPS.map(g => {
    const rules = suffixes.filter(r => r.gender === g.gender).sort((a, b) => HOW[a.how].rank - HOW[b.how].rank);
    return (
      <section key={g.gender} className={`df-end-group ${G[g.gender]}`}>
        <header className="df-end-group-head">
          <h2 className="df-art">{g.title}</h2>
          <p className="df-muted">{g.blurb}</p>
        </header>
        <div className="df-end-grid">
          {rules.map(r => (
            <Rule key={r.id} rule={r} hide={hide} shown={shown} reveal={reveal} onPractice={onPractice} />
          ))}
        </div>
      </section>
    );
  });
}

function Rule({ rule, hide, shown, reveal, onPractice }) {
  const known = useMemo(() => new Set([...rule.words, ...rule.except].map(w => w.de)), [rule]);
  const more = useMemo(() => listMatches(rule, known), [rule, known]);
  return (
    <article className={`df-card df-end-rule ${G[rule.gender]}`} id={`ending-${rule.id}`}>
      <header>
        <span className="df-end-id" lang="de">{rule.end}</span>
        <span className="df-end-how">
          <b className="df-art">{ARTICLE[rule.gender]}</b> · {HOW[rule.how].label}
        </span>
        <span className="df-level-chip">{rule.level}</span>
      </header>
      <p className="df-muted">{rule.tip}</p>
      <div className="df-end-words">
        {rule.words.map(w => (
          <Word key={w.de} w={w} hide={hide} shown={shown.has(`e:${rule.id}:${w.de}`)} onReveal={() => reveal(`e:${rule.id}:${w.de}`)} />
        ))}
      </div>
      {rule.except.length > 0 && (
        <div className="df-end-except">
          <h4>Exceptions</h4>
          <ul>
            {rule.except.map(w => (
              <li key={w.de}>
                <Word w={w} hide={hide} shown={shown.has(`e:${rule.id}:${w.de}`)} onReveal={() => reveal(`e:${rule.id}:${w.de}`)} />
                <small className="df-muted">{w.why}</small>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(more.follow.length > 0 || more.odd.length > 0) && (
        <details className="df-end-more">
          <summary>
            {more.follow.length + more.odd.length} more in the word list{more.odd.length ? `, ${more.odd.length} that break the rule` : ""}
          </summary>
          <p>
            {more.follow.map(n => (
              <span key={n.id} className={`df-end-chip ${G[n.gender]}`} lang="de">
                {ARTICLE[n.gender]} {n.de}
              </span>
            ))}
            {more.odd.map(n => (
              <span key={n.id} className={`df-end-chip is-odd ${G[n.gender]}`} lang="de" title="Breaks the rule">
                {ARTICLE[n.gender]} {n.de} ⚠
              </span>
            ))}
          </p>
        </details>
      )}
      <button type="button" className="df-btn is-small" onClick={() => onPractice({ kind: "ending", rules: [rule.id] }, `Endungen: ${rule.end}`)}>
        <Play size={14} aria-hidden="true" /> Drill {rule.end}
      </button>
    </article>
  );
}

function Heads({ hide, shown, reveal, onPractice }) {
  return (
    <>
      <section className="df-card df-end-tips">
        <ul>
          {COMPOUND_TIPS.map(t => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      {GROUPS.map(g => (
        <section key={g.gender} className={`df-end-group ${G[g.gender]}`}>
          <header className="df-end-group-head">
            <h2 className="df-art">…{g.title}</h2>
            <p className="df-muted">Long words that end in a {g.title} word.</p>
          </header>
          <div className="df-end-grid is-heads">
            {heads
              .filter(h => h.gender === g.gender)
              .map(h => (
                <article key={h.id} className={`df-card df-end-head ${G[h.gender]}`}>
                  <header>
                    <button type="button" className="df-end-headword" onClick={() => speak(`${ARTICLE[h.gender]} ${h.head}`)} lang="de">
                      <b className="df-art">{ARTICLE[h.gender]}</b> {h.head}
                    </button>
                    <small className="df-muted">{h.en}</small>
                  </header>
                  <ul className="df-end-compounds">
                    {[...h.words, ...h.except].map(w => {
                      const [front, back] = splitCompound(w.de, h.head);
                      const id = `k:${h.id}:${w.de}`;
                      const hidden = hide && !shown.has(id);
                      const odd = w.gender !== h.gender;
                      return (
                        <li key={w.de} className={`${G[w.gender]} ${odd ? "is-odd" : ""}`}>
                          <button type="button" onClick={() => (hidden ? reveal(id) : speak(`${ARTICLE[w.gender]} ${w.de}`))} title={w.en}>
                            <b className="df-art">{hidden ? "???" : ARTICLE[w.gender]}</b>{" "}
                            <span lang="de">
                              <span className="df-end-front">{front}</span>
                              <span className="df-end-back">{back}</span>
                            </span>
                          </button>
                          <small>{odd ? `${w.en} · exception: ${w.why}` : w.en}</small>
                        </li>
                      );
                    })}
                  </ul>
                  <button type="button" className="df-btn is-small is-ghost" onClick={() => onPractice({ kind: "ending", heads: [h.id] }, `Long words: …${h.head.toLowerCase()}`)}>
                    <Play size={14} aria-hidden="true" /> Drill
                  </button>
                </article>
              ))}
          </div>
        </section>
      ))}
    </>
  );
}
