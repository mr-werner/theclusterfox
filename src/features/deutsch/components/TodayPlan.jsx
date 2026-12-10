import { useEffect, useState } from "react";
import { Plus, RotateCcw, ArrowRight, BookOpenText, Check, CircleX, Ear, Headphones, MessagesSquare, Mic, PenLine, Shapes, Sparkles, Tv, Users } from "lucide-react";

import { MINUTES, dailyPlan, extraSteps } from "../model/plan";

const ICONS = { review: RotateCcw, fix: CircleX, learn: BookOpenText, speak: MessagesSquare, talk: Users, words: Shapes, input: Ear, media: Tv, listen: Headphones, lt: Headphones, write: PenLine, say: Mic };

/** Today's plan: the few steps to do today, in order, each one tap away. */
export default function TodayPlan({ data, store, today, onStep, onFahrplan }) {
  const plan = dailyPlan(data, today);
  const done = plan.steps.filter(s => s.done).length;
  const total = plan.steps.length;
  const mins = plan.steps.reduce((a, s) => a + s.minutes, 0);
  const marks = data.plan?.[today] ?? {};

  // Steps the app saw you finish get ticked for good, so the week view remembers them.
  const autoKey = plan.steps.filter(s => s.auto && !marks[s.id]).map(s => s.id).join(",");
  useEffect(() => {
    if (autoKey) for (const id of autoKey.split(",")) store.markStep(today, id, true);
  }, [autoKey, today]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = plan.steps.find(s => !s.done);
  const extra = extraSteps(data, today, { plan, level: plan.level });
  const [more, setMore] = useState(false);
  const showMore = more || done === total;

  return (
    <section className="df-card df-plan" aria-labelledby="df-plan-title">
      <header className="df-plan-head">
        <div>
          <p className="df-eyebrow">
            <Sparkles size={14} aria-hidden="true" /> {plan.day.name}: {plan.day.title}
          </p>
          <h2 id="df-plan-title">{done === total ? "Today's plan is done. Super gemacht!" : `Today's plan: ${total - done} ${total - done === 1 ? "step" : "steps"} left`}</h2>
          <p className="df-muted">
            {plan.day.blurb} About {mins} minutes at {plan.level}.
          </p>
        </div>
        <div className="df-plan-settings">
          <div className="df-chips" role="group" aria-label="Minutes a day">
            {MINUTES.map(m => (
              <button key={m} type="button" aria-pressed={plan.minutes === m} onClick={() => store.setPrefs({ minutes: m })}>
                {m} min
              </button>
            ))}
          </div>
          {onFahrplan && (
            <button type="button" className="df-link" onClick={onFahrplan}>
              Your week and the road to fluency →
            </button>
          )}
        </div>
      </header>

      <div className="df-bar df-plan-bar" aria-hidden="true">
        <i style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
      </div>

      <ol className="df-plan-steps">
        {plan.steps.map((s, i) => {
          const Icon = ICONS[s.kind] ?? Sparkles;
          return (
            <li key={s.id} className={`df-plan-step ${s.done ? "is-done" : ""} ${next === s ? "is-next" : ""}`}>
              <button
                type="button"
                className="df-plan-check"
                onClick={() => store.markStep(today, s.id, !s.done)}
                aria-pressed={s.done}
                title={s.done ? "Done. Click to undo." : "Mark as done"}
                disabled={s.auto}
              >
                {s.done ? <Check size={16} aria-hidden="true" /> : <span>{i + 1}</span>}
              </button>
              <span className="df-plan-icon"><Icon size={18} aria-hidden="true" /></span>
              <span className="df-plan-body">
                <b>{s.title}</b>
                <small>{s.detail}</small>
              </span>
              <span className="df-plan-min">{s.minutes} min</span>
              <button type="button" className={`df-btn is-small ${next === s ? "is-primary" : ""}`} onClick={() => onStep(s.go)}>
                {s.done ? "Again" : "Start"} <ArrowRight size={14} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="df-muted df-plan-foot">Steps tick themselves when the app sees you finish them. Tick the rest yourself.</p>

      <div className="df-plan-more">
        {showMore ? (
          <>
            <h3>{done === total ? "Want more? Keep going at your own pace" : "Keep going at your own pace"}</h3>
            <p className="df-muted">Go as fast as you like: the next units on your path, more conversations and more to listen to. Passing a unit check moves your path (and tomorrow's plan) forward.</p>
            <ol className="df-plan-steps">
              {extra.map(s => {
                const Icon = ICONS[s.kind] ?? Sparkles;
                return (
                  <li key={s.id} className={`df-plan-step is-extra ${s.done ? "is-done" : ""}`}>
                    <span className="df-plan-check is-extra" aria-hidden="true">{s.done ? <Check size={16} /> : <Plus size={14} />}</span>
                    <span className="df-plan-icon"><Icon size={18} aria-hidden="true" /></span>
                    <span className="df-plan-body">
                      <b>{s.title}</b>
                      <small>{s.detail}</small>
                    </span>
                    <span className="df-plan-min">{s.minutes} min</span>
                    <button type="button" className="df-btn is-small" onClick={() => onStep(s.go)}>
                      {s.done ? "Again" : "Start"} <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </>
        ) : (
          <button type="button" className="df-link" onClick={() => setMore(true)}>
            <Plus size={14} aria-hidden="true" /> Want to go faster? Show more to do today
          </button>
        )}
      </div>
    </section>
  );
}
