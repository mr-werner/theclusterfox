import { useMemo, useState } from "react";
import { ArrowLeft, Check, CircleX, ClipboardCheck, Dumbbell, Footprints, Volume2 } from "lucide-react";

import { LEVELS, unitsById, unitsByLevel, PASS_SCORE, CHECK_LENGTH } from "../data/path";
import { newCycle, unitCheck, unitPractice } from "../model/drills";
import { unitItems } from "../model/items";
import { useItems } from "../state/exercise";
import ItemPicker from "./ItemPicker";
import { speak } from "../model/speech";
import Quiz from "./Quiz";
import VerbLadder from "./VerbLadder";
import { ladderToolFor } from "../model/tools";

function Say({ text }) {
  return (
    <button type="button" className="df-say" onClick={() => speak(text)} aria-label={`Listen: ${text}`}>
      <Volume2 size={15} aria-hidden="true" />
    </button>
  );
}

function UnitView({ unit, store, today, onBack, onMissed }) {
  const { data } = store;
  const { off, missed, star } = useItems();
  const items = useMemo(() => unitItems(unit), [unit]);
  const missedHere = useMemo(() => {
    const ids = new Set(items.map(i => i.id));
    const tool = `unit:${unit.id}`;
    return Object.values(missed).filter(m => m.tool === tool || (m.item && ids.has(m.item))).length;
  }, [items, missed, unit.id]);

  const [mode, setMode] = useState(null);
  const [checkItems, setCheckItems] = useState(null);
  const result = data.units[unit.id];
  const index = unitsByLevel[unit.level].indexOf(unit) + 1;

  const cycle = useMemo(() => newCycle(), [unit.id, mode]); // eslint-disable-line react-hooks/exhaustive-deps
  const makePractice = useMemo(() => {
    return () => {
      const q = unitPractice(unit, Math.random, data.words, off, { cycle, star });
      return q && { ...q, tool: `unit:${unit.id}` };
    };
    // A new practice set per unit; words weights are read once per start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit.id, mode, off, star, cycle]);
  const picker = <ItemPicker items={items} title="Everything this unit practices" />;

  if (mode === "check" && checkItems) {
    return (
      <Quiz
        items={checkItems}
        title={`${unit.level} · Unit check`}
        level={unit.level}
        subtitle={unit.title}
       
        passScore={Math.ceil(checkItems.length * (PASS_SCORE / CHECK_LENGTH))}
        onAnswer={(q, ok) => store.answer(q, ok, today)}
        onDone={(score, total) => store.finishUnit(unit.id, score, total, today)}
        onExit={() => setMode(null)}
      />
    );
  }
  const ladder = ladderToolFor(unit.id);
  if (mode === "ladder" && ladder) {
    return <VerbLadder tool={ladder} onAnswer={(q, ok) => store.answer({ ...q, tool: ladder.id }, ok, today)} onExit={() => setMode(null)} />;
  }
  if (mode === "practice") {
    return (
      <>
        <Quiz make={makePractice} level={unit.level} title={`${unit.level} · Practice`} subtitle={unit.title} onAnswer={(q, ok) => store.answer(q, ok, today)} onExit={() => setMode(null)} />
        {picker}
      </>
    );
  }

  return (
    <article className="df-unit">
      <button type="button" className="df-back" onClick={onBack}>
        <ArrowLeft size={16} aria-hidden="true" /> {unit.level} units
      </button>
      <header className="df-unit-head">
        <p className="df-eyebrow">
          {unit.level} · Unit {index}
          {result?.passed && (
            <span className="df-passed">
              <Check size={13} aria-hidden="true" /> Passed · best {result.best}%
            </span>
          )}
        </p>
        <h2>{unit.title}</h2>
        <p className="df-lede">{unit.goal}</p>
        <div className="df-row">
          <button
            type="button"
            className="df-btn is-primary"
            onClick={() => {
              setCheckItems(unitCheck(unit.id, Math.random, data.words));
              setMode("check");
            }}
          >
            <ClipboardCheck size={16} aria-hidden="true" /> Take the check ({CHECK_LENGTH} questions)
          </button>
          <button type="button" className="df-btn" onClick={() => setMode("practice")}>
            <Dumbbell size={16} aria-hidden="true" /> Endless practice
          </button>
          {ladder && (
            <button type="button" className="df-btn" onClick={() => setMode("ladder")} title="See the English, write the German: word bank, then type the verbs, then the whole sentence">
              <Footprints size={16} aria-hidden="true" /> Build sentences (3 steps)
            </button>
          )}
          {missedHere > 0 && (
            <button type="button" className="df-btn is-ghost" onClick={onMissed}>
              <CircleX size={16} aria-hidden="true" /> {missedHere} missed here
            </button>
          )}
        </div>
        {picker}
      </header>

      <section className="df-notes">
        {unit.notes.map(n => (
          <div key={n.h} className="df-note">
            <h3>{n.h}</h3>
            <p>{n.t}</p>
            {n.ex.length > 0 && (
              <ul className="df-examples">
                {n.ex.map(([de, en]) => (
                  <li key={de}>
                    <Say text={de.replace(/\s*\(.*?\)/g, "")} />
                    <span>
                      <b lang="de">{de}</b>
                      {en && <small>{en}</small>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>

      <section className="df-card df-phrases">
        <h3>Phrases to steal</h3>
        <ul>
          {unit.phrases.map(([de, en]) => (
            <li key={de}>
              <Say text={de} />
              <span>
                <b lang="de">{de}</b>
                <small>{en}</small>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}

export default function PathTab({ store, today, level, unitId, onOpenLevel, onOpenUnit, onMissed }) {
  const { data } = store;
  const unit = unitId ? unitsById.get(unitId) : null;
  if (unit) return <UnitView key={unit.id} unit={unit} store={store} today={today} onBack={() => onOpenLevel(unit.level)} onMissed={onMissed} />;

  const units = unitsByLevel[level];
  const info = LEVELS.find(l => l.id === level);
  const firstOpen = units.find(u => !data.units[u.id]?.passed);

  return (
    <div className="df-path">
      <nav className="df-level-tabs" aria-label="Levels">
        {LEVELS.map(l => {
          const us = unitsByLevel[l.id];
          const passed = us.filter(u => data.units[u.id]?.passed).length;
          return (
            <button key={l.id} type="button" aria-current={l.id === level ? "page" : undefined} onClick={() => onOpenLevel(l.id)}>
              <b>{l.id}</b>
              <small>
                {passed}/{us.length}
              </small>
              <i style={{ width: `${(passed / us.length) * 100}%` }} aria-hidden="true" />
            </button>
          );
        })}
      </nav>
      <header className="df-path-head">
        <h2>
          {info.id} <span>{info.title}</span>
        </h2>
        <p className="df-muted">{info.blurb}</p>
      </header>
      <ol className="df-units">
        {units.map((u, i) => {
          const r = data.units[u.id];
          const state = r?.passed ? "is-passed" : u === firstOpen ? "is-next" : r?.tries ? "is-tried" : "";
          return (
            <li key={u.id} className={state}>
              <button type="button" onClick={() => onOpenUnit(u.id)}>
                <span className="df-unit-num">{r?.passed ? <Check size={18} aria-hidden="true" /> : i + 1}</span>
                <span className="df-unit-body">
                  <b>{u.title}</b>
                  <small>{u.goal}</small>
                </span>
                <span className="df-unit-meta">{r?.passed ? `${r.best}%` : r?.tries ? `best ${r.best}%` : u === firstOpen ? "Up next" : ""}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="df-credit">
        The path follows the CEFR levels A1 to C1, the same ground as courses like{" "}
        <a href="https://learngerman.dw.com/de/deutsch-lernen/s-9095" target="_blank" rel="noreferrer">
          DW Learn German
        </a>
        , rewritten here as short notes and generated practice.
      </p>
    </div>
  );
}
