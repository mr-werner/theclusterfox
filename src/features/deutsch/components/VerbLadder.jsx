import { useCallback, useMemo, useRef, useState } from "react";
import { ArrowUp, RotateCcw } from "lucide-react";

import { grade, wordMatch } from "../model/answers";
import { speak } from "../model/speech";
import { dealer } from "../model/tools";
import { isOn } from "../model/drills";
import { STEPS, STEP_UP_AFTER, gapRight, ladderFor, ladderItems, wordBank } from "../model/ladder";
import { usePrefs, useItems, useAdvance, useRun } from "../state/exercise";
import { unitsById } from "../data/path";
import { LevelBadge, Shell, UmlautKeys, Verdict, WordDiff } from "./ExerciseKit";

const STEP_KEY = "deutschfox-ladder-step";
const savedStep = unitId => {
  try {
    const n = Number(JSON.parse(window.localStorage.getItem(STEP_KEY) ?? "{}")[unitId]);
    return STEPS.some(s => s.id === n) ? n : 1;
  } catch {
    return 1;
  }
};
const saveStep = (unitId, step) => {
  try {
    const all = JSON.parse(window.localStorage.getItem(STEP_KEY) ?? "{}");
    window.localStorage.setItem(STEP_KEY, JSON.stringify({ ...all, [unitId]: step }));
  } catch {
    // Private mode: the step just isn't remembered.
  }
};

const fresh = (s, step) => ({
  bank: s && step === 1 ? wordBank(s) : [],
  fills: s ? s.gaps.map(() => null) : [],
  typed: s ? s.gaps.map(() => "") : [],
  whole: "",
});

/**
 * Satzleiter: see the English, build the German in three steps. Step 1
 * fills the verb gaps from tiles, step 2 types them, step 3 writes the
 * whole sentence.
 */
