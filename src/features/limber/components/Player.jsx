import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";

import { movesById } from "../data/moves";
import { MoveHow, TypePill } from "./MoveCard";

const READY_SECS = 5;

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

/** Walks through a routine: timers for holds, a Done button for reps. */
export default function Player({ routine, sound, onSound, onClose, onFinish }) {
  const steps = useMemo(() => stepsOf(routine), [routine]);
  const [at, setAt] = useState(0);
  // phase: idle (waiting for the first tap), ready (short countdown), work, finished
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

  useWakeLock(phase === "ready" || phase === "work");

  const begin = useCallback((idx, ph) => {
    const s = steps[idx];
    const secs = ph === "ready" ? READY_SECS : s.item.secs;
    setAt(idx);
    setPhase(ph);
    setPaused(false);
    setEndsAt(secs ? Date.now() + secs * 1000 : null);
    setLeft(secs ?? null);
  }, [steps]);

  const finish = useCallback(() => {
    setPhase("finished");
    setEndsAt(null);
    if (sound) beep(660, 400);
    if (!finished.current) {
      finished.current = true;
      onFinish?.();
    }
  }, [onFinish, sound]);

  const next = useCallback(() => {
    if (at + 1 >= steps.length) return finish();
    if (sound) beep(880);
    // A new move gets a short countdown to get into position; so does a
    // timed hold, so it doesn't start before you're there.
    const n = steps[at + 1];
    const needsReady = n.i !== step.i || n.item.secs;
    if (n.i !== step.i) setShowHow(true);
    begin(at + 1, needsReady ? "ready" : "work");
  }, [at, steps, step, begin, finish, sound]);

  const back = () => {
    if (at === 0) return begin(0, "ready");
    if (steps[at - 1].i !== step.i) setShowHow(true);
    begin(at - 1, "ready");
  };

  // The clock: counts down the ready phase and timed holds.
  useEffect(() => {
    if (paused || !endsAt) return undefined;
    const id = window.setInterval(() => {
      const secs = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(secs);
      if (secs <= 3 && secs > 0 && sound && phase === "work") beep(520, 90);
      if (secs > 0) return;
      window.clearInterval(id);
      if (phase === "ready") {
        if (sound) beep(880);
        setPhase("work");
        const s = steps[at];
        setEndsAt(s.item.secs ? Date.now() + s.item.secs * 1000 : null);
        setLeft(s.item.secs ?? null);
      } else if (phase === "work") {
        next();
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [paused, endsAt, phase, at, steps, next, sound]);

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
  const ring = phase === "work" && timed && left != null ? left / total : phase === "ready" && left != null ? left / READY_SECS : 1;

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
                {phase === "ready" && (
                  <>
                    <strong>{left}</strong>
                    <span>get into position</span>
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
              <button type="button" className="lb-btn" onClick={back} disabled={phase === "idle"} aria-label="Back">
                <ChevronLeft size={18} />
              </button>
              {phase === "idle" ? (
                <button type="button" className="lb-btn is-primary is-wide" onClick={() => begin(0, "ready")}>
                  <Play size={18} aria-hidden="true" /> Start
                </button>
              ) : phase === "work" && !timed ? (
                <button type="button" className="lb-btn is-primary is-wide" onClick={next}>
                  <Check size={18} aria-hidden="true" /> Done
                </button>
              ) : (
                <button type="button" className="lb-btn is-primary is-wide" onClick={togglePause}>
                  {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />} {paused ? "Resume" : "Pause"}
                </button>
              )}
              <button type="button" className="lb-btn" onClick={next} aria-label="Skip">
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
