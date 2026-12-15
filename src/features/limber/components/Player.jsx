import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";

import { movesById } from "../data/moves";
import { MoveHow, TypePill } from "./MoveCard";

// Every set and side of a routine as its own step, so the player can walk
// through them one at a time.
function stepsOf(routine) {
  const out = [];
  routine.items.forEach((item, i) => {
    for (let set = 1; set <= item.sets; set++) {
      for (const side of item.perSide ? ["left", "right"] : [null]) out.push({ i, item, set, side });
    }
  });
  return out;
}

function beep(freq = 880, ms = 160) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = beep.ctx ?? (beep.ctx = new Ctx());
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000 + 0.05);
  } catch {
    /* no sound available */
  }
}

function useWakeLock(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    let lock = null;
    let cancelled = false;
    navigator.wakeLock.request("screen").then(l => (cancelled ? l.release() : (lock = l))).catch(() => {});
    return () => {
      cancelled = true;
      lock?.release().catch(() => {});
    };
  }, [on]);
}

const sideName = s => (s === "left" ? "Left side" : s === "right" ? "Right side" : null);

/**
 * Walks through a routine one step at a time. Nothing moves on by itself:
 * a timed hold waits for Start, and when its clock runs out it stays put
 * until you tap Next. Rep moves have a Done button.
 */