export default function VerbLadder({ tool, onAnswer, onExit }) {
  const { prefs } = usePrefs();
  const { off } = useItems();
  const unit = unitsById.get(tool.unitId);
  const [step, setStepState] = useState(() => savedStep(tool.unitId));
  const pool = useMemo(() => ladderFor(tool.unitId).filter(s => isOn(off, `l:${s.id}`)), [tool.unitId, off]);
  const next = useMemo(() => dealer(pool), [pool]);
  const items = useMemo(() => ladderItems(tool.unitId), [tool.unitId]);
  const [item, setItem] = useState(() => next());
  const [work, setWork] = useState(() => fresh(item, step));
  const [result, setResult] = useState(null);
  const [stats, record] = useRun(onAnswer);
  const [stepRun, setStepRun] = useState(0);
  const firstInput = useRef(null);
  const active = useRef(0);
  const inputs = useRef([]);

  const load = useCallback((s, st) => {
    setItem(s);
    setWork(fresh(s, st));
    setResult(null);
    active.current = 0;
    requestAnimationFrame(() => (st === 2 ? inputs.current[0] : firstInput.current)?.focus());
  }, []);
  const advance = useCallback(() => load(next(), step), [load, next, step]);
  const setStep = st => {
    setStepState(st);
    saveStep(tool.unitId, st);
    setStepRun(0);
    load(item ?? next(), st);
  };

  useAdvance(advance, { answered: Boolean(result), ok: result?.ok, delay: 650 });

  const shell = children => (
    <Shell title={tool.name} subtitle={`${unit?.level ?? tool.min} · ${unit?.title ?? ""}`} stats={stats} onExit={onExit} items={items} itemsTitle={`Every sentence in ${tool.name}`}>
      <div className="df-steps" role="group" aria-label="Step">
        {STEPS.map(s => (
          <button key={s.id} type="button" aria-pressed={step === s.id} onClick={() => setStep(s.id)}>
            <b>{s.id}</b>
            <span>
              {s.name}
              <small>{s.blurb}</small>
            </span>
          </button>
        ))}
      </div>
      {children}
    </Shell>
  );

  if (!item) {
    return shell(
      <>
        <p className="df-muted">Every sentence here is turned off. Tick some in the full list below, then press Next.</p>
        <button type="button" className="df-btn is-primary" onClick={advance}>Next</button>
      </>,
    );
  }

  const finish = (ok, picked, extra = {}) => {
    setResult({ ok, ...extra });
    setStepRun(r => (ok ? r + 1 : 0));
    record(
      { key: `ladder:${step}:${item.id}`, item: `l:${item.id}`, kind: "ladder", skill: step === 3 ? "write" : "verb", tool: tool.id, level: unit?.level, show: { prompt: item.en, answer: item.de, say: item.de, picked, why: `Step ${step}: ${STEPS[step - 1].name}` } },
      ok,
    );
    if (prefs.speak) speak(item.de);
  };

  // Step 1: tiles into gaps.
  const put = ti => {
    if (result) return;
    setWork(w => {
      const at = w.fills.indexOf(null);
      if (at < 0) return w;
      const fills = [...w.fills];
      fills[at] = ti;
      return { ...w, fills };
    });
  };
  const takeBack = gi => {
    if (result) return;
    setWork(w => ({ ...w, fills: w.fills.map((f, i) => (i === gi ? null : f)) }));
  };

  const gapsAnswer = () => (step === 1 ? work.fills.map(f => (f === null ? "" : work.bank[f])) : work.typed);
  const checkGaps = e => {
    e?.preventDefault();
    if (result) return;
    const given = gapsAnswer();
    if (given.some(g => !g.trim())) return;
    const hits = item.gaps.map((g, i) => gapRight(given[i], g));
    finish(hits.every(Boolean), given.join(" · "), { hits });
  };
  const checkWhole = e => {
    e.preventDefault();
    if (result || !work.whole.trim()) return;
    const r = grade(work.whole, item.de, item.alts);
    finish(r.grade !== "wrong", work.whole.trim(), { grade: r });
  };
  const showMe = () => {
    if (result) return;
    finish(false, "", step === 3 ? { grade: { grade: "wrong", target: item.de, note: "" } } : { hits: item.gaps.map(() => false) });
  };

  const ready = step === 1 ? work.fills.every(f => f !== null) : step === 2 ? work.typed.every(t => t.trim()) : Boolean(work.whole.trim());
  const setTyped = (i, v) => setWork(w => ({ ...w, typed: w.typed.map((t, k) => (k === i ? v : t)) }));
  const umlautRef = {
    get current() {
      return step === 2 ? inputs.current[active.current] : firstInput.current;
    },
  };
  const umlautSet = v => (step === 2 ? setTyped(active.current, v) : setWork(w => ({ ...w, whole: v })));

  const sentence = (
    <p className="df-ladder-de" lang="de">
      {item.parts.map((p, k) => {
        if (!p.gap) return <span key={k}>{p.text}</span>;
        const { i } = p;
        const state = result ? (result.hits?.[i] ? "is-hit" : "is-miss") : "";
        if (step === 1) {
          const f = work.fills[i];
          return (
            <button key={k} type="button" className={`df-gap ${f === null ? "" : "is-filled"} ${state}`} onClick={() => takeBack(i)} disabled={Boolean(result) || f === null} aria-label={f === null ? `Gap ${i + 1}` : `Gap ${i + 1}: ${work.bank[f]}. Tap to send it back.`}>
              {result && !result.hits?.[i] ? (
                <>
                  {f !== null && <s className="df-gap-was">{work.bank[f]}</s>}
                  {p.gap}
                </>
              ) : f === null ? (
                "\u00a0"
              ) : (
                work.bank[f]
              )}
            </button>
          );
        }
        return result ? (
          <span key={k} className={`df-gap is-filled ${state}`}>
            {!result.hits?.[i] && work.typed[i].trim() && <s className="df-gap-was">{work.typed[i].trim()}</s>}
            {p.gap}
          </span>
        ) : (
          <input
            key={k}
            ref={el => (inputs.current[i] = el)}
            className="df-gap-input"
            value={work.typed[i]}
            onChange={e => setTyped(i, e.target.value)}
            onFocus={() => (active.current = i)}
            style={{ width: `calc(${Math.max(4, p.gap.length)}ch + 1.4em)` }}
            aria-label={`Verb ${i + 1}`}
            lang="de"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            autoFocus={i === 0}
          />
        );
      })}
    </p>
  );

  return shell(
    <>
      {!result && stepRun >= STEP_UP_AFTER && step < 3 && (
        <div className="df-ladder-up">
          <span>
            {stepRun} right in a row. Ready for step {step + 1}: {STEPS[step].name.toLowerCase()}?
          </span>
          <button type="button" className="df-btn is-primary" onClick={() => setStep(step + 1)}>
            <ArrowUp size={15} aria-hidden="true" /> Step up
          </button>
        </div>
      )}
      <div className={`df-card df-q df-ladder ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`} key={`${item.id}:${step}:${stats.n}`}>
        <div className="df-q-tags">
          {unit && <LevelBadge level={unit.level} />}
          <span className="df-cue">Step {step} · {STEPS[step - 1].name}</span>
        </div>
        <p className="df-prompt is-en">{item.en}</p>

        {step < 3 && (
          <form onSubmit={checkGaps}>
            {sentence}
            {step === 1 && (
              <div className="df-bank" aria-label="Tiles">
                {work.bank.map((t, ti) => {
                  const used = work.fills.includes(ti);
                  return (
                    <button key={ti} type="button" className={`df-tile ${used ? "is-used" : ""}`} onClick={() => put(ti)} disabled={used || Boolean(result)}>
                      {t}
                    </button>
                  );
                })}
              </div>
            )}
            {!result && (
              <div className="df-row">
                <button type="submit" className="df-btn is-primary" disabled={!ready}>
                  Check {step === 2 && <kbd>↵</kbd>}
                </button>
                {step === 1 && (
                  <button type="button" className="df-btn is-ghost" onClick={() => setWork(w => ({ ...w, fills: w.fills.map(() => null) }))} disabled={work.fills.every(f => f === null)}>
                    <RotateCcw size={15} aria-hidden="true" /> Clear
                  </button>
                )}
                <button type="button" className="df-btn is-ghost" onClick={showMe}>Show me</button>
              </div>
            )}
          </form>
        )}

        {step === 3 && (
          <form className="df-type-form" onSubmit={checkWhole}>
            <input
              ref={firstInput}
              className="df-input"
              value={work.whole}
              onChange={e => setWork(w => ({ ...w, whole: e.target.value }))}
              placeholder="Write the whole sentence in German…"
              lang="de"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              readOnly={Boolean(result)}
              autoFocus
            />
            {!result && (
              <div className="df-row">
                <button type="submit" className="df-btn is-primary" disabled={!ready}>
                  Check <kbd>↵</kbd>
                </button>
                <button type="button" className="df-btn is-ghost" onClick={showMe}>Show me</button>
              </div>
            )}
          </form>
        )}
        {!result && step > 1 && <UmlautKeys inputRef={umlautRef} setValue={umlautSet} />}

        {result && (
          <Verdict grade={result.grade?.grade ?? (result.ok ? "right" : "wrong")} say={item.de} onNext={advance}>
            {step === 3 ? (
              <>
                <WordDiff words={wordMatch(result.grade.grade === "right" ? result.grade.target : work.whole, result.grade.target)} />
                {item.alts.length > 0 && <p className="df-muted">Also right: {item.alts.join(" · ")}</p>}
                {result.grade.note && <p className="df-note-line">{result.grade.note}</p>}
              </>
            ) : (
              <p className="df-answer-line" lang="de">
                <b>{item.de}</b>
              </p>
            )}
          </Verdict>
        )}
      </div>
    </>,
  );
}
