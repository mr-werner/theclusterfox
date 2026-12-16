import { useCallback, useEffect, useRef, useState } from "react";

import { CONTEST_BALLS, CONTEST_GAPS, MIN_GAP, MODES, RACK, THREE_AT, contestBall, newRun, runShot } from "../model/game.js";
import { MOTION, SPOTS } from "../model/physics.js";
import Court from "./Court";
import { buzzerSound, cheerSound, startSound, threeSound, tickSound } from "./sound";

// One run at the hoop: the arcade minute, the three-point contest, or free
// shooting in practice. Counts down 3-2-1, asks the parent to start the
// clock (the server, in a challenge), then scores every shot the moment it
// leaves your hand, the same way the server does. When time's up (or the
// last contest ball is gone) it waits for the balls to land and hands the
// finished run back.
//
// Props:
//   mode        "arcade" | "threes" | "free"
//   onStart()   → Promise<boolean>: whether the clock can start
//   onShot(at, swipe)   each shot, as it's taken
//   onDone(run) when the run is over (or you stop free shooting)
//   others      [{ name, score, left }] other players shooting right now
//   best        the score to beat (shown on the board, labelled bestLabel)

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;

// Short messages as the arcade hoop changes what it's doing.
const MOTION_NOTES = [
  { from: MOTION.sideFrom - 1, to: MOTION.sideFrom + 2.5, text: "The hoop's on the move! Lead your shot" },
  { from: MOTION.deepFrom - 1, to: MOTION.deepFrom + 2.5, text: "Now it's moving in and out too" },
];

