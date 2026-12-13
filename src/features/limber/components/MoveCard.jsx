import { Link } from "react-router-dom";
import { ChevronDown, Dumbbell, ExternalLink } from "lucide-react";

import { GEAR, PLACES, typeById } from "../data/moves";
import { doseText, itemFor } from "../model/routine";
import { motionFor } from "../model/motion";
import { MuscleMap } from "./BodyFigure";
import LimberDemo from "./LimberDemo";

export function TypePill({ type }) {
  const t = typeById.get(type);
  return <span className={`lb-pill is-${type}`}>{t.name}</span>;
}

export function MoveHow({ move }) {
  const motion = motionFor(move.id);
  return (
    <div className="lb-how">
      {motion && <LimberDemo key={move.id} movement={motion} name={move.name} />}
      <ol>
        {move.steps.map(s => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className="lb-tip">{move.tip}</p>
      {(move.easier || move.harder) && (
        <dl className="lb-scale">
          {move.easier && (
            <div>
              <dt>Easier</dt>
              <dd>{move.easier}</dd>
            </div>
          )}
          {move.harder && (
            <div>
              <dt>Harder</dt>
              <dd>{move.harder}</dd>
            </div>
          )}
        </dl>
      )}
      {!motion && <MuscleMap stretch={move.stretch} work={move.work} />}
      {move.lift && (
        <Link to={`/lift?tab=library&ex=${encodeURIComponent(move.lift)}`} className="lb-link">
          <Dumbbell size={14} aria-hidden="true" /> {motion ? "More on it in LiftFox" : "See it move in LiftFox"} <ExternalLink size={13} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

/** A move in a list: name, type and dose, opening to the how-to. */
export default function MoveCard({ move, item, open, onToggle, refEl }) {
  const dose = doseText(item ?? itemFor(move, 2));
  return (
    <li className={`lb-move${open ? " is-open" : ""}`} ref={refEl}>
      <button type="button" className="lb-move-head" aria-expanded={open} onClick={onToggle}>
        <span className="lb-move-name">
          <strong>{move.name}</strong>
          <small>
            <TypePill type={move.type} /> {dose} · {PLACES[move.place].toLowerCase()}
            {move.gear.map(g => ` · ${GEAR[g].toLowerCase()}`)}
          </small>
        </span>
        <ChevronDown size={18} className="lb-chev" aria-hidden="true" />
      </button>
      {open && <MoveHow move={move} />}
    </li>
  );
}
