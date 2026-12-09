import { ArrowRight, CircleX, Star, Flame, Headphones, Mic, PenLine, Puzzle, Shapes, Sparkles, Target } from "lucide-react";

import { CASES } from "../model/grammar";
import { accuracy, streak } from "../state/deutschStore";
import { currentLevel, levelProgress, ltDoneCount, nextUnit } from "../model/progress";
import { LT_TRACKS } from "../data/languageTransfer";
import TodayPlan from "./TodayPlan";

function greeting() {
  const h = new Date().getHours();
  if (h < 11) return "Guten Morgen";
  if (h < 17) return "Guten Tag";
  return "Guten Abend";
}

function Ring({ value, max, children }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const share = Math.min(1, max ? value / max : 0);
  return (
    <div className="df-ring">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="40" cy="40" r={r} className="df-ring-track" />
        <circle cx="40" cy="40" r={r} className="df-ring-fill" strokeDasharray={`${share * c} ${c}`} />
      </svg>
      <div className="df-ring-label">{children}</div>
    </div>
  );
}

function Meter({ label, sub, value }) {
  const pct = value === null ? null : Math.round(value * 100);
  return (
    <div className="df-meter">
      <div className="df-meter-head">
        <span>{label}</span>
        <b>{pct === null ? "–" : `${pct}%`}</b>
      </div>
      <div className="df-bar">
        <i style={{ width: `${pct ?? 0}%` }} className={pct !== null && pct < 70 ? "is-low" : ""} />
      </div>
      {sub && <small>{sub}</small>}
    </div>
  );
}

function lastDays(days, today, n = 21) {
  const out = [];
  const d = new Date(`${today}T12:00:00`);
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d);
    x.setDate(d.getDate() - i);
    const iso = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
    out.push({ iso, n: days[iso]?.n ?? 0, label: x.toLocaleDateString(undefined, { weekday: "narrow" }) });
  }
  return out;
}