export default function Shootout({ mode = "arcade", onStart, onShot, onDone, others = [], best = 0, bestLabel = "Best", onQuit }) {
  const timed = mode !== "free";
  const threes = mode === "threes";
  const seconds = MODES[mode].seconds;
  const [phase, setPhase] = useState("count"); // count → play → over
  const [count, setCount] = useState(3);
  const [shown, setShown] = useState(0); // the score on the board (goes up as balls drop)
  const [left, setLeft] = useState(seconds);
  const [pops, setPops] = useState([]);
  const run = useRef(newRun(0, mode));
  const [stats, setStats] = useState(() => newRun(0, mode));
  const t0 = useRef(0);
  const ended = useRef(false);

  // 3, 2, 1, go.
  useEffect(() => {
    if (phase !== "count") return undefined;
    if (count > 0) {
      tickSound();
      const t = setTimeout(() => setCount((c) => c - 1), 750);
      return () => clearTimeout(t);
    }
    let stop = false;
    Promise.resolve(onStart?.()).then((ok) => {
      if (stop) return;
      if (ok === false) {
        onQuit?.();
        return;
      }
      startSound();
      t0.current = performance.now();
      setPhase("play");
    });
    return () => {
      stop = true;
    };
  }, [phase, count, onStart, onQuit]);

  const finish = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    setPhase("over");
    // Let the balls still in the air land before showing the result.
    setTimeout(() => onDone?.(run.current), 2400);
  }, [onDone]);

  // The clock.
  useEffect(() => {
    if (phase !== "play" || !timed) return undefined;
    let lastWhole = seconds;
    const id = setInterval(() => {
      const el = (performance.now() - t0.current) / 1000;
      const rem = Math.max(0, seconds - el);
      const whole = Math.ceil(rem);
      setLeft(rem);
      if (whole !== lastWhole) {
        if (mode === "arcade" && whole === seconds - THREE_AT) threeSound();
        else if (whole <= 5 && whole > 0) tickSound();
        lastWhole = whole;
      }
      if (rem <= 0) {
        buzzerSound();
        finish();
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, timed, seconds, mode, finish]);

  const clock = useCallback(() => (phase !== "count" && t0.current ? (performance.now() - t0.current) / 1000 : null), [phase]);

  const shoot = useCallback(
    (swipe) => {
      if (phase !== "play") return null;
      const at = Math.round(((performance.now() - t0.current) / 1000) * 1000) / 1000;
      if (at >= seconds) return null;
      let result;
      try {
        result = runShot(run.current, { at, swipe });
      } catch {
        return null;
      }
      run.current = result.run;
      setStats(result.run);
      onShot?.(at, result.shot.swipe);
      if (threes && result.run.shots >= CONTEST_BALLS) finish();
      return result.shot;
    },
    [phase, seconds, threes, onShot, finish],
  );

  const basket = useCallback(
    (pts) => {
      setShown((s) => s + pts);
      const id = Math.random();
      const special = (mode === "arcade" && pts === 3) || (mode === "threes" && pts === 2);
      setPops((p) => [...p.slice(-3), { id, pts, special }]);
      setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 900);
      try {
        navigator.vibrate?.(special ? [20, 40, 20] : 15);
      } catch {
        // fine
      }
    },
    [mode],
  );

  useEffect(() => {
    if (phase === "over" && timed && run.current.made > 0) cheerSound();
  }, [phase, timed]);

  const elapsed = seconds - left;
  const threeTime = mode === "arcade" && phase === "play" && left <= seconds - THREE_AT;
  const motionNote = mode === "arcade" && phase === "play" && !threeTime ? MOTION_NOTES.find((m) => elapsed >= m.from && elapsed < m.to) : null;
  const pct = stats.shots ? Math.round((stats.made / stats.shots) * 100) : 0;
  const next = stats.shots;
  const ball = threes && next < CONTEST_BALLS ? contestBall(next) : null;
  // In the contest the next ball takes a moment to grab, longer between racks.
  const gap = threes ? (next % RACK === 0 ? CONTEST_GAPS.rack : CONTEST_GAPS.ball) : MIN_GAP;
  const big = (n) => String(n).padStart(2, "0");

  return (
    <main className={`hf-stage${threeTime ? " is-three" : ""}`}>
      <Court mode={mode} canShoot={phase === "play" && (!threes || next < CONTEST_BALLS)} gap={gap} n={next} clock={clock} onShot={shoot} onBasket={basket} />

      <div className="hf-hud">
        <div className="hf-board">
          <div className="hf-led">
            <span className="hf-led-label">Score</span>
            <span className="hf-led-num">{big(shown)}</span>
          </div>
          {timed ? (
            <div className={`hf-led hf-led--time${left <= 10 && phase === "play" ? " is-hot" : ""}`}>
              <span className="hf-led-label">Time</span>
              <span className="hf-led-num">{phase === "count" ? fmt(seconds) : fmt(Math.ceil(left))}</span>
            </div>
          ) : (
            <div className="hf-led hf-led--time">
              <span className="hf-led-label">Made</span>
              <span className="hf-led-num">
                {stats.made}/{stats.shots}
              </span>
            </div>
          )}
          <div className="hf-led">
            <span className="hf-led-label">{timed ? bestLabel : "Streak"}</span>
            <span className="hf-led-num">{big(timed ? best : stats.streak)}</span>
          </div>
        </div>

        {threes && <RackDots balls={stats.balls} />}

        {others.length > 0 && (
          <div className="hf-others">
            {others.map((o) => (
              <span key={o.name} className="hf-other">
                {o.name} <b>{o.score}</b> <i>{fmt(o.left)}</i>
              </span>
            ))}
          </div>
        )}

        {threeTime && <p className="hf-three">3-point time! Every basket counts 3</p>}
        {motionNote && <p className="hf-three hf-three--move">{motionNote.text}</p>}
        {mode === "arcade" && !threeTime && !motionNote && phase === "play" && stats.shots === 0 && <p className="hf-tip">Swipe up to shoot. A longer swipe shoots farther.</p>}
        {threes && phase === "play" && ball && (
          <p className={`hf-tip${ball.money ? " hf-tip--money" : ""}`}>
            {SPOTS[ball.spot].name} · {ball.money ? "Money ball! Worth 2" : `ball ${(next % RACK) + 1} of 5`}
          </p>
        )}
        {mode === "free" && phase === "play" && stats.shots > 0 && (
          <p className="hf-tip">
            {pct}% made · best streak {stats.bestStreak}
          </p>
        )}
      </div>

      {phase === "count" && (
        <div className="hf-count" key={count}>
          {count > 0 ? count : "Go!"}
        </div>
      )}
      {phase === "over" && timed && <div className="hf-count hf-count--buzz">{threes && stats.shots >= CONTEST_BALLS ? "Done!" : "Time!"}</div>}

      <div className="hf-pops" aria-live="polite">
        {pops.map((p) => (
          <span key={p.id} className={`hf-pop${p.special ? " is-three" : ""}`}>
            +{p.pts}
          </span>
        ))}
      </div>

      {mode === "free" && phase === "play" && (
        <div className="hf-bottom">
          <button className="hf-chip" type="button" onClick={finish}>
            Done shooting
          </button>
        </div>
      )}
    </main>
  );
}

/** The contest's 25 balls, rack by rack: made, missed, still to shoot. */
export function RackDots({ balls = [], small = false }) {
  return (
    <div className={`hf-racks${small ? " hf-racks--small" : ""}`} aria-label={`${balls.filter(Boolean).length} of ${balls.length} made`}>
      {SPOTS.map((s, r) => (
        <span key={s.name} className="hf-rack">
          {Array.from({ length: RACK }, (_, i) => {
            const n = r * RACK + i;
            const state = n < balls.length ? (balls[n] ? "made" : "miss") : "left";
            return <i key={i} className={`is-${state}${i === RACK - 1 ? " is-money" : ""}`} />;
          })}
        </span>
      ))}
    </div>
  );
}
