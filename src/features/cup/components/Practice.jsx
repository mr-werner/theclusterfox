import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RotateCcw, Shuffle, Target, Wind } from "lucide-react";

import { MAX_DRINKS, drinksPressure, newPractice, practiceReset, practiceRerack, practiceThrow, START_CUPS } from "../model/game.js";
import { windMph } from "../model/physics.js";
import Table from "./Table";
import { ThrowControls, ThrowGuide } from "./ThrowControls";
import { useThrowSetup } from "../state/useThrowSetup";
import { missHint } from "../model/hint.js";
import Rerack from "./Rerack";
import DrinksPicker from "./DrinksPicker";
import { gulpSound, winSound } from "./sound";

const drinkToast = (n) =>
  n === 1 ? "Cheers! 1 drink. Your hand's a touch looser." : n <= 4 ? `${n} drinks. Feeling it a little.` : n <= 7 ? `${n} drinks. Getting shaky…` : `${n} drinks. Good luck with that.`;

// Practice: just you and a rack, on this phone only (nothing goes to the
// server). Drinks set how shaky your hand is. Rerack as often as you like.

export default function Practice({ drinks, wind }) {
  const navigate = useNavigate();
  const [game, setGame] = useState(() => newPractice({ drinks, wind, seed: Math.floor(Math.random() * 2 ** 31) }));
  const [called, setCalled] = useState(null);
  const [flying, setFlying] = useState(false);
  const [rerack, setRerack] = useState(false);
  const [toast, setToast] = useState(null);
  const setup = useThrowSetup();
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);
  const canThrow = game.phase === "play" && !flying && !rerack;

  const onThrow = useCallback(
    (swipe) => {
      const next = practiceThrow(game, { swipe, called });
      setFlying(true);
      setCalled(null);
      setGame(next);
      return next;
    },
    [game, called],
  );
  const onReplayDone = useCallback(() => {
    setFlying(false);
    if (game.phase === "done") winSound();
  }, [game.phase]);
  const setDrinks = (d) => {
    setGame((g) => ({ ...g, drinks: d, pressure: [drinksPressure(d), 0] }));
    try {
      window.localStorage.setItem("cupfox-drinks-v1", JSON.stringify(d));
    } catch {
      // fine
    }
  };

  const left = game.racks[1].length;
  const mph = windMph(game.turn.wind);
  const windAngle = (Math.atan2(game.turn.wind.x, game.turn.wind.z) * 180) / Math.PI;
  const s = game.stats;
  const pct = s.throws ? Math.round((s.made / s.throws) * 100) : 0;
  const lastLine = game.history[game.history.length - 1];
  const hint = !flying && game.last && game.last.made == null ? missHint(game.last) : null;

  return (
    <main className="cf-stage">
      <Table
        game={game}
        canThrow={canThrow && !setup.guide}
        called={called}
        stand={setup.stand}
        bounce={setup.bounce}
        onCall={setCalled}
        onThrow={onThrow}
        onReplayDone={onReplayDone}
      />

      <div className="cf-hud">
      <div className="cf-hud-top">
        <div className="cf-score is-turn">
          <span className="cf-score-name">Practice</span>
          <span className="cf-score-cups">
            {game.throws} {game.throws === 1 ? "throw" : "throws"}
            {s.throws ? ` · ${pct}% made` : ""}
          </span>
          <span className="cf-dots" aria-hidden="true">
            {Array.from({ length: START_CUPS }, (_, i) => (
              <i key={i} className={i < left ? "is-on" : ""} />
            ))}
          </span>
        </div>
        <div className="cf-wind" title="Wind for this throw">
          <Wind size={14} className="cf-wind-icon" />
          {mph ? (
            <>
              <span className="cf-wind-arrow" style={{ transform: `rotate(${windAngle}deg)` }}>
                ↑
              </span>
              <span>{mph} mph</span>
            </>
          ) : (
            <span>Calm</span>
          )}
        </div>
        <div className="cf-score cf-score--them cf-score--drinks">
          <DrinksPicker value={game.drinks} onChange={setDrinks} compact />
        </div>
      </div>

      <div className="cf-hud-mid">
        <p className="cf-status">
          {flying ? "Throwing…" : called != null ? "Cup called. Swipe up to throw." : "Swipe up to throw. Tap a cup first to call it."}
        </p>
        {toast ? <p className="cf-last">{toast}</p> : hint ? <p className="cf-last cf-hint">{hint}</p> : lastLine && !canThrow && <p className="cf-last">{lastLine}</p>}
      </div>
      </div>

      <div className="cf-hud-bottom">
        {canThrow && <ThrowControls setup={setup} />}
        {canThrow && (
          <div className="cf-row">
            {game.phase === "play" && (
              <button
                className="cf-chip cf-drink-chip"
                type="button"
                disabled={game.drinks >= MAX_DRINKS}
                onClick={() => {
                  setDrinks(game.drinks + 1);
                  gulpSound();
                  setToast(drinkToast(game.drinks + 1));
                }}
              >
                🍺 {game.drinks >= MAX_DRINKS ? "That's plenty" : "Have a drink"}
              </button>
            )}
            {called != null && (
              <button className="cf-chip" type="button" onClick={() => setCalled(null)}>
                <Target size={15} /> Clear call
              </button>
            )}
            <button className="cf-chip" type="button" onClick={() => setRerack(true)}>
              <Shuffle size={15} /> Rerack
            </button>
            <button className="cf-chip" type="button" onClick={() => setGame((g) => practiceReset(g))}>
              <RotateCcw size={15} /> New rack
            </button>
          </div>
        )}
      </div>

      {setup.guide && <ThrowGuide onClose={setup.closeGuide} />}

      {rerack && (
        <Rerack
          cups={game.racks[1]}
          left={Infinity}
          onCancel={() => setRerack(false)}
          onSave={async (spots) => {
            setGame((g) => practiceRerack(g, spots));
            return true;
          }}
        />
      )}

      {game.phase === "done" && !flying && (
        <div className="cf-sheet">
          <div className="cf-sheet-card cf-center">
            <h2 className="cf-big">Rack cleared! 🦊</h2>
            <p>
              {START_CUPS} cups in {game.throws} throws ({Math.round((START_CUPS / game.throws) * 100)}%) with {game.drinks} {game.drinks === 1 ? "drink" : "drinks"}.
            </p>
            <p className="cf-muted">
              All practice: {s.made} of {s.throws} made{s.called ? `, ${s.calledMade} of ${s.called} called cups` : ""}.
            </p>
            <DrinksPicker value={game.drinks} onChange={setDrinks} />
            <button className="cf-btn" type="button" onClick={() => setGame((g) => practiceReset(g))}>
              <RotateCcw size={18} /> Go again
            </button>
            <button className="cf-link" type="button" onClick={() => navigate("/cup")}>
              Challenge a friend instead
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
