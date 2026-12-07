import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, ChevronDown, Ear, Mic, MicOff, Play, Snail, Sparkles, Volume2, X } from "lucide-react";

import { SAY_GROUPS, SAY_SOUNDS } from "../data/pronounce";
import { canListen, canSpeak, heardWord, listen, speak } from "../model/speech";

const SLOW = 0.6;
const READY_AFTER = 5; // right in a row before we suggest ticking a sound off

const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Saying the sounds: how to make each one, exercises, and a box to tick when it's mastered. */
export default function SayTab({ data, store, today }) {
  const said = data.said ?? {};
  const [open, setOpen] = useState(null);
  const [hideDone, setHideDone] = useState(false);
  const [mixed, setMixed] = useState(false);
  const done = SAY_SOUNDS.filter(s => said[s.id]).length;
  const left = SAY_SOUNDS.filter(s => !said[s.id]);
  const panel = useRef(null);

  const answer = useCallback((skill, ok) => store.answer({ skill, tool: "aussprache" }, ok, today), [store, today]);
  const master = (id, on) => store.setMastered(id, on, today);

  useEffect(() => {
    if (!open) return;
    const el = panel.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 70 || top > window.innerHeight * 0.6) window.scrollTo({ top: Math.max(0, top + window.scrollY - 140), behavior: "smooth" });
  }, [open]);

  return (
    <div className="df-aus">
      <section className="df-card df-aus-intro">
        <div>
          <h2>Say it like a German</h2>
          <p className="df-muted">
            Each sound has how to make it with an English mouth, the slip English speakers usually make, words to say into the mic, pairs to train your ear, and a line to read aloud. Tick a sound off when
            you've got it, and it drops out of your practice.
          </p>
        </div>
        <div className="df-aus-progress">
          <div className="df-aus-meter" aria-label={`${done} of ${SAY_SOUNDS.length} sounds mastered`}>
            <span style={{ width: `${(done / SAY_SOUNDS.length) * 100}%` }} />
          </div>
          <p>
            <b>{done}</b> of {SAY_SOUNDS.length} sounds mastered
          </p>
          <div className="df-row">
            <button type="button" className="df-btn is-primary" onClick={() => setMixed(m => !m)} disabled={!left.length}>
              <Mic size={16} aria-hidden="true" /> {mixed ? "Close the mixed practice" : left.length ? "Practice the sounds left" : "All mastered"}
            </button>
            <label className="df-aus-hide">
              <input type="checkbox" checked={hideDone} onChange={e => setHideDone(e.target.checked)} /> Hide mastered
            </label>
          </div>
        </div>
      </section>

      {mixed && left.length > 0 && (
        <section className="df-card df-aus-mixed">
          <header className="df-section-head">
            <h2>Mixed practice</h2>
            <p className="df-muted">Words from every sound you haven't ticked off yet.</p>
          </header>
          <SayDrill key={left.map(s => s.id).join()} words={left.flatMap(s => s.words.slice(0, 5).map(([de, en]) => ({ de, en, sound: s })))} onAnswer={ok => answer("speak", ok)} />
        </section>
      )}

      {SAY_GROUPS.map(g => {
        const sounds = SAY_SOUNDS.filter(s => s.group === g.id && (!hideDone || !said[s.id] || open === s.id));
        if (!sounds.length) return null;
        return (
          <section key={g.id} className="df-aus-group">
            <header>
              <h2>{g.name}</h2>
              <p className="df-muted">{g.blurb}</p>
            </header>
            <div className="df-aus-list">
              {sounds.map(s => (
                <article key={s.id} className={`df-aus-sound${open === s.id ? " is-open" : ""}${said[s.id] ? " is-done" : ""}`} ref={open === s.id ? panel : undefined}>
                  <div className="df-aus-row">
                    <button type="button" className="df-aus-head" onClick={() => setOpen(o => (o === s.id ? null : s.id))} aria-expanded={open === s.id}>
                      <span className="df-aus-spell" lang="de">
                        {s.spell}
                      </span>
                      <span className="df-aus-like">
                        {s.new && <em className="df-aus-new">New sound</em>}
                        {s.like}
                      </span>
                      <ChevronDown size={18} className="df-aus-chev" aria-hidden="true" />
                    </button>
                    <label className="df-aus-check" title={said[s.id] ? `Mastered ${said[s.id]}` : "Tick when you've mastered it"}>
                      <input type="checkbox" checked={Boolean(said[s.id])} onChange={e => master(s.id, e.target.checked)} />
                      <span>{said[s.id] ? "Mastered" : "Mastered?"}</span>
                    </label>
                  </div>
                  {open === s.id && <SoundLesson sound={s} mastered={Boolean(said[s.id])} onMaster={on => master(s.id, on)} onAnswer={answer} />}
                </article>
              ))}
            </div>
          </section>
        );
      })}
      {hideDone && done === SAY_SOUNDS.length && <p className="df-muted df-aus-all">Every sound is ticked off. Untick “Hide mastered” to review them.</p>}
      {!canSpeak() && <p className="df-note-line">This browser has no German voice, so the listen buttons stay quiet. Chrome, Edge and Safari have one.</p>}
    </div>
  );
}