export default function Player({ routine, sound, onSound, onClose, onFinish }) {
  const steps = useMemo(() => stepsOf(routine), [routine]);
  const [at, setAt] = useState(0);
  // phase: idle (waiting for Start or Done), work (timer running),
  // held (timer ran out, waiting for Next), finished
  const [phase, setPhase] = useState("idle");
  const [endsAt, setEndsAt] = useState(null);
  const [left, setLeft] = useState(null);
  const [paused, setPaused] = useState(false);
  const [showHow, setShowHow] = useState(true);
  const finished = useRef(false);
  const dialog = useRef(null);

  const step = steps[at];
  const move = step ? movesById.get(step.item.id) : null;
  const timed = Boolean(step?.item.secs);

  useWakeLock(phase !== "finished");

  // Show a step, waiting for the person to start it.
  const goTo = useCallback((idx) => {
    if (steps[idx].i !== steps[at]?.i) setShowHow(true);
    setAt(idx);
    setPhase("idle");
    setPaused(false);
    setEndsAt(null);
    setLeft(steps[idx].item.secs ?? null);
  }, [steps, at]);

  const startTimer = () => {
    if (sound) beep(880);
    setPhase("work");
    setPaused(false);
    setEndsAt(Date.now() + step.item.secs * 1000);
    setLeft(step.item.secs);
  };

  const finish = useCallback(() => {
    setPhase("finished");
    setEndsAt(null);
    if (sound) beep(660, 400);
    if (!finished.current) {
      finished.current = true;
      onFinish?.();
    }
  }, [onFinish, sound]);

  const next = () => {
    if (at + 1 >= steps.length) return finish();
    goTo(at + 1);
  };

  const back = () => {
    if (at > 0) goTo(at - 1);
  };

  // The clock for timed holds. When it runs out it only stops; moving on is
  // up to the person.
  useEffect(() => {
    if (phase !== "work" || paused || !endsAt) return undefined;
    const id = window.setInterval(() => {
      const secs = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(secs);
      if (secs <= 3 && secs > 0 && sound) beep(520, 90);
      if (secs > 0) return;
      window.clearInterval(id);
      if (sound) beep(880);
      setEndsAt(null);
      setPhase("held");
    }, 250);
    return () => window.clearInterval(id);
  }, [paused, endsAt, phase, sound]);

  const togglePause = () => {
    if (paused) {
      setEndsAt(left != null ? Date.now() + left * 1000 : null);
      setPaused(false);
    } else {
      setPaused(true);
    }
  };

  useEffect(() => {
    dialog.current?.focus();
    const onKey = e => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const progress = phase === "finished" ? 1 : at / steps.length;
  const total = step?.item.secs ?? 0;
  const ring = phase === "work" && timed && left != null ? left / total : 1;

  return (
    <div className="lb-player" role="dialog" aria-modal="true" aria-label={routine.title} tabIndex={-1} ref={dialog}>
      <div className="lb-player-top">
        <div className="lb-player-bar" aria-hidden="true">
          <i style={{ width: `${progress * 100}%` }} />
        </div>
        <p>
          <strong>{routine.title}</strong>
          {phase !== "finished" && (
            <span>
              {" "}
              · move {step.i + 1} of {routine.items.length}
            </span>
          )}
        </p>
        <button type="button" className="lb-icon-btn" onClick={onSound} aria-label={sound ? "Turn sound off" : "Turn sound on"} aria-pressed={sound}>
          {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button type="button" className="lb-icon-btn" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>
      </div>

      {phase === "finished" ? (
        <div className="lb-player-done">
          <div className="lb-done-badge" aria-hidden="true">
            <Check size={40} />
          </div>
          <h2>Nice work.</h2>
          <p>
            {routine.items.length} moves, about {routine.minutes} minutes. Logged for today.
          </p>
          <button type="button" className="lb-btn is-primary" onClick={onClose}>
            Back to LimberFox
          </button>
        </div>
      ) : (
        <div className="lb-player-body">
          <div className="lb-player-main">
            <p className="lb-player-kicker">
              <TypePill type={move.type} />
              {step.item.sets > 1 && <span>Set {step.set} of {step.item.sets}</span>}
              {sideName(step.side) && <span>{sideName(step.side)}</span>}
            </p>
            <h2>{move.name}</h2>

            <div className={`lb-clock is-${phase}`} style={{ "--p": ring }}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle className="lb-clock-track" cx="60" cy="60" r="54" />
                <circle className="lb-clock-fill" cx="60" cy="60" r="54" pathLength="1" />
              </svg>
              <div className="lb-clock-face" aria-live="polite">
                {phase === "idle" && (
                  <>
                    <strong>{timed ? `${step.item.secs}s` : step.item.reps}</strong>
                    <span>{timed ? "hold" : step.item.hold ? `reps, ${step.item.hold} s hold` : "reps"}</span>
                  </>
                )}
                {phase === "held" && (
                  <>
                    <Check size={56} aria-hidden="true" />
                    <span>done, tap Next</span>
                  </>
                )}
                {phase === "work" && timed && (
                  <>
                    <strong>{left}</strong>
                    <span>{paused ? "paused" : "breathe"}</span>
                  </>
                )}
                {phase === "work" && !timed && (
                  <>
                    <strong>{step.item.reps}</strong>
                    <span>{step.item.hold ? `reps, ${step.item.hold} s hold` : "reps, slow and controlled"}</span>
                  </>
                )}
              </div>
            </div>

            <div className="lb-player-controls">
              <button type="button" className="lb-btn" onClick={back} disabled={at === 0} aria-label="Previous">
                <ChevronLeft size={18} />
              </button>
              {!timed ? (
                <button type="button" className="lb-btn is-primary is-wide" onClick={next}>
                  <Check size={18} aria-hidden="true" /> Done
                </button>
              ) : phase === "idle" ? (
                <button type="button" className="lb-btn is-primary is-wide" onClick={startTimer}>
                  <Play size={18} aria-hidden="true" /> Start
                </button>
              ) : phase === "work" ? (
                <button type="button" className="lb-btn is-primary is-wide" onClick={togglePause}>
                  {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />} {paused ? "Resume" : "Pause"}
                </button>
              ) : (
                <button type="button" className="lb-btn is-primary is-wide" onClick={next}>
                  <ChevronRight size={18} aria-hidden="true" /> Next
                </button>
              )}
              <button type="button" className="lb-btn" onClick={next} aria-label="Next">
                <ChevronRight size={18} />
              </button>
            </div>

            {steps[at + 1] && steps[at + 1].i !== step.i && (
              <p className="lb-up-next">Up next: {movesById.get(steps[at + 1].item.id).name}</p>
            )}
          </div>

          <details className="lb-player-how" open={showHow} onToggle={e => setShowHow(e.currentTarget.open)}>
            <summary>How to do it</summary>
            <MoveHow move={move} />
          </details>
        </div>
      )}
    </div>
  );
}
