import { useMemo, useState } from "react";
import { ArrowLeft, Footprints, Search } from "lucide-react";

import { LEVELS } from "../data/path";
import { GROUPS, TOOLS, ladderToolFor, quizMaker, toolCovers, toolsById } from "../model/tools";
import { accuracy } from "../state/deutschStore";
import { LevelBadge } from "./ExerciseKit";
import { levelsBetween, useItems } from "../state/exercise";
import { toolItems } from "../model/items";
import { newCycle } from "../model/drills";
import ItemPicker from "./ItemPicker";
import Quiz from "./Quiz";
import SentenceBuilder from "./SentenceBuilder";
import TypeIt from "./TypeIt";
import SpeakIt from "./SpeakIt";
import ReadText from "./ReadText";
import VerbLadder from "./VerbLadder";

function QuizTool({ tool, initialLevel, store, onAnswer, onExit }) {
  const [level, setLevel] = useState(tool.type === "unit" ? tool.min : initialLevel);
  const { off, star } = useItems();
  const cycle = useMemo(() => newCycle(), [tool, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const make = useMemo(() => quizMaker(tool, level, store.data.words, Math.random, off, { cycle, star }), [tool, level, off, star, cycle]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = useMemo(() => toolItems(tool, tool.type === "unit" ? null : level), [tool, level]);
  const levels = tool.type === "unit" ? null : levelsBetween(tool.min, tool.max);
  return (
    <>
      {levels && levels.length > 1 && (
        <div className="df-chips df-level-chips df-level-chips-top" role="group" aria-label="Level">
          <button type="button" aria-pressed={!level} onClick={() => setLevel(null)}>All levels</button>
          {levels.map(l => (
            <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>
          ))}
        </div>
      )}
      <Quiz
        key={level ?? "all"}
        make={make}
        title={tool.name}
        subtitle={tool.fromPath ? `${tool.min} · from the path` : level ? `Words and forms up to ${level}` : tool.blurb}
        level={level ?? undefined}
        onAnswer={onAnswer}
        onExit={onExit}
      />
      <ItemPicker items={items} title={`Everything in ${tool.name}${level && tool.type !== "unit" ? ` up to ${level}` : ""}`} noun={tool.drill?.kind === "gender" ? "words" : "items"} />
    </>
  );
}

/** Points from a unit's quiz to its three-step sentence practice. */
export function LadderCallout({ onOpen }) {
  return (
    <div className="df-card df-ladder-callout">
      <Footprints size={20} aria-hidden="true" />
      <p>
        <b>Satzleiter: build the sentences yourself.</b>
        <small>See the English, write the German in three steps: word bank, type the verbs, then the whole sentence.</small>
      </p>
      <button type="button" className="df-btn is-primary" onClick={onOpen}>
        Start step 1
      </button>
    </div>
  );
}

/** Runs one tool. */
export function ToolRunner({ toolId, level, store, today, onExit }) {
  const tool = toolsById.get(toolId);
  if (!tool) return null;
  const onAnswer = (q, ok) => store.answer({ ...q, tool: tool.id }, ok, today);
  const start = level && toolCovers(tool, level) ? level : null;
  const props = { tool, initialLevel: start, onAnswer, onExit };
  if (tool.type === "order") return <SentenceBuilder {...props} />;
  if (tool.type === "write") return <TypeIt {...props} mode="write" />;
  if (tool.type === "listen") return <TypeIt {...props} mode="listen" />;
  if (tool.type === "conj") return <TypeIt {...props} mode="conj" />;
  if (tool.type === "numbers") return <TypeIt {...props} mode="numbers" />;
  if (tool.type === "speak") return <SpeakIt {...props} mode={tool.mode} />;
  if (tool.type === "read") return <ReadText {...props} />;
  if (tool.type === "ladder") return <VerbLadder {...props} />;
  return <QuizTool {...props} store={store} />;
}

/** Every exercise in one list, filterable by level and skill. */
export default function ExercisesTab({ store, today, toolId, level, onOpen, onLevel }) {
  const { data } = store;
  const [group, setGroup] = useState(null);
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter(t => toolCovers(t, level) && (!group || t.group === group) && (!q || `${t.name} ${t.blurb}`.toLowerCase().includes(q)));
  }, [level, group, query]);

  if (toolId) {
    const open = toolsById.get(toolId);
    const ladder = open?.type === "unit" ? ladderToolFor(open.unitId) : null;
    return (
      <div className="df-tool">
        {open?.type !== "read" && (
          <button type="button" className="df-back" onClick={() => onOpen(null)}>
            <ArrowLeft size={16} aria-hidden="true" /> All exercises
          </button>
        )}
        {ladder && <LadderCallout onOpen={() => onOpen(ladder.id)} />}
        <ToolRunner key={toolId} toolId={toolId} level={level} store={store} today={today} onExit={() => onOpen(null)} />
      </div>
    );
  }

  const byGroup = GROUPS.map(g => ({ ...g, tools: shown.filter(t => t.group === g.id) })).filter(g => g.tools.length);

  return (
    <div className="df-ex">
      <header className="df-path-head">
        <h2>
          Üben <span>every exercise in one place</span>
        </h2>
        <p className="df-muted">
          {TOOLS.length} tools: the practice from every path unit plus word order, writing, listening, speaking and reading. Pick a level to see only what fits it; each tool shows the level it trains.
        </p>
      </header>

      <div className="df-ex-filters">
        <div className="df-chips" role="group" aria-label="Level">
          <button type="button" aria-pressed={!level} onClick={() => onLevel(null)}>All levels</button>
          {LEVELS.map(l => (
            <button key={l.id} type="button" aria-pressed={level === l.id} onClick={() => onLevel(l.id)}>
              {l.id}
            </button>
          ))}
        </div>
        <label className="df-search is-small">
          <Search size={16} aria-hidden="true" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Find an exercise…" aria-label="Find an exercise" />
        </label>
      </div>
      <div className="df-chips df-group-chips" role="group" aria-label="Skill">
        <button type="button" aria-pressed={!group} onClick={() => setGroup(null)}>Everything</button>
        {GROUPS.map(g => (
          <button key={g.id} type="button" aria-pressed={group === g.id} onClick={() => setGroup(group === g.id ? null : g.id)}>
            {g.name}
          </button>
        ))}
      </div>

      {byGroup.length === 0 && <p className="df-muted">Nothing matches. Try another level or clear the search.</p>}
      {byGroup.map(g => (
        <section key={g.id} className="df-ex-group">
          <h3>
            {g.name} <small>{g.tools.length}</small>
          </h3>
          <ul className="df-ex-list">
            {g.tools.map(t => {
              const s = data.tools?.[t.id];
              const acc = accuracy(s);
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => onOpen(t.id)}>
                    <LevelBadge level={level && t.min !== t.max ? level : undefined} min={t.min} max={t.max} />
                    <span className="df-ex-body">
                      <b>{t.name}</b>
                      <small>{t.blurb}</small>
                    </span>
                    <span className="df-ex-meta">
                      {t.fromPath && <em>Pfad</em>}
                      {s?.n ? (
                        <small>
                          {s.n} done · {Math.round(acc * 100)}%
                        </small>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