function SoundLesson({ sound, mastered, onMaster, onAnswer }) {
  const [slow, setSlow] = useState(false);
  const rate = slow ? SLOW : 0.9;
  return (
    <div className="df-aus-lesson">
      <div className="df-aus-cols">
        <div>
          <h3>How to make it</h3>
          <p className="df-aus-ipa">
            Sound: <span>{sound.ipa}</span>
          </p>
          <ol className="df-aus-steps">
            {sound.how.map(h => (
              <li key={h}>{h}</li>
            ))}
          </ol>
          <p className="df-aus-trap">
            <AlertTriangle size={15} aria-hidden="true" /> {sound.trap}
          </p>
        </div>
        <div>
          <div className="df-aus-subhead">
            <h3>Listen and repeat</h3>
            <button type="button" className={`df-btn is-small${slow ? "" : " is-ghost"}`} aria-pressed={slow} onClick={() => setSlow(v => !v)} title="Say the words slowly">
              <Snail size={14} aria-hidden="true" /> Slow
            </button>
          </div>
          <ul className="df-pairs df-aus-words">
            {sound.words.map(([de, en]) => (
              <li key={de}>
                <button type="button" onClick={() => speak(de, rate)} title="Listen">
                  <b lang="de">{de}</b>
                  <span>{en}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="df-aus-line">
            <p lang="de">{sound.line[0]}</p>
            <p className="df-muted">{sound.line[1]}</p>
            <div className="df-row">
              <button type="button" className="df-btn is-small" onClick={() => speak(sound.line[0], rate)}>
                <Volume2 size={14} aria-hidden="true" /> Hear the line
              </button>
              <span className="df-muted df-small">Then read it aloud yourself, twice.</span>
            </div>
          </div>
        </div>
      </div>

      {sound.pairs.length > 0 && (
        <section className="df-aus-ex">
          <h3>
            <Ear size={17} aria-hidden="true" /> Hear the difference
          </h3>
          <PairQuiz pairs={sound.pairs} rate={rate} onAnswer={ok => onAnswer("listen", ok)} />
        </section>
      )}

      <section className="df-aus-ex">
        <h3>
          <Mic size={17} aria-hidden="true" /> Say it
        </h3>
        <SayDrill words={sound.words.map(([de, en]) => ({ de, en }))} rate={rate} onAnswer={ok => onAnswer("speak", ok)} ready={!mastered ? () => onMaster(true) : null} />
      </section>

      <label className={`df-aus-master${mastered ? " is-on" : ""}`}>
        <input type="checkbox" checked={mastered} onChange={e => onMaster(e.target.checked)} />
        <span>
          <b>I've mastered this sound</b>
          <small>{mastered ? "It's off your practice list. Untick to bring it back." : "Tick it when you can say it without thinking. It drops out of your practice."}</small>
        </span>
      </label>
    </div>
  );
}

/** Two words that differ in one sound: hear one, pick which. */
function PairQuiz({ pairs, rate, onAnswer }) {
  const deal = () => {
    const p = pairs[Math.floor(Math.random() * pairs.length)];
    return { p, side: Math.random() < 0.5 ? 0 : 1 };
  };
  const [q, setQ] = useState(deal);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ n: 0, ok: 0 });
  const play = () => speak(q.p[q.side], rate);
  const pick = side => {
    if (picked !== null) return;
    setPicked(side);
    const ok = side === q.side;
    setScore(s => ({ n: s.n + 1, ok: s.ok + (ok ? 1 : 0) }));
    onAnswer(ok);
  };
  const next = () => {
    const n = deal();
    setQ(n);
    setPicked(null);
    setTimeout(() => speak(n.p[n.side], rate), 120);
  };
  return (
    <div className="df-aus-pair">
      <p className="df-muted">Press play, then pick the word you heard. Play it as often as you like.</p>
      <div className="df-row">
        <button type="button" className="df-btn" onClick={play} disabled={!canSpeak()}>
          <Play size={15} aria-hidden="true" /> Play
        </button>
        {[0, 1].map(side => (
          <button
            key={side}
            type="button"
            className={`df-aus-choice${picked === null ? "" : side === q.side ? " is-right" : picked === side ? " is-wrong" : ""}`}
            onClick={() => pick(side)}
          >
            <b lang="de">{q.p[side]}</b>
            <span>{q.p[side + 2]}</span>
          </button>
        ))}
        {picked !== null && (
          <button type="button" className="df-btn is-primary is-small" onClick={next}>
            Next
          </button>
        )}
      </div>
      {picked !== null && <p className={`df-aus-verdict ${picked === q.side ? "is-right" : "is-wrong"}`}>{picked === q.side ? "Richtig!" : `That was ${q.p[q.side]}. Play both a few times and listen for the difference.`}</p>}
      {score.n > 0 && (
        <p className="df-muted df-small">
          {score.ok} of {score.n} right
        </p>
      )}
    </div>
  );
}

/**
 * Say each word into the mic. The browser's speech recognition checks
 * that it understood the word you meant; without it, hear the model and
 * judge yourself.
 */
export function SayDrill({ words, rate = 0.9, onAnswer, ready }) {
  const order = useMemo(() => shuffle(words), [words]);
  const [i, setI] = useState(0);
  const [state, setState] = useState("idle"); // idle | listening
  const [heard, setHeard] = useState("");
  const [result, setResult] = useState(null); // true | false
  const [error, setError] = useState(null);
  const [run, setRun] = useState(0);
  const stop = useRef(null);
  const alts = useRef([]);
  const supported = canListen();
  const item = order[i % order.length];

  useEffect(() => () => stop.current?.(), []);

  const finish = ok => {
    setResult(ok);
    setRun(r => (ok ? r + 1 : 0));
    onAnswer?.(ok);
  };
  const next = () => {
    stop.current?.();
    setI(n => n + 1);
    setHeard("");
    setResult(null);
    setError(null);
    setState("idle");
  };
  const start = () => {
    setError(null);
    setHeard("");
    setResult(null);
    alts.current = [];
    setState("listening");
    let failed = false;
    let latest = "";
    stop.current = listen({
      onText: (list, final) => {
        latest = list[0];
        setHeard(list[0]);
        if (final) alts.current = list;
      },
      onError: err => {
        failed = true;
        setError(err === "not-allowed" || err === "service-not-allowed" ? "The microphone is blocked. Allow it in the browser's site settings and try again." : err === "no-speech" ? "Didn't catch anything. Tap the mic and speak a little louder." : "Listening stopped. Tap the mic to try again.");
      },
      onEnd: () => {
        setState("idle");
        const got = alts.current.length ? alts.current : latest ? [latest] : [];
        if (!got.length) {
          if (!failed) setError("Didn't catch anything. Tap the mic and try again.");
          return;
        }
        finish(heardWord(got, item.de));
      },
    });
  };

  return (
    <div className={`df-aus-drill${result === true ? " is-right" : result === false ? " is-wrong" : ""}`}>
      <div className="df-aus-target">
        {item.sound && (
          <span className="df-aus-tag" lang="de">
            {item.sound.spell}
          </span>
        )}
        <b lang="de">{item.de}</b>
        <span className="df-muted">{item.en}</span>
        <button type="button" className="df-icon-btn is-inline" onClick={() => speak(item.de, rate)} aria-label="Hear it" disabled={!canSpeak()}>
          <Volume2 size={18} />
        </button>
      </div>

      {supported ? (
        <div className="df-row">
          {result === null ? (
            <button type="button" className={`df-mic is-small${state === "listening" ? " is-on" : ""}`} onClick={state === "listening" ? () => stop.current?.() : start}>
              {state === "listening" ? <MicOff size={20} aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}
              <span>{state === "listening" ? "Listening… tap to stop" : "Tap and say it"}</span>
            </button>
          ) : (
            <>
              <button type="button" className="df-btn is-primary" onClick={next}>
                Next word
              </button>
              <button type="button" className="df-btn is-ghost" onClick={start}>
                <Mic size={15} aria-hidden="true" /> Again
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="df-row">
          <button type="button" className="df-btn" onClick={() => speak(item.de, rate)}>
            <Volume2 size={15} aria-hidden="true" /> Say it, then hear the model
          </button>
          {result === null ? (
            <>
              <button type="button" className="df-btn is-primary" onClick={() => finish(true)}>
                <Check size={15} aria-hidden="true" /> Sounded right
              </button>
              <button type="button" className="df-btn is-ghost" onClick={() => finish(false)}>
                <X size={15} aria-hidden="true" /> Not yet
              </button>
            </>
          ) : (
            <button type="button" className="df-btn is-primary" onClick={next}>
              Next word
            </button>
          )}
        </div>
      )}

      {heard && <p className="df-heard">Heard: “{heard}”</p>}
      {result === true && <p className="df-aus-verdict is-right">Gut gesagt! It understood “{item.de}”.</p>}
      {result === false && <p className="df-aus-verdict is-wrong">It didn't hear “{item.de}”. Listen to the model, check the steps above, and try again.</p>}
      {error && <p className="df-note-line">{error}</p>}
      {supported && <p className="df-muted df-small">The mic checks that a German listener would understand the word. Your own ear, comparing with the model, is the final judge.</p>}
      {run > 0 && (
        <p className="df-muted df-small">
          {run} right in a row
        </p>
      )}
      {ready && run >= READY_AFTER && (
        <p className="df-aus-ready">
          <Sparkles size={15} aria-hidden="true" /> {run} in a row. Sounds solid.{" "}
          <button type="button" className="df-btn is-small is-primary" onClick={ready}>
            Tick it off as mastered
          </button>
        </p>
      )}
    </div>
  );
}
