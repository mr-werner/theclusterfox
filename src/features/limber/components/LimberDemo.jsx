import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Box, Pause, Play, Square } from "lucide-react";

import BodyDemo2D from "../../lift/components/BodyDemo2D";
import { repFor } from "../../lift/data/activation";
import { CALM_THEME, colorFor, limberEfforts, tone } from "../model/motion";

// three.js only loads when someone opens the 3D view.
const PushupDemo3D = lazy(() => import("../../lift/components/PushupDemo3D"));
// The front-on figure works from the 3D rig's skeleton (three.js maths only).
const FigureDemo2D = lazy(() => import("./FigureDemo2D"));

const VIEW_KEY = "limberfox-demo-view";
const readView = () => {
  try {
    return window.localStorage.getItem(VIEW_KEY) === "3d" ? "3d" : "2d";
  } catch {
    return "2d";
  }
};
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function useClock(movement, running, speed) {
  // Start partway in, so a paused demo still shows the move.
  const [ms, setMs] = useState(movement.cycleMs * 0.4);
  useEffect(() => {
    if (!running) return undefined;
    let frame;
    let last = null;
    const tick = now => {
      if (last != null) setMs(m => m + (now - last) * speed);
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, speed]);
  return ms;
}

/**
 * A move, moving: LiftFox's side-on body (2D) or 3D anatomy, in LimberFox's
 * calm colours. Muscles being lengthened turn dusty blue, muscles doing the
 * work turn sage.
 */
export default function LimberDemo({ movement, name, compact = false }) {
  const [view, setView] = useState(readView);
  const [playing, setPlaying] = useState(() => !reducedMotion());
  const [speed, setSpeed] = useState(1);
  const [picked, setPicked] = useState(null);
  const still = movement.hold != null;
  const ms = useClock(movement, view === "2d" && playing && !still, speed);
  const [live3d, setLive3d] = useState(null);

  const chooseView = v => {
    setView(v);
    try {
      window.localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* private mode */
    }
  };
  const on3dFrame = useCallback((rep, efforts) => setLive3d({ rep, efforts }), []);
  const on3dFail = useCallback(() => setView("2d"), []);

  const rep2d = repFor(movement, ms);
  const { rep, efforts } = view === "3d" && live3d ? live3d : { rep: rep2d, efforts: limberEfforts(movement, rep2d) };
  const groups = [
    ["stretch", "Lengthening", movement.muscles.filter(m => m.role === "stretch")],
    ["work", "Working", movement.muscles.filter(m => m.role === "work")],
  ].filter(([, , list]) => list.length);

  return (
    <div className={`lb-demo${compact ? " is-compact" : ""}`}>
      <div className="lb-stage">
        <div className="lp-toolbar">
          <div className="lp-views" role="radiogroup" aria-label="Demo view">
            <button type="button" role="radio" aria-checked={view === "2d"} onClick={() => chooseView("2d")}>
              <Square size={14} aria-hidden="true" /> 2D
            </button>
            <button type="button" role="radio" aria-checked={view === "3d"} onClick={() => chooseView("3d")}>
              <Box size={14} aria-hidden="true" /> 3D
            </button>
          </div>
          <span className={`lp-phase${rep.pressing ? " is-press" : ""}`} aria-live="off">{rep.label}</span>
          {!still && (
            <div className="lp-play">
              <button type="button" className="lp-iconbtn" onClick={() => setPlaying(p => !p)} aria-label={playing ? "Pause" : "Play"}>
                {playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button type="button" className="lp-speed" onClick={() => setSpeed(s => (s === 1 ? 0.5 : 1))} aria-label="Change speed">
                {speed === 1 ? "1×" : "½×"}
              </button>
            </div>
          )}
        </div>

        {view === "2d" && movement.view2d ? (
          <Suspense fallback={<div className="lb-figure2d-wait" />}>
            <FigureDemo2D
              movement={movement}
              rep={rep}
              efforts={efforts}
              colorOf={colorFor(movement)}
              view={movement.view2d}
              label={name.toLowerCase()}
              note="Muscles being stretched turn blue; muscles working turn sage green."
            />
          </Suspense>
        ) : view === "2d" ? (
          <BodyDemo2D
            face={movement.face}
            depth={rep.depth}
            rep={rep}
            efforts={efforts}
            onPick={setPicked}
            options={movement.rigOptions}
            label={name.toLowerCase()}
            colorOf={colorFor(movement)}
            glow="#8fb8a4"
            note="Muscles being stretched turn blue; muscles working turn sage green."
          />
        ) : (
          <Suspense fallback={<div className="lp-3d"><p className="lp-3d-status">Loading the 3D body…</p></div>}>
            <PushupDemo3D movement={movement} playing={playing} speed={speed} onFrame={on3dFrame} onFail={on3dFail} theme={CALM_THEME} />
          </Suspense>
        )}
        <p className="lp-caption">
          Blue is lengthening, green is working. {view === "3d" ? "3D anatomy from BodyParts3D (CC BY 4.0)." : movement.view2d === "front" ? "A simple front view; go by the steps for the details." : movement.view2d === "head" ? "Seen from beyond the head; go by the steps for the details." : "A simple side view; go by the steps for the details."}
        </p>
      </div>

      <div className="lb-legend">
        {groups.map(([role, title, list]) => (
          <div key={role}>
            <h4>{title}</h4>
            <ul aria-label={`Muscles ${title.toLowerCase()}`}>
              {list.map(m => {
                const level = efforts[m.id] ?? 0;
                const pct = Math.round((level / (m.peak || 1)) * 100);
                return (
                  <li key={m.id} className={picked === m.id ? "is-picked" : ""} onClick={() => setPicked(m.id === picked ? null : m.id)}>
                    <span className="lp-swatch" style={{ background: tone(role, Math.max(level, 0.5)) }} aria-hidden="true" />
                    <span className="lp-name">
                      <strong>{m.name}</strong>
                      <small>{m.detail}</small>
                    </span>
                    <span className="lp-bar" aria-hidden="true">
                      <span style={{ width: `${pct}%`, background: tone(role, 0.9) }} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
