// Fehler: every question the learner got wrong, across the whole app, with
// the right answer, what they put and why. Practice runs them again; a
// question leaves the list after CLEAR_AFTER right answers in a row.

import { useCallback, useMemo, useState } from "react";
import { ArrowRight, Check, CircleX, Eye, Play, Trash2, Volume2, X } from "lucide-react";

import { toolsById } from "../model/tools";
import { themeById } from "../model/themes";
import { unitsById } from "../data/path";
import { shuffle } from "../model/drills";
import { speak } from "../model/speech";
import { CLEAR_AFTER } from "../state/deutschStore";
import { useAdvance, usePrefs } from "../state/exercise";
import { LevelBadge, Verdict } from "./ExerciseKit";

/** Where a miss came from: a name to group by and a way back to it. */
function sourceOf(m) {
  const t = m.tool ?? "";
  if (t.startsWith("cards:")) {
    const theme = themeById.get(t.slice(6));
    return { id: t, name: theme ? `Flashcards: ${theme.en}` : "Flashcards", theme: theme?.id };
  }
  const tool = toolsById.get(t);
  if (tool?.type === "unit") return { id: t, name: `Path: ${tool.name}`, unit: tool.unitId };
  if (tool) return { id: t, name: tool.name, tool: tool.id };
  const unitId = (m.item ?? "").match(/^(?:q|ph):([^:]+):/)?.[1];
  const unit = unitId && unitsById.get(unitId);
  if (unit) return { id: `unit:${unit.id}`, name: `Path: ${unit.title}`, unit: unit.id };
  return { id: "other", name: "Practice" };
}

function Question({ q }) {
  if (q.before !== undefined || q.after !== undefined) {
    return (
      <p className="df-miss-q" lang="de">
        {q.before}
        <span className="df-blank">___</span>
        {q.after}
      </p>
    );
  }
  return <p className="df-miss-q">{q.prompt ?? "?"}</p>;
}

const canChoose = q => Array.isArray(q.choices) && q.choices.length >= 2 && q.choices.includes(q.answer);

