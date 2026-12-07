import { useState } from "react";
import { Play, Volume2 } from "lucide-react";

import { FALSE_FRIENDS, PRONUNCIATION, SHIFTS } from "../data/sounds";
import { speak } from "../model/speech";
import SayTab from "./SayTab";

const KIND = { consonant: "Consonants", vowel: "Vowels", ending: "Endings" };
const VIEWS = { say: "Say the sounds", shifts: "Sounds like English" };

export default function SoundsTab({ data, store, today, onPractice }) {
  const [view, setView] = useState("say");
  return (
    <>
      <div className="df-chips is-tabs df-sounds-views" role="tablist" aria-label="Sounds">
        {Object.entries(VIEWS).map(([id, name]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} aria-pressed={view === id} onClick={() => setView(id)}>
            {name}
          </button>
        ))}
      </div>
      {view === "say" ? <SayTab data={data} store={store} today={today} /> : <ShiftsView onPractice={onPractice} />}
    </>
  );
}

function ShiftsView({ onPractice }) {
  const [kind, setKind] = useState("consonant");
  const shifts = SHIFTS.filter(s => s.kind === kind);
  return (
    <div className="df-sounds">
      <section className="df-card df-sounds-intro">
        <div>
          <h2>English is German's cousin</h2>
          <p className="df-muted">
            Both come from the same West Germanic parent. Around 500–800 AD southern German shifted its consonants (t → z, p → pf, k → ch), and both languages moved their long vowels. Learn the matches and hundreds of words decode themselves: <b>Wasser</b> is water, <b>Apfel</b> apple, <b>Buch</b> book.
          </p>
        </div>
        <button type="button" className="df-btn is-primary" onClick={() => onPractice({ kind: "sound" }, "Guess the German")}>
          <Play size={16} aria-hidden="true" /> Quiz me on all of them
        </button>
      </section>

      <div className="df-chips is-tabs" role="tablist">
        {Object.entries(KIND).map(([id, name]) => (
          <button key={id} type="button" role="tab" aria-selected={kind === id} aria-pressed={kind === id} onClick={() => setKind(id)}>
            {name}
          </button>
        ))}
      </div>

      <section className="df-shifts">
        {shifts.map(s => (
          <article key={s.id} className="df-card df-shift">
            <header>
              <span className="df-shift-rule">
                <b>{s.from}</b>
                <i aria-hidden="true">→</i>
                <b>{s.to}</b>
              </span>
              <button type="button" className="df-btn is-ghost is-small" onClick={() => onPractice({ kind: "sound", shifts: [s.id] }, `Sound shift: ${s.from} → ${s.to}`)}>
                <Play size={14} aria-hidden="true" /> Drill
              </button>
            </header>
            <h3>{s.title}</h3>
            <p className="df-muted">{s.tip}</p>
            <ul className="df-pairs">
              {s.pairs.map(([en, de]) => (
                <li key={en + de}>
                  <button type="button" onClick={() => speak(de.replace(/\s*\(.*\)$/, ""))} title="Listen">
                    <span>{en}</span>
                    <i aria-hidden="true">→</i>
                    <b lang="de">{de}</b>
                  </button>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="df-grid-2">
        <article className="df-card">
          <h2>Saying it</h2>
          <ul className="df-pron">
            {PRONUNCIATION.map(([letters, how, ex]) => (
              <li key={letters}>
                <b>{letters}</b>
                <span>{how}</span>
                <button type="button" className="df-link" onClick={() => speak(ex.replace(/\(.*\)/, ""))}>
                  <Volume2 size={13} aria-hidden="true" /> {ex}
                </button>
              </li>
            ))}
          </ul>
        </article>
        <article className="df-card">
          <h2>False friends</h2>
          <p className="df-muted">Look like English, mean something else.</p>
          <ul className="df-ff">
            {FALSE_FRIENDS.map(([de, en]) => (
              <li key={de}>
                <b lang="de">{de}</b>
                <span>{en}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
