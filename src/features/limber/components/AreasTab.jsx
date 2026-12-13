import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Box, Check, ChevronRight, ClipboardCheck, Dumbbell, Lightbulb, Play, Plus, TriangleAlert } from "lucide-react";

import { AREAS, GUIDE, RED_FLAGS, areaById } from "../data/areas";
import { checkById } from "../data/checks";
import { movesById } from "../data/moves";
import { muscleName } from "../../lift/data/muscles";
import { areaRoutine } from "../model/routine";
import { spotsFor } from "../model/spots";
import { BodyFigure, MuscleMap } from "./BodyFigure";
import MoveCard from "./MoveCard";

function Guide() {
  return (
    <details className="lb-guide">
      <summary>How LimberFox works, and when to see someone</summary>
      <div className="lb-guide-grid">
        {GUIDE.map(g => (
          <div key={g.title} className="lb-guide-card">
            <h3>{g.title}</h3>
            <p>{g.text}</p>
          </div>
        ))}
        <div className="lb-guide-card is-warn">
          <h3>
            <TriangleAlert size={16} aria-hidden="true" /> See a doctor or physio first if you have
          </h3>
          <ul>
            {RED_FLAGS.map(r => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}

function MoveList({ ids }) {
  const [open, setOpen] = useState(null);
  return (
    <ul className="lb-moves">
      {ids.map(id => {
        const m = movesById.get(id);
        return <MoveCard key={id} move={m} open={open === id} onToggle={() => setOpen(o => (o === id ? null : id))} />;
      })}
    </ul>
  );
}

function AreaDetail({ area, prefs, inFocus, onToggleFocus, onPlay, onBack, onOpenCheck }) {
  const routine = useMemo(() => areaRoutine(area.id, prefs), [area.id, prefs]);
  const check = checkById.get(area.check);
  const groups = [...new Set([...area.tight, ...area.weak])];
  useEffect(() => window.scrollTo({ top: 0 }), [area.id]);

  return (
    <article className="lb-area">
      <button type="button" className="lb-back" onClick={onBack}>
        <ArrowLeft size={16} aria-hidden="true" /> All areas
      </button>
      <header className="lb-area-head">
        <div>
          <p className="lb-kicker">{area.short}</p>
          <h2>{area.name}</h2>
          <p className="lb-lede-sm">{area.blurb}</p>
        </div>
        <div className="lb-area-actions">
          <button type="button" className="lb-btn is-primary" onClick={() => onPlay(routine.id)}>
            <Play size={17} aria-hidden="true" /> {routine.minutes}-min {area.short.toLowerCase()} fix
          </button>
          <button type="button" className="lb-btn" aria-pressed={inFocus} onClick={onToggleFocus}>
            {inFocus ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />} {inFocus ? "In my routine" : "Add to my routine"}
          </button>
        </div>
      </header>

      <div className="lb-area-grid">
        <section className="lb-card">
          <h3>Why sitting does this</h3>
          <p>{area.why}</p>
          <h3>Signs you might notice</h3>
          <ul className="lb-bullets">
            {area.signs.map(s => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
        <section className="lb-card">
          <MuscleMap stretch={area.tight} work={area.weak} stretchLabel="Often tight" workLabel="Often weak" />
          <div className="lb-chips">
            {groups.map(g => (
              <Link key={g} className="lb-chip" to={`/body?group=${encodeURIComponent(g)}`}>
                <Box size={13} aria-hidden="true" /> {muscleName(g)} in 3D
              </Link>
            ))}
            {area.weak.length > 0 && (
              <Link className="lb-chip" to={`/lift?muscles=${encodeURIComponent(area.weak.join(","))}`}>
                <Dumbbell size={13} aria-hidden="true" /> Strength workout in LiftFox
              </Link>
            )}
          </div>
        </section>
      </div>

      {check && (
        <button type="button" className="lb-card lb-check-link" onClick={() => onOpenCheck(check.id)}>
          <ClipboardCheck size={20} aria-hidden="true" />
          <span>
            <strong>Check yourself: {check.name}</strong>
            <small>{check.meaning}</small>
          </span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}

      <section>
        <h2 className="lb-section-title">Open it up</h2>
        <p className="lb-muted">Mobility and stretches to win back the range sitting has taken.</p>
        <MoveList ids={area.open} />
      </section>
      <section>
        <h2 className="lb-section-title">Wake it up</h2>
        <p className="lb-muted">Activation and strength so your body keeps the new range and holds a better position.</p>
        <MoveList ids={area.wake} />
      </section>
      <section className="lb-card lb-habits">
        <h3>
          <Lightbulb size={17} aria-hidden="true" /> Through the day
        </h3>
        <ul className="lb-bullets">
          {area.habits.map(h => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}

export default function AreasTab({ store, areaId, onOpenArea, onPlay, onOpenCheck }) {
  const { data, setPrefs } = store;
  const { prefs } = data;
  const area = areaId ? areaById.get(areaId) : null;
  const toggleFocus = id =>
    setPrefs({ focus: prefs.focus.includes(id) ? prefs.focus.filter(x => x !== id) : [...prefs.focus, id] });

  if (area) {
    return (
      <AreaDetail
        area={area}
        prefs={prefs}
        inFocus={prefs.focus.includes(area.id)}
        onToggleFocus={() => toggleFocus(area.id)}
        onPlay={onPlay}
        onBack={() => onOpenArea(null)}
        onOpenCheck={onOpenCheck}
      />
    );
  }

  return (
    <div className="lb-areas">
      <Guide />
      <div className="lb-areas-layout">
        <div className="lb-figs is-compact" aria-hidden="false">
          <BodyFigure view="front" spots={spotsFor("front", prefs.focus)} onSpot={onOpenArea} title="Front: tap a spot to open it" />
          <BodyFigure view="back" spots={spotsFor("back", prefs.focus)} onSpot={onOpenArea} title="Back: tap a spot to open it" />
        </div>
        <ul className="lb-area-cards">
          {AREAS.map(a => (
            <li key={a.id}>
              <button type="button" className="lb-area-card" onClick={() => onOpenArea(a.id)}>
                <span>
                  <strong>
                    {a.name}
                    {prefs.focus.includes(a.id) && <span className="lb-in">in your routine</span>}
                  </strong>
                  <small>{a.blurb}</small>
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