export default function TodayTab({ data, store, today, onStep, onOpenUnit, onOpenLevel, onPractice, onGo, onTool, onMissed }) {
  const missedCount = Object.keys(data.missed ?? {}).length;
  const starred = Object.keys(data.star ?? {});
  const progress = levelProgress(data);
  const level = currentLevel(progress);
  const unit = nextUnit(data);
  const todayCount = data.days[today]?.n ?? 0;
  const goal = data.prefs.goal;
  const days = streak(data.days, today);
  const ltDone = ltDoneCount(data);
  const strip = lastDays(data.days, today);
  const maxDay = Math.max(goal, ...strip.map(d => d.n));
  const weakest = CASES.map(c => ({ ...c, acc: accuracy(data.skills[c.id]) })).sort((a, b) => (a.acc ?? 0.5) - (b.acc ?? 0.5))[0];

  return (
    <div className="df-today">
      <TodayPlan data={data} store={store} today={today} onStep={onStep} onFahrplan={() => onGo("fahrplan")} />

      <section className="df-grid-3">
        <article className="df-card df-next">
          <p className="df-eyebrow">
            <Sparkles size={14} aria-hidden="true" /> {greeting()}! Next on your path
          </p>
          {unit ? (
            <>
              <span className="df-level-chip">{unit.level}</span>
              <h2>{unit.title}</h2>
              <p className="df-muted">{unit.goal}</p>
              <button type="button" className="df-btn is-primary" onClick={() => onOpenUnit(unit.id)}>
                Start unit <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <h2>You've passed every unit. Toll!</h2>
              <p className="df-muted">Keep the cases sharp with mixed practice.</p>
            </>
          )}
        </article>

        <article className="df-card df-lt-mini">
          <p className="df-eyebrow">
            <Headphones size={14} aria-hidden="true" /> Language Transfer
          </p>
          <h2>Track {data.lt.track}</h2>
          <p className="df-muted">
            {ltDone} of {LT_TRACKS} done
          </p>
          <div className="df-bar">
            <i style={{ width: `${(ltDone / LT_TRACKS) * 100}%` }} />
          </div>
          <button type="button" className="df-btn" onClick={() => onGo("audio")}>
            Listen to track {data.lt.track} <ArrowRight size={16} aria-hidden="true" />
          </button>
        </article>

        <article className="df-card df-goal">
          <Ring value={todayCount} max={goal}>
            <b>{todayCount}</b>
            <small>/ {goal}</small>
          </Ring>
          <div>
            <p className="df-eyebrow">
              <Target size={14} aria-hidden="true" /> Today
            </p>
            <p className="df-goal-text">{todayCount >= goal ? "Goal reached. Sehr gut!" : `${goal - todayCount} answers to today's goal`}</p>
            <p className="df-streak">
              <Flame size={16} aria-hidden="true" /> {days} {days === 1 ? "day" : "days"} in a row
            </p>
          </div>
        </article>
      </section>

      <h2 className="df-more-head">More practice, any time</h2>
      <section className="df-quick">
        {missedCount > 0 && (
          <button type="button" className="df-quick-btn is-missed" onClick={onMissed}>
            <CircleX size={20} aria-hidden="true" />
            <span>
              <b>Fehler: {missedCount} to fix</b>
              <small>The questions you got wrong, ready to practice</small>
            </span>
          </button>
        )}
        {starred.length > 0 && (
          <button type="button" className="df-quick-btn is-star" onClick={() => onPractice({ kind: "gender", ids: starred }, "Extra practice")}>
            <Star size={20} aria-hidden="true" />
            <span>
              <b>Extra practice: {starred.length} words</b>
              <small>der, die or das for the words you starred</small>
            </span>
          </button>
        )}
        <button type="button" className="df-quick-btn is-case" onClick={() => onPractice({ kind: "case", maxLevel: level.id, dets: level.id === "A1" ? ["def", "ein", "kein"] : ["def", "ein", "kein", "mein", "dein", "unser"] }, "Case sprint")}>
          <Shapes size={20} aria-hidden="true" />
          <span>
            <b>Case sprint</b>
            <small>Nom, Akk, Dat, Gen in sentences</small>
          </span>
        </button>
        <button type="button" className="df-quick-btn is-weak" onClick={() => onPractice({ kind: "case", cases: [weakest.id], dets: ["def", "ein", "kein", "mein", "unser"] }, `Weak spot: ${weakest.name}`)}>
          <Target size={20} aria-hidden="true" />
          <span>
            <b>Weak spot: {weakest.name}</b>
            <small>{weakest.acc === null ? "Not practiced yet" : `${Math.round(weakest.acc * 100)}% right so far`}</small>
          </span>
        </button>
        <button type="button" className="df-quick-btn is-gender" onClick={() => onPractice({ kind: "gender", maxLevel: level.id }, "Gender sprint")}>
          <span className="df-trio" aria-hidden="true">
            <i className="is-der" />
            <i className="is-die" />
            <i className="is-das" />
          </span>
          <span>
            <b>Gender sprint</b>
            <small>der, die or das? Every word before any repeats</small>
          </span>
        </button>
        <button type="button" className="df-quick-btn" onClick={() => onTool("order", level.id)}>
          <Puzzle size={20} aria-hidden="true" />
          <span>
            <b>Satzbau</b>
            <small>Build {level.id} sentences: word order</small>
          </span>
        </button>
        <button type="button" className="df-quick-btn" onClick={() => onTool("speak-say", level.id)}>
          <Mic size={20} aria-hidden="true" />
          <span>
            <b>Say it in German</b>
            <small>English in, spoken German out</small>
          </span>
        </button>
        <button type="button" className="df-quick-btn" onClick={() => onTool("write", level.id)}>
          <PenLine size={20} aria-hidden="true" />
          <span>
            <b>Write it</b>
            <small>Type the German, checked word by word</small>
          </span>
        </button>
      </section>
      <p className="df-more-tools">
        <button type="button" className="df-link" onClick={() => onGo("ueben")}>
          See all exercises →
        </button>
      </p>

      <section className="df-card">
        <div className="df-section-head">
          <h2>Your levels</h2>
          <p className="df-muted">Units passed count most; known nouns fill in the rest.</p>
        </div>
        <ol className="df-levels">
          {progress.map(l => (
            <li key={l.id}>
              <button type="button" onClick={() => onOpenLevel(l.id)} className={l.id === level.id ? "is-current" : ""}>
                <span className="df-level-badge">{l.id}</span>
                <span className="df-level-body">
                  <span className="df-level-title">
                    {l.title}
                    <small>
                      {l.passed}/{l.units} units · {l.known}/{l.words} nouns
                    </small>
                  </span>
                  <span className="df-bar">
                    <i style={{ width: `${Math.round(l.share * 100)}%` }} />
                  </span>
                </span>
                <b className="df-level-pct">{Math.round(l.share * 100)}%</b>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="df-grid-2">
        <article className="df-card">
          <div className="df-section-head">
            <h2>Cases</h2>
            <p className="df-muted">How often you pick the right form.</p>
          </div>
          <div className="df-meters">
            {CASES.map(c => (
              <Meter key={c.id} label={c.name} sub={c.q} value={accuracy(data.skills[c.id])} />
            ))}
            <Meter label="Genders" sub="der · die · das" value={accuracy(data.skills.gender)} />
            <Meter label="Adjective endings" sub="-e · -en · -er · -es · -em" value={accuracy(data.skills.adj)} />
          </div>
        </article>
        <article className="df-card">
          <div className="df-section-head">
            <h2>Last three weeks</h2>
            <p className="df-muted">Answers per day. The line is your goal.</p>
          </div>
          <div className="df-strip" role="img" aria-label="Answers per day for the last 21 days">
            <span className="df-strip-goal" style={{ bottom: `${(goal / maxDay) * 100}%` }} />
            {strip.map(d => (
              <span key={d.iso} className={`df-strip-day ${d.iso === today ? "is-today" : ""}`} title={`${d.iso}: ${d.n}`}>
                <i style={{ height: `${(d.n / maxDay) * 100}%` }} className={d.n >= goal ? "is-hit" : ""} />
                <small>{d.label}</small>
              </span>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
