import { useState } from "react";
import { Armchair, Check, Sparkles } from "lucide-react";

import { AREAS, areaById } from "../data/areas";
import { spotsFor } from "../model/spots";
import { LEVELS, MINUTES } from "../model/routine";
import { BodyFigure } from "./BodyFigure";

/** "Where does sitting get to you?": pick areas and how you'll train. */
export default function Setup({ prefs, onSave, onCancel, suggested = [] }) {
  const [focus, setFocus] = useState(() => (prefs.setupAt ? prefs.focus : [...new Set([...suggested, ...prefs.focus])].slice(0, 5)));
  const [minutes, setMinutes] = useState(prefs.minutes);
  const [level, setLevel] = useState(prefs.level);
  const [desk, setDesk] = useState(prefs.desk);
  const [band, setBand] = useState(prefs.band);

  const toggle = id => setFocus(f => (f.includes(id) ? f.filter(x => x !== id) : [...f, id]));

  return (
    <section className="lb-card lb-setup">
      <p className="lb-kicker">{prefs.setupAt ? "Change your routine" : "Start here"}</p>
      <h2>Where does sitting get to you?</h2>
      <p className="lb-muted">Tap the spots that feel stiff, tight or achy. Pick as many as you like; your daily routine takes turns between them.</p>

      <div className="lb-setup-body">
        <div className="lb-figs">
          <BodyFigure view="front" spots={spotsFor("front", focus)} onSpot={toggle} title="Front of the body: tap a spot" />
          <BodyFigure view="back" spots={spotsFor("back", focus)} onSpot={toggle} title="Back of the body: tap a spot" />
        </div>

        <div className="lb-setup-side">
          <ul className="lb-area-picks">
            {AREAS.map(a => (
              <li key={a.id}>
                <button type="button" aria-pressed={focus.includes(a.id)} onClick={() => toggle(a.id)}>
                  <span className="lb-tick" aria-hidden="true">{focus.includes(a.id) && <Check size={14} />}</span>
                  <span>
                    <strong>{a.name}</strong>
                    <small>{a.blurb}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="lb-options">
        <fieldset>
          <legend>Minutes a day</legend>
          <div className="lb-seg">
            {MINUTES.map(m => (
              <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
                {m}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>How used to this are you?</legend>
          <div className="lb-seg is-stack">
            {LEVELS.map(l => (
              <button key={l.id} type="button" aria-pressed={level === l.id} onClick={() => setLevel(l.id)}>
                <strong>{l.name}</strong>
                <small>{l.blurb}</small>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Where and with what</legend>
          <label className="lb-switch">
            <input type="checkbox" checked={desk} onChange={e => setDesk(e.target.checked)} />
            <span>
              <Armchair size={16} aria-hidden="true" /> At my desk: no floor moves
            </span>
          </label>
          <label className="lb-switch">
            <input type="checkbox" checked={band} onChange={e => setBand(e.target.checked)} />
            <span>I have a resistance band</span>
          </label>
        </fieldset>
      </div>

      <div className="lb-actions">
        <button
          type="button"
          className="lb-btn is-primary"
          disabled={!focus.length}
          onClick={() => onSave({ focus, minutes, level, desk, band })}
        >
          <Sparkles size={17} aria-hidden="true" /> {prefs.setupAt ? "Save my routine" : "Build my routine"}
        </button>
        {onCancel && (
          <button type="button" className="lb-btn" onClick={onCancel}>
            Cancel
          </button>
        )}
        {!focus.length && <p className="lb-hint">Pick at least one area.</p>}
        {focus.length > 0 && <p className="lb-hint">{focus.map(id => areaById.get(id).short).join(" · ")}</p>}
      </div>
    </section>
  );
}
