import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Beer, Check, Copy, MessageCircle, RotateCcw, Share2, Shuffle, Target, Wind } from "lucide-react";

import AppBar from "../../components/AppBar";
import { NAME_KEY, read, recentGames, useCupGame, write } from "./state/useCupGame";
import { WIND_LEVELS } from "./model/game";
import Practice from "./components/Practice";
import DrinksPicker from "./components/DrinksPicker";
import { windMph } from "./model/physics";
import Table from "./components/Table";
import { ThrowControls, ThrowGuide } from "./components/ThrowControls";
import { useThrowSetup } from "./state/useThrowSetup";
import { missHint } from "./model/hint";
import Rerack from "./components/Rerack";
import RackMini from "./components/RackMini";
import { turnSound, unlockSound, winSound } from "./components/sound";
import "./cup.css";
import "./identity.css";

export default function CupPage() {
  const [params] = useSearchParams();
  const code = (params.get("g") || "").toLowerCase();
  if (params.get("practice")) return <PracticePage drinks={params.get("drinks")} wind={params.get("wind")} />;
  return <CupGame key={code} code={code} />;
}

function CupGame({ code }) {
  const cup = useCupGame(code);
  const { game, error, setError, offline, gone } = cup;
  useWakeLock(Boolean(game && game.me >= 0 && game.phase !== "done"));

  return (
    <div className={`cf${game && game.phase !== "waiting" && code && !gone ? " cf-playing" : ""}`} onPointerDown={unlockSound}>
      <AppBar appId="cupfox" />
      {offline && <p className="cf-banner">Reconnecting…</p>}
      {error && (
        <p className="cf-error" role="alert" onClick={() => setError(null)}>
          {error}
        </p>
      )}
      {!code || gone ? (
        <Start cup={cup} />
      ) : !game ? (
        <p className="cf-muted cf-center cf-pad">Finding the game…</p>
      ) : game.phase === "waiting" ? (
        game.me === 0 ? <Invite cup={cup} game={game} /> : <Join cup={cup} game={game} />
      ) : (
        <Play cup={cup} game={game} />
      )}
    </div>
  );
}

const savedName = () => {
  try {
    return window.localStorage.getItem(NAME_KEY) || "";
  } catch {
    return "";
  }
};
const saveName = (name) => {
  try {
    window.localStorage.setItem(NAME_KEY, name.trim());
  } catch {
    // fine
  }
};

function Start({ cup }) {
  const [name, setName] = useState(savedName);
  const [wind, setWind] = useState(() => read("cupfox-wind-v1") || "light");
  const [drinks, setDrinks] = useState(() => read("cupfox-drinks-v1") ?? 0);
  const navigate = useNavigate();
  const recent = recentGames();
  useEffect(() => write("cupfox-drinks-v1", drinks), [drinks]);

  async function submit(event) {
    event.preventDefault();
    saveName(name);
    write("cupfox-wind-v1", wind);
    const code = await cup.create({ name, wind });
    if (code) navigate(`/cup?g=${code}`);
  }

  return (
    <main className="cf-wrap">
      <section className="cf-hero">
        <div className="cf-hero-cups" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} />
          ))}
        </div>
        <h1>CupFox</h1>
        <p>Cup pong against a friend, phone to phone. Swipe to throw, call your cups, beat the wind.</p>
      </section>

      <form className="cf-card" onSubmit={submit}>
        <h2>Start a game</h2>
        <label>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" placeholder="What your friend sees" required />
        </label>
        <fieldset className="cf-seg">
          <legend>Wind</legend>
          {Object.entries(WIND_LEVELS).map(([id, w]) => (
            <button key={id} type="button" className={wind === id ? "is-on" : ""} onClick={() => setWind(id)}>
              {w.label}
            </button>
          ))}
        </fieldset>
        <button className="cf-btn" disabled={cup.busy || !name.trim()}>
          Make a game link
        </button>
        <p className="cf-muted">You'll get a link to text to a friend. The game starts when they open it.</p>
      </form>

      <section className="cf-card">
        <h2>Practice alone</h2>
        <p className="cf-muted">No opponent, just you and a rack. Each drink makes your hand shakier. Start sober, or set where you're at, and tap Have a drink as you go.</p>
        <DrinksPicker value={drinks} onChange={setDrinks} />
        <button type="button" className="cf-btn cf-btn--ghost" onClick={() => navigate(`/cup?practice=1&drinks=${drinks}&wind=${wind}`)}>
          <Beer size={18} /> Start practice
        </button>
      </section>

      {recent.length > 0 && (
        <section className="cf-card">
          <h2>Your games</h2>
          {recent.map((g) => (
            <button key={g.code} type="button" className="cf-recent" onClick={() => navigate(`/cup?g=${g.code}`)}>
              <span>{g.vs ? `vs ${g.vs}` : "Waiting for a friend"}</span>
              <span className="cf-muted">{new Date(g.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
            </button>
          ))}
        </section>
      )}

      <HowToPlay />
    </main>
  );
}

