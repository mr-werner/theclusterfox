import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, Snail, Volume2 } from "lucide-react";

import { grade, wordMatch } from "../model/answers";
import { canSpeak, speak } from "../model/speech";
import { conjItem, dealer, numberItem, textPool } from "../model/tools";
import { usePrefs, useItems } from "../state/exercise";
import { toolItems } from "../model/items";
import { LevelBadge, Shell, UmlautKeys, Verdict, WordDiff } from "./ExerciseKit";
import { levelsBetween, useAdvance, useRun } from "../state/exercise";

const SKILL = { write: "write", listen: "listen", conj: "verb", numbers: "listen" };

function makeSource(mode, level, off) {
  if (mode === "conj") return () => conjItem(level, Math.random, off);
  if (mode === "numbers") return () => numberItem();
  return dealer(textPool(level, off));
}

/** Strip a pronoun the learner typed in front of a verb form. */
const dropPronoun = (typed, person) => {
  const p = person.replace(/\s*\(.*\)$/, "").toLowerCase();
  const t = typed.trim();
  return t.toLowerCase().startsWith(`${p} `) ? t.slice(p.length + 1) : t;
};

function gradeNumber(typed, item) {
  const t = typed.replace(/€|euro/gi, "").replace(/\s+/g, "").replace(".", ",").replace(/^(\d+),00$/, "$1");
  if (t === item.answer) return "right";
  if (typed.trim().toLowerCase().replace(/\s+/g, "") === item.words.toLowerCase().replace(/\s+/g, "")) return "right";
  return "wrong";
}

/**
 * Typed answers: write (English → German), listen (dictation), conj
 * (type the verb form) and numbers (hear a number, write the digits).
 */
