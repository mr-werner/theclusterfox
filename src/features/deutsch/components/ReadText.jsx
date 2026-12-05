import { Fragment, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Check, Pause, Volume2 } from "lucide-react";

import { textsById } from "../data/reading";
import { nouns, ARTICLE } from "../data/nouns";
import { canSpeak, speak } from "../model/speech";
import { LevelBadge } from "./ExerciseKit";

// Nouns from the word list, found by their singular or plural form.
const NOUN_INDEX = (() => {
  const m = new Map();
  for (const n of nouns) {
    m.set(n.de.toLowerCase(), { n, plural: false });
    if (n.plural && n.plural !== "-" && !m.has(n.plural.toLowerCase())) m.set(n.plural.toLowerCase(), { n, plural: true });
  }
  return m;
})();

const bare = w => w.toLowerCase().replace(/^[„“"'(«»]+|[.,!?;:„“"')«»…]+$/g, "");

function lookUp(word, prev, nextWord, gloss) {
  const w = bare(word);
  const pairs = [prev && `${bare(prev)} ${w}`, nextWord && `${w} ${bare(nextWord)}`].filter(Boolean);
  for (const p of pairs) if (gloss[p]) return { word: p, en: gloss[p] };
  if (gloss[w]) return { word: w, en: gloss[w] };
  const hit = NOUN_INDEX.get(w);
  if (hit) {
    const { n, plural } = hit;
    const art = ARTICLE[n.gender] ?? "";
    return { word: plural ? `die ${n.plural}` : `${art} ${n.de}`, en: n.en, gender: plural ? "pl" : n.gender, note: plural ? `plural of ${art} ${n.de}` : null };
  }
  return { word: w, en: null };
}

const GENDER_CLASS = { m: "is-der", mw: "is-der", f: "is-die", n: "is-das", pl: "is-die" };

/** One reading text: tap words for meanings, listen, then answer. */
export default function ReadText({ tool, onAnswer, onExit }) {
  const text = textsById.get(tool.textId);
  const [picked, setPicked] = useState(null);
  const [answers, setAnswers] = useState({});
  const [playing, setPlaying] = useState(false);
  const words = useMemo(() => text.text.map(p => p.split(/\s+/)), [text]);

  const choose = (qi, ci) => {
    if (answers[qi] !== undefined) return;
    setAnswers(a => ({ ...a, [qi]: ci }));
    const [prompt, choices, ans, why] = text.questions[qi];
    onAnswer?.({ key: `read:${text.id}:${qi}`, kind: "read", skill: "read", tool: tool.id, level: text.level, prompt, choices, answer: choices[ans], why, gloss: text.title, picked: choices[ci] }, ci === ans);
  };

  const readAloud = () => {
    if (playing) {
      window.speechSynthesis?.cancel();
      setPlaying(false);
      return;
    }
    speak(text.text.join(" "), 0.9);
    setPlaying(true);
    const check = setInterval(() => {
      if (!window.speechSynthesis?.speaking) {
        setPlaying(false);
        clearInterval(check);
      }
    }, 500);
  };

  const done = Object.keys(answers).length;
  const right = text.questions.filter((q, i) => answers[i] === q[2]).length;

  return (
    <article className="df-read">
      <button type="button" className="df-back" onClick={onExit}>
        <ArrowLeft size={16} aria-hidden="true" /> All exercises
      </button>
      <header className="df-unit-head">
        <p className="df-eyebrow">
          <LevelBadge level={text.level} /> Lesen · {text.topic}
        </p>
        <h2>{text.title}</h2>
        <div className="df-row">
          <button type="button" className="df-btn" onClick={readAloud} disabled={!canSpeak()}>
            {playing ? <Pause size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />} {playing ? "Stop" : "Read it to me"}
          </button>
          <span className="df-muted">Tap any word for its meaning. Nouns show their gender.</span>
        </div>
      </header>

      <div className="df-card df-read-text" lang="de">
        {words.map((ws, pi) => (
          <p key={pi}>
            {ws.map((w, wi) => {
              const id = `${pi}:${wi}`;
              return (
                <Fragment key={id}>
                  <button
                    type="button"
                    className={`df-word ${picked?.id === id ? "is-on" : ""}`}
                    onClick={() => {
                      const info = lookUp(w, ws[wi - 1], ws[wi + 1], text.gloss);
                      setPicked({ id, ...info });
                      speak(bare(w), 0.85);
                    }}
                  >
                    {w}
                  </button>{" "}
                </Fragment>
              );
            })}
          </p>
        ))}
      </div>

      <div className={`df-card df-word-panel ${picked ? "" : "is-empty"}`} aria-live="polite">
        {picked ? (
          <>
            <b lang="de" className={picked.gender ? GENDER_CLASS[picked.gender] : ""}>{picked.word}</b>
            <span>{picked.en ?? "Not in this text's glossary. Try the Wörter tab."}</span>
            {picked.note && <small className="df-muted">{picked.note}</small>}
          </>
        ) : (
          <span className="df-muted">
            <BookOpen size={15} aria-hidden="true" /> Tap a word above.
          </span>
        )}
      </div>

      <section className="df-read-qs">
        <h3>
          Fragen zum Text {done === text.questions.length && <span className="df-passed"><Check size={13} aria-hidden="true" /> {right} / {text.questions.length}</span>}
        </h3>
        {text.questions.map(([q, choices, ans, why], qi) => {
          const a = answers[qi];
          return (
            <div key={qi} className={`df-card df-read-q ${a === undefined ? "" : a === ans ? "is-right" : "is-wrong"}`}>
              <p lang="de"><b>{q}</b></p>
              <div className="df-choices is-long">
                {choices.map((c, ci) => {
                  const state = a === undefined ? "" : ci === ans ? "is-answer" : ci === a ? "is-picked" : "is-dim";
                  return (
                    <button key={c} type="button" className={`df-choice ${state}`} onClick={() => choose(qi, ci)} disabled={a !== undefined} lang="de">
                      {c}
                      {state === "is-answer" && <Check size={16} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              {a !== undefined && <p className="df-muted">{why}</p>}
            </div>
          );
        })}
      </section>

      <details className="df-card df-glossary">
        <summary>Glossary ({Object.keys(text.gloss).length} words)</summary>
        <ul>
          {Object.entries(text.gloss).map(([de, en]) => (
            <li key={de}>
              <b lang="de">{de}</b> {en}
            </li>
          ))}
        </ul>
      </details>
    </article>
  );
}