function PracticePage({ drinks, wind }) {
  return (
    <div className="cf cf-playing" onPointerDown={unlockSound}>
      <AppBar appId="cupfox" />
      <Practice drinks={Number(drinks) || 0} wind={WIND_LEVELS[wind] ? wind : "light"} />
    </div>
  );
}

function HowToPlay() {
  return (
    <details className="cf-card cf-rules">
      <summary>How to play</summary>
      <ul>
        <li>
          <b>Throw:</b> put your finger on the ball and swipe up. A longer swipe throws farther; swipe left or right to aim. Bend your swipe to curve the ball.
        </li>
        <li>
          <b>Take turns:</b> one ball each, back and forth. A made cup comes off the table.
        </li>
        <li>
          <b>Call it:</b> tap a cup before you throw. Make that exact cup and you get the ball back. Land in a different cup and it doesn't count.
        </li>
        <li>
          <b>Bounce shot:</b> turn on Bounce and throw down at the table. If it bounces in, that's 2 cups (your friend picks the second) and the ball back.
        </li>
        <li>
          <b>Block:</b> when a bounce shot comes at you, tap the ball to swat it. Any of your cups you hit come off. Blocking a shot that didn't bounce is a foul: you pull a cup.
        </li>
        <li>
          <b>Rerack:</b> twice a game, on your turn, move the cups you're shooting at anywhere you like.
        </li>
        <li>
          <b>Rebuttal:</b> clear the table and your friend keeps throwing until they miss. If they make every cup left, it's overtime: 3 cups each, no reracks, and it keeps going until someone wins.
        </li>
        <li>
          <b>Pressure:</b> the more cups your friend makes on you, the shakier your hand gets. Watch the ball wobble and time your throw.
        </li>
        <li>
          <b>Wind:</b> it changes every throw. Check the arrow and aim into it.
        </li>
      </ul>
    </details>
  );
}

function Invite({ cup, game }) {
  const url = `${window.location.origin}/cup?g=${game.code}`;
  const host = game.players[0]?.name ?? "A friend";
  const text = `${host} challenged you to cup pong on CupFox. Tap to play: ${url}`;
  const [copied, setCopied] = useState(false);
  // On iPhone the body goes after "&", on Android after "?". This form works on both.
  const sms = `sms:?&body=${encodeURIComponent(text)}`;

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: "CupFox", text: `${host} challenged you to cup pong on CupFox.`, url });
        return;
      }
    } catch {
      return;
    }
    copy();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  return (
    <main className="cf-wrap">
      <section className="cf-card cf-center">
        <div className="cf-hero-cups cf-hero-cups--small" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} />
          ))}
        </div>
        <h2>Send this link to a friend</h2>
        <p className="cf-muted">The game starts as soon as they open it. Keep this page open.</p>
        <code className="cf-link">{url}</code>
        <div className="cf-col">
          <a className="cf-btn" href={sms}>
            <MessageCircle size={18} /> Text it
          </a>
          {navigator.share && (
            <button className="cf-btn cf-btn--ghost" type="button" onClick={share}>
              <Share2 size={18} /> Share…
            </button>
          )}
          <button className="cf-btn cf-btn--ghost" type="button" onClick={copy}>
            {copied ? <Check size={18} /> : <Copy size={18} />} {copied ? "Copied" : "Copy link"}
          </button>
        </div>
        <p className="cf-waiting">
          <span className="cf-dot" /> Waiting for your friend…
        </p>
      </section>
      <section className="cf-card">
        <fieldset className="cf-seg">
          <legend>Wind</legend>
          {Object.entries(WIND_LEVELS).map(([id, w]) => (
            <button key={id} type="button" className={game.settings.wind === id ? "is-on" : ""} onClick={() => cup.send({ type: "settings", wind: id })}>
              {w.label}
            </button>
          ))}
        </fieldset>
      </section>
      <HowToPlay />
    </main>
  );
}

function Join({ cup, game }) {
  const [name, setName] = useState(savedName);
  const host = game.players[0]?.name ?? "A friend";
  return (
    <main className="cf-wrap">
      <section className="cf-hero">
        <div className="cf-hero-cups" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} />
          ))}
        </div>
        <h1>{host} challenged you</h1>
        <p>Cup pong, phone to phone. {WIND_LEVELS[game.settings.wind]?.label ?? "Breezy"} conditions.</p>
      </section>
      <form
        className="cf-card"
        onSubmit={(e) => {
          e.preventDefault();
          saveName(name);
          cup.join(name);
        }}
      >
        <label>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" required />
        </label>
        <button className="cf-btn" disabled={cup.busy || !name.trim()}>
          Accept and play
        </button>
      </form>
      <HowToPlay />
    </main>
  );
}

