import { useCallback, useMemo, useState } from "react";
import { Lightbulb, RotateCcw, Volume2 } from "lucide-react";

import { RULES } from "../data/sentences";
import { loose } from "../model/answers";
import { shuffle } from "../model/drills";
import { dealer, orderPool } from "../model/tools";
import { speak } from "../model/speech";
import { usePrefs, useItems } from "../state/exercise";
import { toolItems } from "../model/items";
import { LevelBadge, Shell, Verdict } from "./ExerciseKit";
import { levelsBetween, useAdvance, useRun } from "../state/exercise";

const show = t => t.replace(/_/g, " ");
// The first tile is shown in lower case so its capital doesn't give it away.
const tileText = (t, i) => (i === 0 ? show(t).charAt(0).toLowerCase() + show(t).slice(1) : show(t));

const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

function deal(s) {
  const idx = s.tiles.map((_, i) => i);
  let order = shuffle(idx);
  for (let n = 0; n < 6 && order.every((v, i) => v === i); n++) order = shuffle(idx);
  return order;
}

/** Satzbau: put the tiles in order. */
export default function SentenceBuilder({ tool, initialLevel, onAnswer, onExit }) {
  const { prefs } = usePrefs();
  const [level, setLevel] = useState(initialLevel ?? null);
  const { off } = useItems();
  const next = useMemo(() => dealer(orderPool(level, off)), [level, off]);
  const items = useMemo(() => toolItems(tool, level), [tool, level]);
  const [item, setItem] = useState(() => next());
  const [bank, setBank] = useState(() => (item ? deal(item) : []));
  const [placed, setPlaced] = useState([]);
  const [result, setResult] = useState(null);
  const [hint, setHint] = useState(false);
  const [stats, record] = useRun(onAnswer);

  const load = useCallback(
    s => {
      setItem(s);
      setBank(s ? deal(s) : []);
      setPlaced([]);
      setResult(null);
      setHint(false);
    },
    [],
  );
  const advance = useCallback(() => load(next()), [load, next]);
  const changeLevel = l => {
    setLevel(l);
    load(dealer(orderPool(l, off))());
  };

  useAdvance(advance, { answered: Boolean(result), ok: result?.ok, delay: 650 });

  if (!item) {
    return (
      <Shell title={tool.name} level={level} levels={levelsBetween(tool.min, tool.max)} onLevel={changeLevel} stats={stats} onExit={onExit} items={items} itemsTitle={`Everything in ${tool.name}`}>
        <p className="df-muted">Every sentence here is turned off. Tick some in the full list below, then press Next.</p>
        <button type="button" className="df-btn is-primary" onClick={advance}>Next</button>
      </Shell>
    );
  }
  const rule = RULES[item.rule];
  const built = placed.map(i => item.tiles[i]);
  const full = placed.length === item.tiles.length;

  const check = () => {
    if (!full || result) return;
    const mine = loose(built.map(show).join(" "));
    const options = [item.tiles.map(show).join(" "), ...item.alts];
    const ok = options.some(o => loose(o) === mine);
    setResult({ ok });
    record({ key: `order:${item.id}`, item: `x:${item.id}`, kind: "order", skill: "order", tool: tool.id, level: item.level, show: { prompt: item.en, answer: item.de + item.end, say: item.de + item.end, picked: built.map(show).join(" "), why: rule ? `${rule.name}. ${rule.tip}` : undefined } }, ok);
    if (prefs.speak) speak(item.de + item.end);
  };

  const put = i => {
    if (result) return;
    setPlaced(p => [...p, i]);
  };
  const take = pos => {
    if (result) return;
    setPlaced(p => p.filter((_, k) => k !== pos));
  };

  return (
    <Shell title={tool.name} subtitle="Tap the tiles in order. Tap a placed tile to send it back." level={level} levels={levelsBetween(tool.min, tool.max)} onLevel={changeLevel} stats={stats} onExit={onExit} items={items} itemsTitle={`Everything in ${tool.name}`}>
      <div className={`df-card df-q df-builder ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`} key={item.id}>
        <div className="df-q-tags">
          <LevelBadge level={item.level} />
          {(hint || result) && <span className="df-cue">{rule.name}</span>}
        </div>
        <p className="df-prompt is-en">{item.en}</p>

        <div className={`df-slots ${full ? "is-full" : ""}`} aria-label="Your sentence">
          {placed.length === 0 && <span className="df-slot-hint">Your sentence builds here</span>}
          {placed.map((ti, pos) => {
            const state = !result ? "" : result.ok || item.tiles[pos] === item.tiles[ti] ? "is-hit" : "is-miss";
            return (
              <button key={`${ti}-${pos}`} type="button" className={`df-tile is-placed ${state}`} onClick={() => take(pos)} disabled={Boolean(result)}>
                {pos === 0 ? cap(show(item.tiles[ti])) : tileText(item.tiles[ti], ti)}
              </button>
            );
          })}
          {full && <span className="df-end">{item.end}</span>}
        </div>

        <div className="df-bank" aria-label="Tiles">
          {bank.map(ti => (
            <button key={ti} type="button" className={`df-tile ${placed.includes(ti) ? "is-used" : ""}`} onClick={() => put(ti)} disabled={placed.includes(ti) || Boolean(result)}>
              {tileText(item.tiles[ti], ti)}
            </button>
          ))}
        </div>

        {!result && (
          <div className="df-row">
            <button type="button" className="df-btn is-primary" onClick={check} disabled={!full}>
              Check
            </button>
            <button type="button" className="df-btn is-ghost" onClick={() => setPlaced([])} disabled={!placed.length}>
              <RotateCcw size={15} aria-hidden="true" /> Clear
            </button>
            <button type="button" className="df-btn is-ghost" onClick={() => setHint(true)} disabled={hint}>
              <Lightbulb size={15} aria-hidden="true" /> {hint ? rule.tip : "Hint"}
            </button>
          </div>
        )}

        {result && (
          <Verdict grade={result.ok ? "right" : "wrong"} say={item.de + item.end} onNext={advance}>
            <p className="df-answer-line" lang="de">
              <button type="button" className="df-say" onClick={() => speak(item.de + item.end)} aria-label="Listen">
                <Volume2 size={15} aria-hidden="true" />
              </button>
              <b>{item.de + item.end}</b>
            </p>
            {item.alts.length > 0 && <p className="df-muted">Also right: {item.alts.map(a => a + item.end).join(" · ")}</p>}
            <p>
              <b>{rule.name}.</b> {rule.tip}
            </p>
          </Verdict>
        )}
      </div>
    </Shell>
  );
}