/** Runs the missed questions again until they're cleared or the learner stops. */
function Review({ keys, store, today, onExit }) {
  const { prefs } = usePrefs();
  const missed = store.data.missed;
  const [order, setOrder] = useState(() => shuffle(keys));
  const [pos, setPos] = useState(0);
  // The question on screen, kept as it was even if answering clears it from the list.
  const load = k => ({ key: k, entry: k ? missed[k] ?? null : null, choices: shuffle(missed[k]?.q.choices ?? []) });
  const [cur, setCur] = useState(() => load(order[0]));
  const [picked, setPicked] = useState(null);
  const [shown, setShown] = useState(false);
  const [stats, setStats] = useState({ n: 0, ok: 0 });

  const { key, entry, choices } = cur;
  const q = entry?.q ?? {};
  const mc = canChoose(q);
  const answered = picked !== null;
  const ok = answered && picked === q.answer;

  const next = useCallback(() => {
    let i = order.findIndex((k, j) => j > pos && missed[k]);
    let list = order;
    if (i < 0) {
      list = shuffle(keys.filter(k => missed[k]));
      // Don't ask the same question twice in a row when there's another.
      if (list.length > 1 && list[0] === key) list.push(list.shift());
      setOrder(list);
      i = 0;
    }
    setPos(i);
    setCur(load(list[i]));
    setPicked(null);
    setShown(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, pos, missed, keys, key]);

  useAdvance(next, { answered, ok, delay: 450 });

  const answer = (choice, right) => {
    if (answered || !entry) return;
    setPicked(choice);
    setShown(true);
    setStats(s => ({ n: s.n + 1, ok: s.ok + (right ? 1 : 0) }));
    store.answer({ ...q, key, tool: entry.tool ?? undefined, item: entry.item ?? undefined, picked: mc ? choice : q.picked }, right, today);
    if (prefs.speak && q.say) speak(q.say);
  };

  if (!entry) {
    return (
      <section className="df-quiz df-result">
        <p className="df-eyebrow">Fehler · practice</p>
        <div className="df-score is-pass">
          <strong>{stats.ok}</strong>
          <span>/ {stats.n}</span>
        </div>
        <h2>Alles erledigt! Nothing left on the list.</h2>
        <button type="button" className="df-btn is-primary" onClick={onExit}>Done</button>
      </section>
    );
  }

  const left = keys.filter(k => missed[k]).length;
  return (
    <section className="df-quiz">
      <header className="df-quiz-head">
        <div>
          <p className="df-eyebrow">Fehler · practice</p>
          <p className="df-muted">
            {left} left · right {CLEAR_AFTER}× in a row clears one
          </p>
        </div>
        <div className="df-quiz-stats">
          <span className="df-count">{stats.n} done</span>
          <span className="df-count">{stats.n ? Math.round((stats.ok / stats.n) * 100) : 0}%</span>
          <button type="button" className="df-icon-btn" onClick={onExit} aria-label="Stop">
            <X size={18} />
          </button>
        </div>
      </header>
      <div className={`df-card df-q ${!answered ? "" : ok ? "is-right" : "is-wrong"}`} key={`${key}:${stats.n}`}>
        <div className="df-q-tags">
          {q.level && <LevelBadge level={q.level} />}
          {q.cue && <span className="df-cue">{q.cue}</span>}
          <span className="df-cue">{sourceOf(entry).name}</span>
        </div>
        {q.before !== undefined || q.after !== undefined ? (
          <p className="df-sentence" lang="de">
            {q.before}
            <span className={`df-blank ${answered ? "is-filled" : ""}`}>{answered ? (q.kind === "adj" ? q.answer.slice(1) : q.answer) : "   "}</span>
            {q.after}
          </p>
        ) : (
          <p className="df-prompt">{q.prompt ?? "?"}</p>
        )}
        {q.gloss && <p className="df-gloss">{q.gloss}</p>}
        {!mc && q.say && (q.kind === "listen" || q.kind === "numbers") && (
          <button type="button" className="df-btn is-ghost" onClick={() => speak(q.say, 0.92)}>
            <Volume2 size={16} aria-hidden="true" /> Play
          </button>
        )}

        {mc ? (
          <div className={`df-choices ${choices.length > 4 ? "is-many" : ""} ${choices.some(c => c.length > 18) ? "is-long" : ""}`}>
            {choices.map((c, i) => {
              const state = !answered ? "" : c === q.answer ? "is-answer" : c === picked ? "is-picked" : "is-dim";
              return (
                <button key={c} type="button" className={`df-choice ${state}`} onClick={() => answer(c, c === q.answer)} disabled={answered}>
                  <kbd>{i + 1}</kbd>
                  {c}
                  {state === "is-answer" && <Check size={16} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        ) : !shown ? (
          <div className="df-row">
            <p className="df-muted">Say or write the answer to yourself, then check.</p>
            <button type="button" className="df-btn is-primary" onClick={() => setShown(true)}>
              <Eye size={16} aria-hidden="true" /> Show the answer
            </button>
          </div>
        ) : (
          !answered && (
            <div className="df-why">
              <p className="df-answer-line" lang="de">
                <b>{q.answer}</b>
              </p>
              {q.why && <p className="df-muted">{q.why}</p>}
              <div className="df-row">
                <button type="button" className="df-btn is-primary" onClick={() => answer("✓", true)}>
                  <Check size={16} aria-hidden="true" /> I had it
                </button>
                <button type="button" className="df-btn" onClick={() => answer("✗", false)}>
                  <X size={16} aria-hidden="true" /> Not yet
                </button>
              </div>
            </div>
          )
        )}

        {answered && (
          <Verdict grade={ok || (!mc && picked === "✓") ? "right" : "wrong"} say={q.say} onNext={next}>
            {!mc && (
              <p className="df-answer-line" lang="de">
                <b>{q.answer}</b>
              </p>
            )}
            {q.why && mc && <p>{q.why}</p>}
          </Verdict>
        )}
      </div>
    </section>
  );
}

export default function MissedTab({ store, today, onTool, onUnit, onTheme }) {
  const missed = store.data.missed;
  const [source, setSource] = useState("all");
  const [sort, setSort] = useState("recent");
  const [running, setRunning] = useState(null);

  const all = useMemo(() => Object.entries(missed).map(([key, m]) => ({ key, m, src: sourceOf(m) })), [missed]);
  const sources = useMemo(() => {
    const out = new Map();
    for (const e of all) out.set(e.src.id, { ...e.src, n: (out.get(e.src.id)?.n ?? 0) + 1 });
    return [...out.values()].sort((a, b) => b.n - a.n);
  }, [all]);
  const list = all
    .filter(e => source === "all" || e.src.id === source)
    .sort((a, b) => (sort === "most" ? b.m.n - a.m.n || b.m.d.localeCompare(a.m.d) : b.m.d.localeCompare(a.m.d) || b.m.n - a.m.n));

  if (running) return <Review keys={running} store={store} today={today} onExit={() => setRunning(null)} />;

  const open = src => {
    if (src.tool) onTool(src.tool, null);
    else if (src.unit) onUnit(src.unit);
    else if (src.theme) onTheme(src.theme);
  };

  return (
    <div className="df-missed">
      <header className="df-path-head">
        <h2>
          Fehler <span>the questions you got wrong</span>
        </h2>
        <p className="df-muted">
          Every wrong answer from the path, Üben, the case gym, topics and flashcards lands here with the right answer and why. Get a question right {CLEAR_AFTER} times in a row, here or anywhere else, and it leaves the list.
        </p>
      </header>

      {all.length === 0 ? (
        <section className="df-card df-missed-empty">
          <Check size={22} aria-hidden="true" />
          <p>Nothing here yet. When you get a question wrong it shows up here so you can practice it.</p>
        </section>
      ) : (
        <>
          <div className="df-missed-bar">
            <button type="button" className="df-btn is-primary" onClick={() => setRunning(list.map(e => e.key))}>
              <Play size={16} aria-hidden="true" /> Practice {source === "all" ? "all" : "these"} {list.length}
            </button>
            <div className="df-chips" role="group" aria-label="Sort">
              <button type="button" aria-pressed={sort === "recent"} onClick={() => setSort("recent")}>Newest</button>
              <button type="button" aria-pressed={sort === "most"} onClick={() => setSort("most")}>Most missed</button>
            </div>
            <button
              type="button"
              className="df-btn is-ghost is-small"
              onClick={() => {
                if (window.confirm(source === "all" ? "Clear the whole missed list?" : `Clear the ${list.length} missed questions shown?`)) store.forget(source === "all" ? null : list.map(e => e.key));
              }}
            >
              <Trash2 size={14} aria-hidden="true" /> Clear {source === "all" ? "list" : "these"}
            </button>
          </div>
          {sources.length > 1 && (
            <div className="df-chips df-group-chips" role="group" aria-label="Where from">
              <button type="button" aria-pressed={source === "all"} onClick={() => setSource("all")}>
                Everywhere <small>{all.length}</small>
              </button>
              {sources.map(s => (
                <button key={s.id} type="button" aria-pressed={source === s.id} onClick={() => setSource(s.id)}>
                  {s.name} <small>{s.n}</small>
                </button>
              ))}
            </div>
          )}

          <ul className="df-missed-list">
            {list.map(({ key, m, src }) => (
              <li key={key} className="df-card">
                <div className="df-q-tags">
                  {m.q.level && <LevelBadge level={m.q.level} />}
                  <span className="df-cue">{src.name}</span>
                  <span className="df-missed-count" title="Times missed">
                    <CircleX size={13} aria-hidden="true" /> {m.n}×
                  </span>
                  {m.ok > 0 && <span className="df-cue is-good">{m.ok} of {CLEAR_AFTER} right</span>}
                  <small className="df-muted">{m.d}</small>
                </div>
                <Question q={m.q} />
                {m.q.gloss && <p className="df-gloss">{m.q.gloss}</p>}
                <p className="df-answer-line" lang="de">
                  {m.q.say && (
                    <button type="button" className="df-say" onClick={() => speak(m.q.say)} aria-label="Listen">
                      <Volume2 size={15} aria-hidden="true" />
                    </button>
                  )}
                  <b>{m.q.answer}</b>
                  {m.q.picked && m.q.picked !== "✗" && m.q.picked !== m.q.answer && (
                    <span className="df-muted">
                      {" "}
                      · you put <s>{m.q.picked}</s>
                    </span>
                  )}
                </p>
                {m.q.why && <p className="df-miss-why">{m.q.why}</p>}
                <div className="df-row">
                  <button type="button" className="df-btn is-small" onClick={() => setRunning([key])}>
                    <Play size={14} aria-hidden="true" /> Try it
                  </button>
                  {(src.tool || src.unit || src.theme) && (
                    <button type="button" className="df-btn is-small is-ghost" onClick={() => open(src)}>
                      Open exercise <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  )}
                  <button type="button" className="df-btn is-small is-ghost" onClick={() => store.forget([key])}>
                    <X size={14} aria-hidden="true" /> Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
