import { useEffect } from "react";
import { Check, Flag, MessagesSquare, Minus, Plus, Users } from "lucide-react";

import TodayPlan from "./TodayPlan";
import { STAGES, WEEK, planWeek, planLevel, stageProgress, talkHours } from "../model/plan";
import { levelProgress, currentLevel } from "../model/progress";
import { mediaById } from "../data/media";

const PRINCIPLES = [
  ["Listen a lot", "Most of your time should go to German you mostly understand: shows, podcasts, easy news. That's what makes natives understandable."],
  ["Speak every day, out loud", "Even alone. Role-play conversations, say your answers before you check them, shadow lines you hear. Speaking is a physical skill."],
  ["Quiz, don't reread", "Pulling a word out of memory makes it stick far better than looking at it again. That's why every tool here asks you first."],
  ["Grammar in small doses", "One unit at a time, tied to real sentences. The cases come back every day in the warm-ups until they're automatic."],
  ["Talk to real people early", "From A2, one real conversation a week. Nothing else teaches you to understand natives and be understood like it."],
];

export default function PlanTab({ data, store, today, section, onStep, onMedia }) {
  const level = planLevel(data);
  const pathLevel = currentLevel(levelProgress(data)).id;
  const week = planWeek(data, today);
  const stages = stageProgress(data);
  const hours = talkHours(data);
  const todayTalk = data.talks?.[today] ?? 0;

  useEffect(() => {
    if (section) document.getElementById(`fahrplan-${section}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [section]);

  return (
    <div className="df-fahrplan">
      <TodayPlan data={data} store={store} today={today} onStep={onStep} />

      <section className="df-card" id="fahrplan-week">
        <div className="df-section-head">
          <h2>Your week</h2>
          <p className="df-muted">Every day: warm up, one focus, speak, listen. The focus changes so nothing gets left out.</p>
        </div>
        <ol className="df-week">
          {week.map(d => {
            const w = WEEK.find(x => x.day === d.wd);
            return (
              <li key={d.iso} className={`${d.iso === today ? "is-today" : ""} ${d.done ? "is-active" : ""} ${d.future ? "is-future" : ""}`}>
                <b>{w.day}</b>
                <span>{w.title}</span>
                <small>
                  {d.done ? (
                    <>
                      <Check size={12} aria-hidden="true" /> {d.done} {d.done === 1 ? "step" : "steps"}
                    </>
                  ) : d.answers ? `${d.answers} answers` : d.iso === today ? "today" : d.future ? "" : "–"}
                  {d.talk ? ` · ${d.talk} min talk` : ""}
                </small>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="df-card" id="fahrplan-road">
        <div className="df-section-head">
          <h2>The road to speaking with natives</h2>
          <div className="df-chips" role="group" aria-label="Plan level">
            <button type="button" aria-pressed={!data.prefs.level} onClick={() => store.setPrefs({ level: null })} title="Follow the level you've reached on the path">
              Follow my path ({pathLevel})
            </button>
            {STAGES.map(s => (
              <button key={s.level} type="button" aria-pressed={data.prefs.level === s.level} onClick={() => store.setPrefs({ level: s.level })}>
                {s.level}
              </button>
            ))}
          </div>
        </div>
        <p className="df-muted">
          Each stage says what you'll be able to do and what gets you there. The hours are the Goethe-Institut's rough guide for course time from zero; your own time with media and conversation counts too.
        </p>
        <ol className="df-stages">
          {stages.map(s => (
            <li key={s.level} className={`df-stage ${s.level === level ? "is-current" : ""} ${s.share >= 0.999 ? "is-done" : ""}`}>
              <header>
                <span className="df-level-badge">{s.level}</span>
                <span className="df-stage-title">
                  <b>{s.title}</b>
                  <small>about {s.hours} hours of study</small>
                </span>
                <b className="df-level-pct">{Math.round(s.share * 100)}%</b>
              </header>
              <span className="df-bar">
                <i style={{ width: `${Math.round(s.share * 100)}%` }} />
              </span>
              <div className="df-stage-cols">
                <div>
                  <h4>You'll be able to</h4>
                  <ul>
                    {s.can.map(c => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>What gets you there</h4>
                  <ul>
                    {s.do.map(c => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Your progress</h4>
                  <ul className="df-stage-parts">
                    {s.parts.map(p => (
                      <li key={p.id}>
                        <span>{p.label}</span>
                        <b>
                          {p.have} / {p.need}
                        </b>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="df-card" id="fahrplan-talk">
        <div className="df-section-head">
          <h2>
            <Users size={20} aria-hidden="true" /> Real conversations
          </h2>
          <p className="df-muted">{hours ? `${Math.round(hours * 10) / 10} hours so far` : "Nothing logged yet"}</p>
        </div>
        <p className="df-muted">
          This is the part that makes you fluent. Talk with a tandem partner, a tutor or at a Stammtisch, then log the minutes here. It counts toward your stage and ticks Sunday's step.
        </p>
        <div className="df-row df-talk-log">
          <span>
            Today: <b>{todayTalk} min</b>
          </span>
          {[15, 30, 60].map(m => (
            <button key={m} type="button" className="df-btn is-small" onClick={() => store.addTalk(today, m)}>
              <Plus size={14} aria-hidden="true" /> {m} min
            </button>
          ))}
          {todayTalk > 0 && (
            <button type="button" className="df-btn is-small is-ghost" onClick={() => store.addTalk(today, -15)} title="Take 15 minutes off">
              <Minus size={14} aria-hidden="true" /> 15
            </button>
          )}
        </div>
        <div className="df-talk-where">
          {["tandem", "hellotalk", "italki", "meetup"].map(id => {
            const m = mediaById.get(id);
            return (
              <button key={id} type="button" className="df-quick-btn" onClick={() => onMedia(id)}>
                <MessagesSquare size={18} aria-hidden="true" />
                <span>
                  <b>{m.title}</b>
                  <small>{m.blurb}</small>
                </span>
              </button>
            );
          })}
        </div>
        <p className="df-muted df-talk-tip">
          <Flag size={14} aria-hidden="true" /> Before a conversation, role-play the Party conversations in Gespräche and have three things ready to talk about: your week, your work, something you watched in German.
        </p>
      </section>

      <section className="df-card">
        <div className="df-section-head">
          <h2>Why the plan looks like this</h2>
        </div>
        <ol className="df-principles">
          {PRINCIPLES.map(([h, t]) => (
            <li key={h}>
              <b>{h}</b>
              <span className="df-muted">{t}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