function Play({ cup, game }) {
  const navigate = useNavigate();
  const [called, setCalled] = useState(null);
  const [rerack, setRerack] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [shownN, setShownN] = useState(game.last?.n ?? 0);
  const setup = useThrowSetup();
  const me = game.me;
  const watching = me < 0;
  const you = watching ? 0 : me;
  const them = 1 - you;
  const name = (seat) => (seat === me ? "You" : game.players[seat]?.name ?? "Friend");
  const myTurn = !watching && game.turn?.seat === me && (game.phase === "play" || game.phase === "rebuttal");
  // Hold the next move until the newest throw has finished flying.
  const pendingReplay = (game.last?.n ?? 0) > shownN;
  const pending = game.pending;
  const canThrow = myTurn && !pending && !pendingReplay && !replaying && !rerack;
  // Pulling one of your own cups (after a bounce shot goes in, or a foul).
  const picking = !watching && pending?.stage === "choose" && pending.defender === me && !pendingReplay && !replaying;

  const sendThrow = useCallback(
    async (swipe, n) => {
      setReplaying(true);
      const after = await cup.send({ type: "throw", swipe, called, n });
      if (!after) setReplaying(false);
      setCalled(null);
      return after;
    },
    [cup, called],
  );
  const sendBlock = useCallback((b) => cup.send({ type: "block", ...b }), [cup]);
  const pickCup = useCallback((id) => cup.send({ type: "giveCup", cup: id }), [cup]);
  const replayDone = useCallback((n) => {
    setShownN((s) => Math.max(s, n));
    setReplaying(false);
  }, []);

  // A little nudge when it becomes your throw.
  const wasMine = useRef(myTurn);
  useEffect(() => {
    if (canThrow && !wasMine.current) {
      turnSound();
      try {
        navigator.vibrate?.(30);
      } catch {
        // fine
      }
    }
    wasMine.current = canThrow;
  }, [canThrow]);
  const wonBefore = useRef(game.phase === "done");
  useEffect(() => {
    if (game.phase === "done" && !pendingReplay && !wonBefore.current) {
      wonBefore.current = true;
      if (game.winner === me) winSound();
    }
    if (game.phase !== "done") wonBefore.current = false;
  }, [game.phase, game.winner, me, pendingReplay]);

  // The cups each side has left, and how many it started the period with.
  const theirCupsLeft = game.racks[them].length;
  const myCupsLeft = game.racks[you].length;
  const wind = game.turn?.wind ?? { x: 0, z: 0 };
  // Wind is given from the thrower's end; turn it to the way you're looking.
  const flip = game.turn && game.turn.seat !== you ? -1 : 1;
  const windAngle = (Math.atan2(wind.x * flip, wind.z * flip) * 180) / Math.PI;
  const mph = windMph(wind);
  const pressure = game.pressure[you] ?? 0;
  const lastLine = game.history[game.history.length - 1];
  // After your own miss, a tip on what to change.
  const hint =
    !watching && !pendingReplay && !replaying && game.last?.seat === me && game.last.blocked === false && game.last.made == null && !game.last.knocked?.length
      ? missHint(game.last)
      : null;
  const showDone = game.phase === "done" && !pendingReplay && !replaying;

  let status;
  if (watching) status = `You're watching ${game.players[0]?.name} vs ${game.players[1]?.name}.`;
  else if (game.phase === "done") status = game.winner === me ? "You win!" : `${name(game.winner)} wins.`;
  else if ((pendingReplay || replaying) && pending?.stage === "block" && pending.defender === me)
    status = game.last?.bounce ? "Bounce shot! Tap the ball to block it." : "Incoming! (Blocking a shot that didn't bounce is a foul.)";
  else if (pendingReplay || replaying) status = game.last?.seat === me || !game.last ? "Throwing…" : `${name(game.last?.seat)} threw…`;
  else if (picking) status = pending.reason === "foul" ? "Foul! Tap one of your cups to pull it." : "They bounced it in. Tap one of your cups to pull it.";
  else if (pending?.stage === "choose") status = `${name(pending.defender)} is picking a cup to pull…`;
  else if (pending?.stage === "block") status = `Waiting for ${name(pending.defender)}…`;
  else if (myTurn && game.phase === "rebuttal") status = "Rebuttal! Make every cup left to force overtime. Miss and it's over.";
  else if (myTurn) status = called != null ? "Cup called. Swipe up to throw." : "Your throw: swipe up. Tap a cup first to call it.";
  else if (game.phase === "rebuttal") status = `${name(game.turn.seat)} is on a rebuttal…`;
  else status = `${name(game.turn?.seat)} is throwing…`;

  return (
    <main className="cf-stage">
      <Table
        game={game}
        canThrow={canThrow && !setup.guide}
        called={called}
        stand={setup.stand}
        bounce={setup.bounce}
        picking={picking}
        onCall={setCalled}
        onThrow={sendThrow}
        onReplayDone={replayDone}
        onBlock={sendBlock}
        onPick={pickCup}
      />

      <div className="cf-hud">
      <div className="cf-hud-top">
        <div className={`cf-score${game.turn?.seat === you ? " is-turn" : ""}`}>
          <span className="cf-score-name">{watching ? game.players[0]?.name : "You"}</span>
          <span className="cf-score-cups">{theirCupsLeft} to go</span>
          <RackMini cups={game.racks[them]} ot={game.ot} label={`${game.players[them]?.name ?? "Their"} cups: ${theirCupsLeft} left`} />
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
          {game.ot > 0 && <span className="cf-ot">OT{game.ot > 1 ? ` ${game.ot}` : ""}</span>}
        </div>
        <div className={`cf-score cf-score--them${game.turn?.seat === them ? " is-turn" : ""}`}>
          <span className="cf-score-name">
            {game.players[them]?.name}
            {game.players[them]?.away ? " (away)" : ""}
          </span>
          <span className="cf-score-cups">{myCupsLeft} to go</span>
          <RackMini cups={game.racks[you]} ot={game.ot} near label={`${watching ? game.players[0]?.name : "Your"} cups: ${myCupsLeft} left`} />
        </div>
      </div>

      {!watching && game.phase !== "done" && (
        <div className="cf-pressure" title="The more cups your friend makes, the shakier your hand">
          <span>Hand</span>
          <span className="cf-meter">
            <span style={{ width: `${Math.round(pressure * 100)}%` }} />
          </span>
          <span>{pressure < 0.2 ? "steady" : pressure < 0.5 ? "a bit shaky" : pressure < 0.8 ? "shaky" : "trembling"}</span>
        </div>
      )}

      <div className="cf-hud-mid">
        <p className="cf-status">{status}</p>
        {hint ? <p className="cf-last cf-hint">{hint}</p> : lastLine && !canThrow && <p className="cf-last">{lastLine}</p>}
      </div>
      </div>

      <div className="cf-hud-bottom">
        {canThrow && <ThrowControls setup={setup} />}
        {canThrow && (
          <div className="cf-row">
            {called != null && (
              <button className="cf-chip" type="button" onClick={() => setCalled(null)}>
                <Target size={15} /> Clear call
              </button>
            )}
            {game.phase === "play" && !game.ot && game.reracks[me] > 0 && (
              <button className="cf-chip" type="button" onClick={() => setRerack(true)}>
                <Shuffle size={15} /> Rerack ({game.reracks[me]} left)
              </button>
            )}
          </div>
        )}
      </div>

      {setup.guide && !watching && <ThrowGuide versus onClose={setup.closeGuide} />}

      {rerack && (
        <Rerack
          cups={game.racks[them]}
          left={game.reracks[me]}
          onCancel={() => setRerack(false)}
          onSave={async (spots) => Boolean(await cup.send({ type: "rerack", cups: spots }))}
        />
      )}

      {showDone && (
        <div className="cf-sheet">
          <div className="cf-sheet-card cf-center">
            <h2 className="cf-big">{watching ? `${name(game.winner)} wins` : game.winner === me ? "You win! 🦊" : `${name(game.winner)} wins`}</h2>
            <p className="cf-muted">{game.ot ? `After ${game.ot === 1 ? "overtime" : `${game.ot} overtimes`}.` : "In regulation."}</p>
            <p>
              Series: {watching ? game.players[0]?.name : "You"} {game.wins[you]} – {game.wins[them]} {game.players[them]?.name}
            </p>
            {!watching && (
              <button className="cf-btn" type="button" onClick={() => cup.send({ type: "rematch" })}>
                <RotateCcw size={18} /> Rematch
              </button>
            )}
            <button className="cf-link" type="button" onClick={() => navigate("/cup")}>
              New game with someone else
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

// Keep the screen on while a game is going.
function useWakeLock(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    let lock = null;
    let gone = false;
    const get = async () => {
      try {
        if (document.visibilityState === "visible") lock = await navigator.wakeLock.request("screen");
        if (gone) lock?.release();
      } catch {
        // Not allowed here: the screen just sleeps as usual.
      }
    };
    get();
    document.addEventListener("visibilitychange", get);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", get);
      lock?.release().catch(() => {});
    };
  }, [on]);
}
