import { useMemo, useState } from "react";
import { Armchair, BellRing, Check, Flame, Moon, Pencil, Play, Sunrise, Undo2 } from "lucide-react";

import { areaById } from "../data/areas";
import { movesById } from "../data/moves";
import { areasToWork } from "../model/checks";
import { addDays, PRESETS, presetRoutine, streak, todaysRoutine } from "../model/routine";
import { BREAK_EVERY } from "../state/limberStore";
import MoveCard from "./MoveCard";
import Setup from "./Setup";

const PRESET_ICONS = { "desk-sit": Armchair, "desk-stand": Armchair, morning: Sunrise, evening: Moon };
const DOW = ["S", "M", "T", "W", "T", "F", "S"];

function Week({ log, today }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const run = streak(log, today);
  const minutes = days.reduce((s, d) => s + (log[d]?.minutes ?? 0), 0);
  return (
    <div className="lb-week">
      <ol aria-label="The last seven days">
        {days.map(d => (
          <li key={d} className={`${log[d] ? "is-done" : ""}${d === today ? " is-today" : ""}`} title={d}>
            <span>{DOW[new Date(`${d}T12:00:00`).getDay()]}</span>
            <i aria-label={log[d] ? "done" : "not done"}>{log[d] && <Check size={12} />}</i>
          </li>
        ))}
      </ol>
      <p>
        <Flame size={15} aria-hidden="true" /> {run ? `${run}-day streak` : "Start a streak today"}
        <span className="lb-muted"> · {minutes} min this week</span>
      </p>
    </div>
  );
}

function BreakSetting({ value, onChange, onTry }) {
  return (
    <div className="lb-card lb-breaks">
      <div>
        <p className="lb-kicker">
          <BellRing size={14} aria-hidden="true" /> Desk-break nudges
        </p>
        <p className="lb-muted">
          The best fix for sitting is sitting less. While LimberFox is open in a tab, it can nudge you to get up for a quick reset.
        </p>
      </div>
      <div className="lb-seg" role="group" aria-label="Nudge me every">
        {BREAK_EVERY.map(m => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onChange(m)}>
            {m ? `${m} min` : "Off"}
          </button>
        ))}
      </div>
      {value > 0 && (
        <button type="button" className="lb-link-btn" onClick={onTry}>
          Allow notifications so nudges reach you in other tabs
        </button>
      )}
    </div>
  );
}

export default function TodayTab({ store, today, onPlay, onOpenArea }) {
  const { data, setPrefs, unlogRoutine } = store;
  const { prefs, log, results } = data;
  const [editing, setEditing] = useState(false);
  const [openMove, setOpenMove] = useState(null);
  const routine = useMemo(() => todaysRoutine(prefs, today), [prefs, today]);
  const suggested = useMemo(() => areasToWork(results), [results]);
  const missing = suggested.filter(a => !prefs.focus.includes(a));
  const doneToday = Boolean(log[today]?.routines.includes("today"));

  if (!prefs.setupAt || editing) {
    return (
      <Setup
        prefs={prefs}
        suggested={suggested}
        onCancel={prefs.setupAt ? () => setEditing(false) : null}
        onSave={opts => {
          setPrefs({ ...opts, setupAt: prefs.setupAt ?? today });
          setEditing(false);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    );
  }

  const askNotify = () => {
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().catch(() => {});
  };

  return (
    <div className="lb-today">
      <section className={`lb-card lb-routine${doneToday ? " is-done" : ""}`}>
        <div className="lb-routine-head">
          <div>
            <p className="lb-kicker">{doneToday ? "Done for today" : routine.subtitle}</p>
            <h2>{routine.title}</h2>
            <p className="lb-muted">
              About {routine.minutes} min · {routine.items.length} moves ·{" "}
              {routine.focus.map((id, i) => (
                <span key={id}>
                  {i > 0 && ", "}
                  <button type="button" className="lb-inline" onClick={() => onOpenArea(id)}>
                    {areaById.get(id).short.toLowerCase()}
                  </button>
                </span>
              ))}
            </p>
          </div>
          <div className="lb-routine-go">
            <button type="button" className="lb-btn is-primary is-big" onClick={() => onPlay("today")}>
              <Play size={18} aria-hidden="true" /> {doneToday ? "Do it again" : "Start"}
            </button>
            <button type="button" className="lb-btn is-quiet" onClick={() => setEditing(true)}>
              <Pencil size={15} aria-hidden="true" /> Change
            </button>
          </div>
        </div>

        <ul className="lb-moves">
          {routine.items.map(item => (
            <MoveCard
              key={item.id}
              move={movesById.get(item.id)}
              item={item}
              open={openMove === item.id}
              onToggle={() => setOpenMove(o => (o === item.id ? null : item.id))}
            />
          ))}
        </ul>
        {doneToday && (
          <button type="button" className="lb-link-btn" onClick={() => unlogRoutine(today, "today")}>
            <Undo2 size={14} aria-hidden="true" /> Not done after all
          </button>
        )}
        <Week log={log} today={today} />
      </section>

      {missing.length > 0 && (
        <section className="lb-card lb-nudge">
          <p>
            Your self-checks say {missing.map(id => areaById.get(id).short.toLowerCase()).join(" and ")} could use work, and{" "}
            {missing.length > 1 ? "they aren't" : "it isn't"} in your routine yet.
          </p>
          <button type="button" className="lb-btn" onClick={() => setPrefs({ focus: [...prefs.focus, ...missing] })}>
            Add {missing.length > 1 ? "them" : "it"}
          </button>
        </section>
      )}

      <section>
        <h2 className="lb-section-title">Quick routines</h2>
        <ul className="lb-presets">
          {PRESETS.map(p => {
            const r = presetRoutine(p.id, prefs);
            const Icon = PRESET_ICONS[p.id] ?? Play;
            const done = log[today]?.routines.includes(r.id);
            return (
              <li key={p.id}>
                <button type="button" className={`lb-preset is-${p.id}`} onClick={() => onPlay(r.id)}>
                  <Icon size={20} aria-hidden="true" />
                  <span>
                    <strong>{p.name}</strong>
                    <small>
                      {p.blurb} · {r.minutes} min{done ? " · done today" : ""}
                    </small>
                  </span>
                  {done ? <Check size={18} aria-label="done today" /> : <Play size={16} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <BreakSetting value={prefs.breakEvery} onChange={m => setPrefs({ breakEvery: m })} onTry={askNotify} />

      <section className="lb-card lb-time">
        <label>
          <span>
            <strong>Put it on your TaskFox calendar</strong>
            <small className="lb-muted">Your routine shows up on TaskFox every day. Pick a time if you'd like it at one.</small>
          </span>
          <input type="time" className="lb-input" value={prefs.time ?? ""} onChange={e => setPrefs({ time: e.target.value || null })} />
        </label>
      </section>
    </div>
  );
}
