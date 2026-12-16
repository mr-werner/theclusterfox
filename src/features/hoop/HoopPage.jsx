import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, Copy, Crown, MessageCircle, RotateCcw, Share2, Timer, Target, Trophy } from "lucide-react";

import AppBar from "../../components/AppBar";
import { NAME_KEY, read, recentGames, useHoopGame, write } from "./state/useHoopGame";
import { MAX_PLAYERS, MODES, ROUND_SECONDS, standings } from "./model/game";
import Shootout, { RackDots } from "./components/Shootout";
import { unlockSound } from "./components/sound";
import "./hoop.css";
import "./identity.css";

// Best practice scores, one per timed game.
const BEST_KEYS = { arcade: "hoopfox-best-v1", threes: "hoopfox-best-threes-v1" };
const PRACTICE = { timed: "arcade", threes: "threes", free: "free" };
// What each game is called in buttons and invites.
const WHAT = {
  arcade: { turn: "Shoot my minute", short: "one-minute shootout", again: "minute" },
  threes: { turn: "Start my 25 balls", short: "3-point contest", again: "round" },
};

export default function HoopPage() {
  const [params] = useSearchParams();
  const code = (params.get("g") || "").toLowerCase();
  const practice = params.get("practice");
  if (practice) return <PracticePage key={practice} mode={PRACTICE[practice] ?? "arcade"} />;
  return <HoopGame key={code} code={code} />;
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

function HoopGame({ code }) {
  const hoop = useHoopGame(code);
  const { game, error, setError, offline, gone } = hoop;
  const [shooting, setShooting] = useState(false);
  useWakeLock(shooting);

  return (
    <div className={`hf${shooting ? " hf-playing" : ""}`} onPointerDown={unlockSound}>
      <AppBar appId="hoopfox" />
      {offline && <p className="hf-banner">Reconnecting…</p>}
      {error && (
        <p className="hf-error" role="alert" onClick={() => setError(null)}>
          {error}
        </p>
      )}
      {!code || gone ? (
        <Start hoop={hoop} />
      ) : !game ? (
        <p className="hf-muted hf-center hf-pad">Finding the challenge…</p>
      ) : game.me < 0 ? (
        <Join hoop={hoop} game={game} />
      ) : shooting ? (
        <ChallengeRun hoop={hoop} game={game} onDone={() => setShooting(false)} />
      ) : (
        <Lobby hoop={hoop} game={game} onShoot={() => setShooting(true)} />
      )}
    </div>
  );
}

function Start({ hoop }) {
  const [name, setName] = useState(savedName);
  const [mode, setMode] = useState(() => read("hoopfox-mode-v1") || "arcade");
  const navigate = useNavigate();
  const recent = recentGames();
  const best = read(BEST_KEYS.arcade) ?? 0;
  const bestThrees = read(BEST_KEYS.threes) ?? 0;

  async function submit(event) {
    event.preventDefault();
    saveName(name);
    write("hoopfox-mode-v1", mode);
    const code = await hoop.create({ name, mode });
    if (code) navigate(`/hoop?g=${code}`);
  }

  return (
    <main className="hf-wrap">
      <section className="hf-hero">
        <HeroHoop />
        <h1>HoopFox</h1>
        <p>Arcade basketball. Beat the clock while the hoop moves, or take on the 3-point contest.</p>
      </section>

      <section className="hf-card">
        <h2>Practice</h2>
        <p className="hf-muted">Warm up on your own. Nothing is sent anywhere.</p>
        <div className="hf-col">
          <button type="button" className="hf-btn hf-btn--mode" onClick={() => navigate("/hoop?practice=timed")}>
            <Timer size={18} />
            <span>
              Arcade minute<small>60 seconds, a moving hoop, last 10 count 3{best ? ` · best ${best}` : ""}</small>
            </span>
          </button>
          <button type="button" className="hf-btn hf-btn--mode" onClick={() => navigate("/hoop?practice=threes")}>
            <Trophy size={18} />
            <span>
              3-point contest<small>5 racks, 25 balls, money balls worth 2{bestThrees ? ` · best ${bestThrees}` : ""}</small>
            </span>
          </button>
          <button type="button" className="hf-btn hf-btn--ghost" onClick={() => navigate("/hoop?practice=free")}>
            <Target size={18} /> Free shoot, no clock
          </button>
        </div>
      </section>

      <form className="hf-card" onSubmit={submit}>
        <h2>Challenge friends</h2>
        <fieldset className="hf-seg">
          <legend>Game</legend>
          {["arcade", "threes"].map((id) => (
            <button key={id} type="button" className={mode === id ? "is-on" : ""} onClick={() => setMode(id)}>
              {MODES[id].label}
            </button>
          ))}
        </fieldset>
        <label>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" placeholder="What your friends see" required />
        </label>
        <button className="hf-btn" disabled={hoop.busy || !name.trim()}>
          Make a challenge link
        </button>
        <p className="hf-muted">Text the link to one friend or a group chat (up to {MAX_PLAYERS} players). Everyone takes their own turn whenever they open it, and the scores line up on one board.</p>
      </form>

      {recent.length > 0 && (
        <section className="hf-card">
          <h2>Your challenges</h2>
          {recent.map((g) => (
            <button key={g.code} type="button" className="hf-recent" onClick={() => navigate(`/hoop?g=${g.code}`)}>
              <span>{g.vs ? `vs ${g.vs}` : "Waiting for friends"}</span>
              <span className="hf-muted">{new Date(g.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
            </button>
          ))}
        </section>
      )}

      <HowToPlay />
    </main>
  );
}

function HeroHoop() {
  return (
    <div className="hf-hero-hoop" aria-hidden="true">
      <span className="hf-hero-board" />
      <span className="hf-hero-rim" />
      <span className="hf-hero-net" />
      <span className="hf-hero-ball" />
    </div>
  );
}

function HowToPlay() {
  return (
    <details className="hf-card hf-rules">
      <summary>How to play</summary>
      <ul>
        <li>
          <b>Shoot:</b> put your finger anywhere on the lane and swipe up, then let go. A longer swipe shoots harder; lean the swipe left or right to aim. Too short hits the front of the rim, too long bangs off the back.
        </li>
        <li>
          <b>Arcade minute:</b> you get {ROUND_SECONDS} seconds. Shoot as fast as the balls come back. Every basket is 2 points, and in the last 10 seconds the lights go hot and every basket counts 3.
        </li>
        <li>
          <b>The moving hoop:</b> it sits still for 15 seconds, then slides side to side. At 35 seconds it starts moving in and out too. It's the same pattern every time, so watch it and lead your shot: aim where it's going, and swipe shorter when it comes toward you.
        </li>
        <li>
          <b>3-point contest:</b> like the NBA's. Five racks around the arc, from corner to corner, five balls each, {MODES.threes.seconds} seconds. The first four balls on a rack are worth 1; the last one, the striped money ball, is worth 2. A perfect round is 30. It's a real-size hoop from a long way out, so the window is small.
        </li>
        <li>
          <b>Challenges:</b> pick the game, then everybody with the link takes their own turn, whenever suits them. If you shoot at the same time as a friend you'll see their score tick up live. Highest score wins the round.
        </li>
      </ul>
    </details>
  );
}

function InviteButtons({ game }) {
  const url = `${window.location.origin}/hoop?g=${game.code}`;
  const host = game.players[0]?.name ?? "A friend";
  const mine = game.players[game.me]?.run?.score;
  const what = WHAT[game.mode].short;
  const text = mine != null ? `I scored ${mine} in the HoopFox ${what}. Think you can beat it? ${url}` : `${host} challenged you to a ${what} on HoopFox: ${url}`;
  const [copied, setCopied] = useState(false);
  // On iPhone the body goes after "&", on Android after "?". This form works on both.
  const sms = `sms:?&body=${encodeURIComponent(text)}`;

  async function share() {
    try {
      await navigator.share({ title: "HoopFox", text: text.replace(url, "").trim(), url });
    } catch {
      // closed the sheet
    }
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
    <>
      <code className="hf-linkbox">{url}</code>
      <div className="hf-row">
        <a className="hf-btn hf-btn--small" href={sms}>
          <MessageCircle size={17} /> Text it
        </a>
        {navigator.share && (
          <button className="hf-btn hf-btn--small hf-btn--ghost" type="button" onClick={share}>
            <Share2 size={17} /> Share
          </button>
        )}
        <button className="hf-btn hf-btn--small hf-btn--ghost" type="button" onClick={copy}>
          {copied ? <Check size={17} /> : <Copy size={17} />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </>
  );
}

function Board({ game }) {
  const rows = standings(game.players);
  const top = Math.max(...game.players.map((p) => p.run?.score ?? -1));
  const anyDone = game.players.some((p) => p.status === "done");
  return (
    <ol className="hf-standings">
      {rows.map((p) => (
        <li key={p.name} className={`${p.you ? "is-you" : ""}${p.status === "playing" ? " is-live" : ""}`}>
          <span className="hf-st-name">
            {anyDone && p.run && p.run.score === top && game.roundOver && <Crown size={15} className="hf-crown" />}
            {p.you ? "You" : p.name}
            {p.away && p.status !== "done" ? <em> away</em> : null}
          </span>
          <span className="hf-st-info">
            {p.status === "ready" && "hasn't shot yet"}
            {p.status === "playing" && (
              <>
                <span className="hf-dot" /> shooting · {p.run.left}s left
              </>
            )}
            {p.status === "done" && `${p.run.made}/${p.run.shots} made`}
            {game.mode === "threes" && p.run?.balls?.length > 0 && <RackDots balls={p.run.balls} small />}
            {p.wins > 0 && ` · ${p.wins} ${p.wins === 1 ? "win" : "wins"}`}
          </span>
          <span className="hf-st-score">{p.run ? p.run.score : "–"}</span>
        </li>
      ))}
    </ol>
  );
}

function Lobby({ hoop, game, onShoot }) {
  const navigate = useNavigate();
  const me = game.players[game.me];
  const others = game.players.filter((p) => !p.you);
  const alone = others.length === 0;
  const leftMidway = me.status === "playing";

  // Came back to a minute already running (a reload): it can't be picked up
  // again, so close it with the score it had.
  const closed = useRef(false);
  useEffect(() => {
    if (leftMidway && !closed.current) {
      closed.current = true;
      hoop.send({ type: "finish" });
    }
  }, [leftMidway, hoop]);

  const leader = standings(game.players)[0];
  let headline;
  const what = WHAT[game.mode];
  if (me.status === "ready") headline = alone ? "Take your turn, then send the link" : others.some((p) => p.run) ? `Beat ${leader.you ? "your" : `${leader.name}'s`} ${leader.run?.score ?? 0}` : "Your turn is ready";
  else if (!game.roundOver) headline = `You scored ${me.run?.score ?? 0}. Waiting on the others…`;
  else if (alone) headline = `You scored ${me.run?.score ?? 0}. Now send it to a friend`;
  else headline = leader.you ? "You win this round! 🦊" : `${leader.name} wins this round`;

  return (
    <main className="hf-wrap">
      <section className="hf-card hf-center">
        <p className="hf-round">
          {MODES[game.mode].label} · Round {game.round}
        </p>
        <h2 className="hf-big">{headline}</h2>
        {me.status === "ready" && (
          <button type="button" className="hf-btn hf-btn--go" onClick={onShoot}>
            {game.mode === "threes" ? <Trophy size={20} /> : <Timer size={20} />} {what.turn}
          </button>
        )}
        {me.status === "done" && me.run && (
          <p className="hf-muted">
            {me.run.made} of {me.run.shots} made{me.run.threes ? `, ${me.run.threes} for 3` : ""}, best streak {me.run.bestStreak}.
          </p>
        )}
        {game.roundOver && me.status === "done" && (
          <button className="hf-btn" type="button" onClick={() => hoop.send({ type: "rematch" })}>
            <RotateCcw size={18} /> {alone ? "Shoot again" : "Run it back (new round)"}
          </button>
        )}
      </section>

      <section className="hf-card">
        <h2>Scoreboard</h2>
        <Board game={game} />
      </section>

      <section className="hf-card hf-center">
        <h2>{alone ? "Send this to a friend" : "Invite more"}</h2>
        <p className="hf-muted">Anyone with the link can shoot this round, up to {MAX_PLAYERS} players.</p>
        <InviteButtons game={game} />
      </section>

      {game.history.length > 0 && (
        <section className="hf-card">
          <h2>Past rounds</h2>
          <ul className="hf-history">
            {[...game.history].reverse().map((h) => (
              <li key={h.round}>
                <span>Round {h.round}</span>
                <span className="hf-muted">
                  {h.scores
                    .filter((s) => s.score != null)
                    .sort((a, b) => b.score - a.score)
                    .map((s) => `${s.name} ${s.score}`)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <button className="hf-link" type="button" onClick={() => navigate("/hoop")}>
        Start a new challenge
      </button>
      <HowToPlay />
    </main>
  );
}

function Join({ hoop, game }) {
  const [name, setName] = useState(savedName);
  const host = game.players[0]?.name ?? "A friend";
  const leader = standings(game.players)[0];
  const full = game.players.length >= MAX_PLAYERS;
  return (
    <main className="hf-wrap">
      <section className="hf-hero">
        <HeroHoop />
        <h1>{host} challenged you</h1>
        <p>
          {leader?.run
            ? `${leader.name} scored ${leader.run.score} in the ${WHAT[game.mode].short}. Can you beat it?`
            : game.mode === "threes"
              ? "A 3-point contest: five racks, 25 balls, money balls worth 2."
              : "A one-minute shootout with a moving hoop. The last 10 seconds count for 3."}
        </p>
      </section>
      {full ? (
        <p className="hf-card hf-muted">This challenge is full. Ask {host} for a new link.</p>
      ) : (
        <form
          className="hf-card"
          onSubmit={(e) => {
            e.preventDefault();
            saveName(name);
            hoop.join(name);
          }}
        >
          <label>
            <span>Your name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" required />
          </label>
          <button className="hf-btn" disabled={hoop.busy || !name.trim()}>
            Accept the challenge
          </button>
        </form>
      )}
      <section className="hf-card">
        <h2>Scoreboard</h2>
        <Board game={game} />
      </section>
      <HowToPlay />
    </main>
  );
}

function ChallengeRun({ hoop, game, onDone }) {
  const me = game.players[game.me];
  const others = game.players.filter((p) => !p.you && p.status === "playing").map((p) => ({ name: p.name, score: p.run.score, left: p.run.left }));
  const best = Math.max(0, ...game.players.filter((p) => !p.you).map((p) => p.run?.score ?? 0));
  const start = useCallback(async () => Boolean(await hoop.send({ type: "start" })), [hoop]);
  const shot = useCallback((at, swipe) => hoop.shoot(at, swipe), [hoop]);
  const done = useCallback(async () => {
    await hoop.after({ type: "finish" });
    onDone();
  }, [hoop, onDone]);
  useEffect(() => {
    // Already shot this round (another tab): nothing to do here.
    if (me.status === "done") onDone();
  }, [me.status, onDone]);
  return <Shootout mode={game.mode} onStart={start} onShot={shot} onDone={done} others={others} best={best} onQuit={onDone} bestLabel="Lead" />;
}

function PracticePage({ mode }) {
  const timed = mode !== "free";
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [round, setRound] = useState(0);
  const [best, setBest] = useState(() => (timed ? read(BEST_KEYS[mode]) ?? 0 : 0));
  const [newBest, setNewBest] = useState(false);
  useWakeLock(!result);
  const start = useCallback(() => true, []);
  const done = useCallback(
    (run) => {
      setResult(run);
      if (timed && run.score > best) {
        setNewBest(true);
        setBest(run.score);
        write(BEST_KEYS[mode], run.score);
      } else setNewBest(false);
    },
    [timed, mode, best],
  );
  const pct = result?.shots ? Math.round((result.made / result.shots) * 100) : 0;

  return (
    <div className="hf hf-playing" onPointerDown={unlockSound}>
      <AppBar appId="hoopfox" />
      <div className="hf-stage-wrap">
        <Shootout key={round} mode={mode} onStart={start} onDone={done} best={best} onQuit={() => navigate("/hoop")} />
        {result && (
          <div className="hf-sheet">
            <div className="hf-sheet-card hf-center">
              {timed ? (
                <>
                  <p className="hf-round">{newBest ? "New best! 🦊" : `Best ${best}`}</p>
                  <h2 className="hf-big">{result.score} points</h2>
                  {mode === "threes" && <RackDots balls={result.balls} />}
                  <p className="hf-muted">
                    {result.made} of {result.shots} made ({pct}%){result.threes ? `, ${result.threes} for 3` : ""}. Best streak {result.bestStreak}.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="hf-big">
                    {result.made} of {result.shots}
                  </h2>
                  <p className="hf-muted">
                    {pct}% made, best streak {result.bestStreak}.
                  </p>
                </>
              )}
              <button
                className="hf-btn"
                type="button"
                onClick={() => {
                  setResult(null);
                  setRound((r) => r + 1);
                }}
              >
                <RotateCcw size={18} /> Go again
              </button>
              <button className="hf-btn hf-btn--ghost" type="button" onClick={() => navigate("/hoop")}>
                Challenge a friend
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Keep the screen on while shooting.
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
