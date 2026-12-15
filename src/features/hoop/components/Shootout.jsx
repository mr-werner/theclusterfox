import { useCallback, useEffect, useRef, useState } from "react";

import { newRun, runShot, ROUND_SECONDS, THREE_AT } from "../model/game.js";
import Court from "./Court";
import { buzzerSound, cheerSound, startSound, threeSound, tickSound } from "./sound";

// One minute at the hoop (or free shooting in practice). Counts down 3-2-1,
// asks the parent to start the clock (the server, in a challenge), then
// scores every shot the moment it leaves your hand, the same way the server
// does. When the buzzer goes it waits for the last balls to land and hands
// the finished run back.
//
// Props:
//   timed       true for the one-minute game, false for free shooting
//   onStart()   → Promise<boolean>: whether the clock can start
//   onShot(at, swipe)   each shot, as it's taken
//   onDone(run) when the minute is over (or you stop free shooting)
//   others      [{ name, score, left }] other players shooting right now
//   best        the score to beat (shown on the board, labelled bestLabel)

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;

export default function Shootout({ timed = true, onStart, onShot, onDone, others = [], best = 0, bestLabel = "Best", onQuit }) {
  const [phase, setPhase] = useState("count"); // count → play → over
  const [count, setCount] = useState(3);
  const [shown, setShown] = useState(0); // the score on the board (goes up as balls drop)
  const [left, setLeft] = useState(ROUND_SECONDS);
  const [pops, setPops] = useState([]);
  const run = useRef(newRun(0));
  const [stats, setStats] = useState(() => newRun(0));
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
    setTimeout(() => onDone?.(run.current), 2200);
  }, [onDone]);

  // The clock.
  useEffect(() => {
    if (phase !== "play" || !timed) return undefined;
    let lastWhole = ROUND_SECONDS;
    const id = setInterval(() => {
      const el = (performance.now() - t0.current) / 1000;
      const rem = Math.max(0, ROUND_SECONDS - el);
      const whole = Math.ceil(rem);
      setLeft(rem);
      if (whole !== lastWhole) {
        if (whole === ROUND_SECONDS - THREE_AT) threeSound();
        else if (whole <= 5 && whole > 0) tickSound();
        lastWhole = whole;
      }
      if (rem <= 0) {
        buzzerSound();
        finish();
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase, timed, finish]);

  const shoot = useCallback(
    (swipe) => {
      if (phase !== "play") return null;
      const at = Math.round(((performance.now() - t0.current) / 1000) * 1000) / 1000;
      if (timed && at >= ROUND_SECONDS) return null;
      let result;
      try {
        result = runShot(run.current, { at, swipe }, { limit: timed });
      } catch {
        return null;
      }
      run.current = result.run;
      setStats(result.run);
      onShot?.(at, result.shot.swipe);
      return result.shot;
    },
    [phase, timed, onShot],
  );

  const basket = useCallback((pts) => {
    setShown((s) => s + pts);
    const id = Math.random();
    setPops((p) => [...p.slice(-3), { id, pts }]);
    setTimeout(() => setPops((p) => p.filter((x) => x.id !== id)), 900);
    try {
      navigator.vibrate?.(pts === 3 ? [20, 40, 20] : 15);
    } catch {
      // fine
    }
  }, []);

  useEffect(() => {
    if (phase === "over" && timed && run.current.made > 0) cheerSound();
  }, [phase, timed]);

  const threeTime = timed && phase === "play" && left <= ROUND_SECONDS - THREE_AT;
  const pct = stats.shots ? Math.round((stats.made / stats.shots) * 100) : 0;

  return (
    <main className={`hf-stage${threeTime ? " is-three" : ""}`}>
      <Court canShoot={phase === "play"} onShot={shoot} onBasket={basket} />

      <div className="hf-hud">
        <div className="hf-board">
          <div className="hf-led">
            <span className="hf-led-label">Score</span>
            <span className="hf-led-num">{String(shown).padStart(2, "0")}</span>
          </div>
          {timed ? (
            <div className={`hf-led hf-led--time${left <= 10 && phase === "play" ? " is-hot" : ""}`}>
              <span className="hf-led-label">Time</span>
              <span className="hf-led-num">{phase === "count" ? fmt(ROUND_SECONDS) : fmt(Math.ceil(left))}</span>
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
            <span className="hf-led-num">{String(timed ? best : stats.streak).padStart(2, "0")}</span>
          </div>
        </div>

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
        {!threeTime && phase === "play" && stats.shots === 0 && <p className="hf-tip">Swipe up to shoot. A longer swipe shoots farther.</p>}
        {!timed && phase === "play" && stats.shots > 0 && (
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
      {phase === "over" && timed && <div className="hf-count hf-count--buzz">Time!</div>}

      <div className="hf-pops" aria-live="polite">
        {pops.map((p) => (
          <span key={p.id} className={`hf-pop${p.pts === 3 ? " is-three" : ""}`}>
            +{p.pts}
          </span>
        ))}
      </div>

      {!timed && phase === "play" && (
        <div className="hf-bottom">
          <button className="hf-chip" type="button" onClick={finish}>
            Done shooting
          </button>
        </div>
      )}
    </main>
  );
}
