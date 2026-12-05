import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, RotateCcw, Star, Volume2, X } from "lucide-react";

import { speak } from "../model/speech";
import { RapidToggle } from "./Prefs";
import { useItems, usePrefs } from "../state/exercise";

const GENDER_CLASS = { der: "is-der", die: "is-die", das: "is-das" };

/**
 * Runs a set of questions. Pass items (a fixed list, e.g. a unit check)
 * or make (a function returning the next question, for endless practice).
 * onAnswer(q, correct) records each answer; onDone(score, total) ends a
 * fixed list.
 */
export default function Quiz({ items, make, title, subtitle, onAnswer, onDone, onExit, passScore, level, emptyText }) {
  const { prefs } = usePrefs();
  const { star, setStar } = useItems();
  const fixed = Array.isArray(items);
  const [index, setIndex] = useState(0);
  const [current, setCurrent] = useState(() => (fixed ? items[0] : make()));
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [run, setRun] = useState(0);
  const [best, setBest] = useState(0);
  const [misses, setMisses] = useState([]);
  const [finished, setFinished] = useState(false);
  const timer = useRef(null);
  const top = useRef(null);

  // Bring the question into view when a run starts.
  useEffect(() => {
    const el = top.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 130;
    if (Math.abs(window.scrollY - y) > 40) window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }, []);

  const total = fixed ? items.length : null;
  const correct = picked !== null && picked === current?.answer;

  const next = useCallback(() => {
    clearTimeout(timer.current);
    setPicked(null);
    if (fixed) {
      if (index + 1 >= items.length) {
        setFinished(true);
        return;
      }
      setIndex(index + 1);
      setCurrent(items[index + 1]);
    } else {
      setCurrent(make());
    }
  }, [fixed, index, items, make]);

  const choose = useCallback(choice => {
    if (picked !== null || !current) return;
    const ok = choice === current.answer;
    setPicked(choice);
    setAnswered(a => a + 1);
    if (ok) {
      setScore(s => s + 1);
      const nextRun = run + 1;
      setRun(nextRun);
      setBest(b => Math.max(b, nextRun));
    } else {
      setRun(0);
      setMisses(m => [...m, { q: current, picked: choice }]);
    }
    onAnswer?.({ ...current, picked: choice }, ok);
    if (prefs?.speak && current.say) speak(current.say);
    // Rapid moves on from a right answer almost at once; otherwise the learner clicks Next.
    if (ok && prefs.rapid) timer.current = setTimeout(next, 380);
  }, [picked, current, onAnswer, prefs, next, run]);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (finished && fixed) onDone?.(score, items.length);
    // Only once, when the list ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  useEffect(() => {
    const onKey = e => {
      if (e.target.closest?.("input, textarea, select")) return;
      if (picked === null && current) {
        const n = Number(e.key);
        if (n >= 1 && n <= current.choices.length) {
          e.preventDefault();
          choose(current.choices[n - 1]);
        }
      } else if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [picked, current, choose, next]);

  const restart = () => {
    setIndex(0);
    setCurrent(items[0]);
    setPicked(null);
    setScore(0);
    setAnswered(0);
    setRun(0);
    setMisses([]);
    setFinished(false);
  };

  const pct = useMemo(() => (answered ? Math.round((score / answered) * 100) : 0), [score, answered]);

  if (!current) {
    return (
      <section className="df-quiz">
        <p className="df-muted">{emptyText ?? "Nothing left to ask: everything here is turned off. Tick some items in the full list, or try turning more options on."}</p>
        <div className="df-row">
          {!fixed && (
            <button type="button" className="df-btn is-primary" onClick={() => setCurrent(make())}>
              <RotateCcw size={16} aria-hidden="true" /> Try again
            </button>
          )}
          <button type="button" className="df-btn" onClick={onExit}>Back</button>
        </div>
      </section>
    );
  }

  if (finished) {
    const passed = passScore ? score >= passScore : null;
    return (
      <section className="df-quiz df-result" aria-live="polite">
        <p className="df-eyebrow">{title}</p>
        <div className={`df-score ${passed === false ? "is-miss" : "is-pass"}`}>
          <strong>{score}</strong>
          <span>/ {total}</span>
        </div>
        <h2>{passed === null ? "Done!" : passed ? "Bestanden! Unit passed." : `Not yet. ${passScore} of ${total} passes.`}</h2>
        {misses.length > 0 && (
          <div className="df-misses">
            <h3>Worth another look</h3>
            <ul>
              {misses.map(({ q, picked: p }, i) => (
                <li key={i}>
                  <p className="df-miss-q">
                    {q.prompt ?? (
                      <>
                        {q.before}
                        <b>{q.answer}</b>
                        {q.after}
                      </>
                    )}
                  </p>
                  <p className="df-miss-why">
                    You picked <s>{p}</s>. {q.why}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="df-row">
          <button type="button" className="df-btn" onClick={restart}>
            <RotateCcw size={16} aria-hidden="true" /> Same questions again
          </button>
          <button type="button" className="df-btn is-primary" onClick={onExit}>Done</button>
        </div>
      </section>
    );
  }

  const genderColors = current.kind === "gender";
  const sentence = current.before !== undefined;

  return (
    <section className="df-quiz" aria-live="polite" ref={top}>
      <header className="df-quiz-head">
        <div>
          <p className="df-eyebrow">{title}</p>
          {subtitle && <p className="df-muted">{subtitle}</p>}
        </div>
        <div className="df-quiz-stats">
          <RapidToggle />
          {fixed ? (
            <span className="df-count">
              {index + 1} / {total}
            </span>
          ) : (
            <>
              <span className="df-count" title="Answered this session">{answered} done</span>
              <span className="df-count" title="Accuracy this session">{pct}%</span>
              <span className="df-count is-run" title="Right in a row (best this session)">🔥 {run}{best > run ? ` · best ${best}` : ""}</span>
            </>
          )}
          <button type="button" className="df-icon-btn" onClick={onExit} aria-label="Stop">
            <X size={18} />
          </button>
        </div>
      </header>

      {fixed && (
        <div className="df-quiz-bar" aria-hidden="true">
          <i style={{ width: `${((index + (picked !== null ? 1 : 0)) / total) * 100}%` }} />
        </div>
      )}

      <div className={`df-card df-q ${picked === null ? "" : correct ? "is-right" : "is-wrong"}`} key={current.key + index + answered}>
        <div className="df-q-tags">
          {(current.level || level) && <span className="df-level-badge">{current.level || level}</span>}
          {current.cue && <span className="df-cue">{current.cue}</span>}
          {current.kind === "gender" && current.nounId && (
            <button
              type="button"
              className={`df-btn is-small is-ghost df-q-star ${star[current.nounId] ? "is-on" : ""}`}
              onClick={() => setStar([current.nounId], !star[current.nounId])}
              aria-pressed={Boolean(star[current.nounId])}
              title="Words on your extra practice list are in Wörter → Extra practice"
            >
              <Star size={14} aria-hidden="true" fill={star[current.nounId] ? "currentColor" : "none"} /> {star[current.nounId] ? "On extra practice" : "Extra practice"}
            </button>
          )}
        </div>
        {sentence ? (
          <p className="df-sentence">
            {current.before}
            <span className={`df-blank ${picked !== null ? "is-filled" : ""}`}>{picked !== null ? (current.kind === "adj" ? current.answer.slice(1) : current.answer) : "   "}</span>
            {current.after}
          </p>
        ) : (
          <p className={`df-prompt ${current.kind === "gender" ? "is-noun" : ""}`}>
            {current.kind === "gender" && picked !== null && <span className={`df-art ${GENDER_CLASS[current.answer]}`}>{current.answer} </span>}
            {current.prompt}
            {current.sayPrompt && (
              <button type="button" className="df-icon-btn is-inline" onClick={() => speak(current.prompt)} aria-label="Listen">
                <Volume2 size={18} />
              </button>
            )}
          </p>
        )}
        {current.gloss && <p className="df-gloss">{current.gloss}</p>}

        <div className={`df-choices ${current.choices.length > 4 ? "is-many" : ""} ${current.choices.some(c => c.length > 18) ? "is-long" : ""}`}>
          {current.choices.map((c, i) => {
            const state = picked === null ? "" : c === current.answer ? "is-answer" : c === picked ? "is-picked" : "is-dim";
            return (
              <button
                key={c}
                type="button"
                className={`df-choice ${genderColors ? GENDER_CLASS[c] ?? "" : ""} ${state}`}
                onClick={() => choose(c)}
                disabled={picked !== null}
              >
                <kbd>{i + 1}</kbd>
                {c}
                {state === "is-answer" && <Check size={16} aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <div className="df-why">
            <p>
              <strong>{correct ? "Richtig!" : "Not quite."}</strong> {current.why}
            </p>
            <div className="df-row">
              {current.say && (
                <button type="button" className="df-btn is-ghost" onClick={() => speak(current.say)}>
                  <Volume2 size={16} aria-hidden="true" /> Hear it
                </button>
              )}
              <button type="button" className="df-btn is-primary" onClick={next} autoFocus>
                {fixed && index + 1 >= total ? "See result" : "Next"} <kbd>↵</kbd>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