export default function TypeIt({ tool, mode, initialLevel, onAnswer, onExit }) {
  const { prefs } = usePrefs();
  const [level, setLevel] = useState(initialLevel ?? null);
  const { off } = useItems();
  const source = useMemo(() => makeSource(mode, level, off), [mode, level, off]);
  const items = useMemo(() => (mode === "numbers" ? null : toolItems(tool, level)), [tool, mode, level]);
  const [item, setItem] = useState(() => source());
  const [value, setValue] = useState("");
  const [result, setResult] = useState(null);
  const [showEn, setShowEn] = useState(false);
  const [stats, record] = useRun(onAnswer);
  const input = useRef(null);
  const listening = mode === "listen" || mode === "numbers";

  const load = useCallback(it => {
    setItem(it);
    setValue("");
    setResult(null);
    setShowEn(false);
    requestAnimationFrame(() => input.current?.focus());
  }, []);
  const advance = useCallback(() => load(source()), [load, source]);
  const changeLevel = l => {
    setLevel(l);
    load(makeSource(mode, l, off)());
  };

  // Dictation and numbers play as soon as the item appears.
  useEffect(() => {
    if (listening && item) speak(item.say ?? item.de, mode === "numbers" ? 0.9 : 0.92);
  }, [item, listening, mode]);

  useAdvance(advance, { answered: Boolean(result), ok: result?.grade === "right", delay: 500 });

  const levels = mode === "numbers" ? null : levelsBetween(tool.min, tool.max);
  if (!item) {
    return (
      <Shell title={tool.name} subtitle={tool.blurb} level={level} levels={levels} onLevel={changeLevel} stats={stats} onExit={onExit} items={items} itemsTitle={`Everything in ${tool.name}`}>
        <p className="df-muted">Everything here is turned off. Tick some items in the full list below, then press Next.</p>
        <button type="button" className="df-btn is-primary" onClick={advance}>Next</button>
      </Shell>
    );
  }

  const show = {
    write: { prompt: item.en, answer: item.de },
    listen: { prompt: "Dictation", gloss: item.en, answer: item.de, say: item.de },
    conj: { prompt: `${item.person} ___ (${item.verb?.inf}, ${item.tense?.name})`, answer: item.answer, why: item.table },
    numbers: { prompt: "Numbers by ear", answer: item.answer, gloss: item.words, say: item.say },
  }[mode];

  const submit = e => {
    e.preventDefault();
    if (result || !value.trim()) return;
    let r;
    if (mode === "numbers") r = { grade: gradeNumber(value, item), target: item.answer, note: "" };
    else if (mode === "conj") r = grade(dropPronoun(value, item.person), item.answer);
    else r = grade(value, item.de, item.alts);
    const ok = r.grade !== "wrong";
    setResult(r);
    record({ key: `${mode}:${item.id}`, item: item.item, kind: mode, skill: SKILL[mode], tool: tool.id, level: item.level, show: { ...show, picked: value.trim() } }, ok);
    if (prefs.speak && mode === "write") speak(item.de);
  };

  const giveUp = () => {
    if (result) return;
    setResult({ grade: "wrong", target: mode === "numbers" || mode === "conj" ? item.answer : item.de, note: "" });
    record({ key: `${mode}:${item.id}`, item: item.item, kind: mode, skill: SKILL[mode], tool: tool.id, level: item.level, show }, false);
  };

  const placeholder = { write: "Type the German…", listen: "Type what you hear…", conj: "Type the verb form…", numbers: "Type the number, e.g. 47 or 3,50" }[mode];

  return (
    <Shell title={tool.name} subtitle={tool.blurb} level={level} levels={levels} onLevel={changeLevel} stats={stats} onExit={onExit} items={items} itemsTitle={`Everything in ${tool.name}`}>
      <div className={`df-card df-q df-type ${result ? (result.grade === "wrong" ? "is-wrong" : "is-right") : ""}`} key={item.id + stats.n}>
        <div className="df-q-tags">
          {item.level && <LevelBadge level={item.level} />}
          {mode === "conj" && <span className="df-cue">{item.tense.name}</span>}
          {item.source && mode === "write" && <span className="df-cue">{item.source}</span>}
          {mode === "numbers" && item.hint && <span className="df-cue">{item.hint}</span>}
        </div>

        {mode === "write" && <p className="df-prompt is-en">{item.en}</p>}
        {mode === "conj" && (
          <p className="df-prompt">
            {item.person} <span className="df-blank">{result ? item.answer : "   "}</span>
            <small className="df-prompt-sub">
              {item.verb.inf} · {item.verb.en}
            </small>
          </p>
        )}
        {listening && (
          <div className="df-listen">
            <button type="button" className="df-play" onClick={() => speak(item.say ?? item.de, 0.92)} disabled={!canSpeak()}>
              <Volume2 size={26} aria-hidden="true" />
              <span>Play</span>
            </button>
            <button type="button" className="df-btn is-ghost" onClick={() => speak(item.say ?? item.de, 0.6)} disabled={!canSpeak()}>
              <Snail size={16} aria-hidden="true" /> Slowly
            </button>
            {mode === "listen" && (
              <button type="button" className="df-btn is-ghost" onClick={() => setShowEn(true)} disabled={showEn}>
                <Eye size={16} aria-hidden="true" /> {showEn ? item.en : "English hint"}
              </button>
            )}
            {!canSpeak() && <p className="df-muted">This browser has no voice to read German aloud.</p>}
          </div>
        )}

        <form className="df-type-form" onSubmit={submit}>
          <input
            ref={input}
            className="df-input"
            value={value}
            onChange={e => setValue(e.target.value)}
            placeholder={placeholder}
            lang="de"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            inputMode={mode === "numbers" ? "decimal" : "text"}
            readOnly={Boolean(result)}
            autoFocus
          />
          {!result && (
            <div className="df-row">
              <button type="submit" className="df-btn is-primary" disabled={!value.trim()}>
                Check <kbd>↵</kbd>
              </button>
              <button type="button" className="df-btn is-ghost" onClick={giveUp}>
                Show me
              </button>
            </div>
          )}
        </form>
        {!result && mode !== "numbers" && <UmlautKeys inputRef={input} setValue={setValue} />}

        {result && (
          <Verdict grade={result.grade} say={mode === "conj" ? `${item.person.replace(/\s*\(.*\)$/, "")} ${item.answer}` : item.say ?? item.de} onNext={advance}>
            {mode === "numbers" ? (
              <p className="df-answer-line">
                <b>{item.answer}</b> <span lang="de">= {item.words}</span>
              </p>
            ) : mode === "conj" ? (
              <>
                <p className="df-answer-line" lang="de">
                  <b>
                    {item.person.replace(/\s*\(.*\)$/, "")} {item.answer}
                  </b>
                </p>
                <p className="df-muted" lang="de">{item.table}</p>
              </>
            ) : (
              <>
                <WordDiff words={wordMatch(result.grade === "right" ? result.target : value, result.target)} />
                {mode === "listen" && <p className="df-muted">{item.en}</p>}
                {mode === "write" && item.alts?.length > 0 && <p className="df-muted">Also right: {item.alts.join(" · ")}</p>}
              </>
            )}
            {result.note && <p className="df-note-line">{result.note}</p>}
          </Verdict>
        )}
      </div>
    </Shell>
  );
}
