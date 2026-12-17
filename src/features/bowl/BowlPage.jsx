import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, Copy, Crown, LogOut, MessageCircle, Play, RotateCcw, Share2, SkipForward, Target, Users } from "lucide-react";

import AppBar from "../../components/AppBar";
import { NAME_KEY, read, recentGames, useBowlGame, useLocalGame, write } from "./state/useBowlGame";
import { MAX_BOWLERS, scoreNow, standings, totals } from "./model/game";
import { ALL_PINS } from "./model/physics";
import Lane from "./components/Lane";
import ScoreSheet from "./components/ScoreSheet";
import { colorOf } from "./model/colors";
import Chat from "./components/Chat";
import { chatSound, cheerSound, unlockSound } from "./components/sound";
import "./bowl.css";
import "./identity.css";

const BEST_KEY = "bowlfox-best-v1";

export default function BowlPage() {
  const [params] = useSearchParams();
  const code = (params.get("g") || "").toLowerCase();
  const practice = params.get("practice");
  if (practice != null) return <PracticePage key={practice} />;
  return <BowlGame key={code} code={code} />;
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

function BowlGame({ code }) {
  const bowl = useBowlGame(code);
  const { game, error, setError, offline, gone } = bowl;
  const playing = game && game.me >= 0 && game.phase !== "lobby";

  return (
    <div className={`bf${playing ? " bf-playing" : ""}`} onPointerDown={unlockSound}>
      <AppBar appId="bowlfox" />
      {offline && <p className="bf-banner">Reconnecting…</p>}
      {error && (
        <p className="bf-error" role="alert" onClick={() => setError(null)}>
          {error}
        </p>
      )}
      {!code || gone ? (
        <Start bowl={bowl} />
      ) : !game ? (
        <p className="bf-muted bf-center bf-pad">Finding the game…</p>
      ) : game.me < 0 ? (
        <Join bowl={bowl} game={game} />
      ) : game.phase === "lobby" ? (
        <Lobby bowl={bowl} game={game} />
      ) : (
        <GameScreen bowl={bowl} game={game} />
      )}
    </div>
  );
}

function Start({ bowl }) {
  const [name, setName] = useState(savedName);
  const navigate = useNavigate();
  const recent = recentGames();
  const best = read(BEST_KEY) ?? 0;

  async function submit(event) {
    event.preventDefault();
    saveName(name);
    const code = await bowl.create({ name });
    if (code) navigate(`/bowl?g=${code}`);
  }

  return (
    <main className="bf-wrap">
      <section className="bf-hero">
        <HeroPins />
        <h1>BowlFox</h1>
        <p>Ten-pin bowling with your friends. Take turns, watch every roll live, and talk trash in the chat.</p>
      </section>

      <form className="bf-card" onSubmit={submit}>
        <h2>Bowl with friends</h2>
        <label>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" placeholder="What your friends see" required />
        </label>
        <button className="bf-btn" disabled={bowl.busy || !name.trim()}>
          <Users size={18} /> Start a game
        </button>
        <p className="bf-muted">You get a link to text to your friends (up to {MAX_BOWLERS} bowlers, and more can watch). Everyone bowls on their own phone or computer, in turn, and sees each roll as it happens.</p>
      </form>

      <section className="bf-card">
        <h2>Practice</h2>
        <p className="bf-muted">A game on your own, to get the feel of the lane. Nothing is sent anywhere.{best ? ` Your best: ${best}.` : ""}</p>
        <button type="button" className="bf-btn bf-btn--ghost" onClick={() => navigate(`/bowl?practice=${Date.now().toString(36)}`)}>
          <Target size={18} /> Practice a game
        </button>
      </section>

      {recent.length > 0 && (
        <section className="bf-card">
          <h2>Your games</h2>
          {recent.map((g) => (
            <button key={g.code} type="button" className="bf-recent" onClick={() => navigate(`/bowl?g=${g.code}`)}>
              <span>{g.with ? `with ${g.with}` : "Waiting for friends"}</span>
              <span className="bf-muted">{new Date(g.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
            </button>
          ))}
        </section>
      )}

      <HowToPlay />
    </main>
  );
}

function HeroPins() {
  return (
    <div className="bf-hero-pins" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="bf-hero-pin" style={{ "--i": i }} />
      ))}
      <span className="bf-hero-ball" />
    </div>
  );
}

function HowToPlay() {
  return (
    <details className="bf-card bf-rules">
      <summary>How to play</summary>
      <ul>
        <li>
          <b>Line up:</b> drag the ball left or right (or use the arrow keys) to pick where you stand.
        </li>
        <li>
          <b>Bowl:</b> put your finger (or mouse) on the lane and swipe up, then let go. A faster swipe rolls faster. Lean the swipe left or right to aim; the yellow line shows where it's headed.
        </li>
        <li>
          <b>Hook:</b> curve your swipe and the ball hooks the same way once it's past the oil, about two-thirds of the way down. A slower ball hooks more. Hit the pocket (just right or left of the head pin) at an angle for strikes.
        </li>
        <li>
          <b>Scoring:</b> ten frames, two balls each. A strike is 10 plus your next two balls, a spare is 10 plus your next ball, and the tenth frame gives a bonus ball after a strike or spare. 300 is perfect.
        </li>
        <li>
          <b>With friends:</b> everyone bowls a frame in turn, like at the alley, and watches each other's rolls live. The pin cam in the corner shows what's left standing. If someone wanders off, anyone can skip their turn after a minute and a half.
        </li>
      </ul>
    </details>
  );
}

function InviteButtons({ game }) {
  const url = `${window.location.origin}/bowl?g=${game.code}`;
  const host = game.players[0]?.name ?? "A friend";
  const text = `${host} is bowling on BowlFox. Come join: ${url}`;
  const [copied, setCopied] = useState(false);
  // On iPhone the body goes after "&", on Android after "?". This form works on both.
  const sms = `sms:?&body=${encodeURIComponent(text)}`;

  async function share() {
    try {
      await navigator.share({ title: "BowlFox", text: text.replace(url, "").trim(), url });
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
      <code className="bf-linkbox">{url}</code>
      <div className="bf-row">
        <a className="bf-btn bf-btn--small" href={sms}>
          <MessageCircle size={17} /> Text it
        </a>
        {navigator.share && (
          <button className="bf-btn bf-btn--small bf-btn--ghost" type="button" onClick={share}>
            <Share2 size={17} /> Share
          </button>
        )}
        <button className="bf-btn bf-btn--small bf-btn--ghost" type="button" onClick={copy}>
          {copied ? <Check size={17} /> : <Copy size={17} />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </>
  );
}

function Join({ bowl, game }) {
  const [name, setName] = useState(savedName);
  const host = game.players[0]?.name ?? "A friend";
  const bowlers = game.players.filter((p) => p.bowler).map((p) => p.name);
  const on = game.phase !== "lobby";
  return (
    <main className="bf-wrap">
      <section className="bf-hero">
        <HeroPins />
        <h1>{host} invited you to bowl</h1>
        <p>{on ? `The game's on (${bowlers.join(", ")}). Join to watch every roll and chat; you'll bowl in the next game.` : `Bowling so far: ${bowlers.join(", ")}.`}</p>
      </section>
      <form
        className="bf-card"
        onSubmit={(e) => {
          e.preventDefault();
          saveName(name);
          bowl.join(name);
        }}
      >
        <label>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" required />
        </label>
        <button className="bf-btn" disabled={bowl.busy || !name.trim()}>
          {on ? "Join and watch" : "Join the game"}
        </button>
      </form>
      <HowToPlay />
    </main>
  );
}

function Lobby({ bowl, game }) {
  const navigate = useNavigate();
  const me = game.players[game.me];
  const bowlers = game.players.filter((p) => p.bowler);
  return (
    <main className="bf-wrap bf-wrap--wide">
      <div className="bf-lobby">
        <div className="bf-col">
          <section className="bf-card bf-center">
            <p className="bf-round">Game {game.game} · Getting ready</p>
            <h2 className="bf-big">{bowlers.length < 2 ? "Send the link to your friends" : `${bowlers.length} bowlers ready`}</h2>
            <ul className="bf-roster">
              {game.players.map((p, i) => (
                <li key={p.name}>
                  <span className="bf-dot" style={{ background: colorOf(i) }} />
                  {p.you ? `${p.name} (you)` : p.name}
                  {p.host && <Crown size={14} className="bf-crown" />}
                  {!p.bowler && <em> watching</em>}
                  {p.away && <em> away</em>}
                </li>
              ))}
            </ul>
            {me.bowler ? (
              <button type="button" className="bf-btn bf-btn--go" onClick={() => bowl.send({ type: "start" })}>
                <Play size={20} /> {bowlers.length < 2 ? "Start, just me for now" : "Start the game"}
              </button>
            ) : (
              <button type="button" className="bf-btn" onClick={() => bowl.send({ type: "back" })}>
                Bowl in this game
              </button>
            )}
            <p className="bf-muted">Anyone who joins after you start can watch and chat, and bowls in the next game.</p>
          </section>
          <section className="bf-card bf-center">
            <h2>Invite friends</h2>
            <InviteButtons game={game} />
          </section>
          <button className="bf-link" type="button" onClick={() => navigate("/bowl")}>
            Start a different game
          </button>
        </div>
        <section className="bf-card bf-chat-card">
          <h2>Chat</h2>
          <Chat game={game} onSend={async (text) => Boolean(await bowl.send({ type: "chat", text }))} />
        </section>
      </div>
      <HowToPlay />
    </main>
  );
}

/** What a roll did, for the big word over the lane. */
function callIt(r, result) {
  const down = result.down.length;
  if (result.gutter && down === 0) return { word: "Gutter ball", kind: "miss" };
  if (r.before.length === 10 && down === 10) return { word: "STRIKE!", kind: "strike" };
  if (result.standing.length === 0) return { word: "SPARE!", kind: "spare" };
  if (down === 0) return { word: "Missed", kind: "miss" };
  const left = result.standing.map((i) => i + 1);
  // A split only matters when there's a ball left to pick it up with.
  const another = r.ball === 0 || (r.frame === 9 && r.ball === 1);
  const split = another && r.before.length === 10 && !left.includes(1) && left.length >= 2 && isSplit(left);
  return { word: split ? `Split! ${left.join("-")}` : `${down} ${down === 1 ? "pin" : "pins"}`, kind: split ? "split" : "count" };
}
// Two or more pins left with a gap between them (and the head pin gone).
function isSplit(left) {
  const near = { 1: [2, 3, 5], 2: [1, 3, 4, 5, 8], 3: [1, 2, 5, 6, 9], 4: [2, 5, 7, 8], 5: [1, 2, 3, 4, 6, 8, 9], 6: [3, 5, 9, 10], 7: [4, 8], 8: [4, 5, 7, 9], 9: [5, 6, 8, 10], 10: [6, 9] };
  const seen = new Set([left[0]]);
  const todo = [left[0]];
  while (todo.length) {
    const p = todo.pop();
    for (const q of near[p]) if (left.includes(q) && !seen.has(q)) seen.add(q), todo.push(q);
  }
  return seen.size < left.length;
}

function GameScreen({ bowl, game, practice = false, onAgain }) {
  const navigate = useNavigate();
  const me = game.me;
  const myTurn = game.phase === "play" && game.turn?.seat === me;
  const [shownN, setShownN] = useState(game.n); // rolls before we opened the page aren't replayed
  const [myRoll, setMyRoll] = useState(null); // the ball you just bowled, shown straight away
  const [myNs, setMyNs] = useState([]); // roll numbers that were yours (already shown)
  const [callout, setCallout] = useState(null);
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState("scores");
  const [firstChat] = useState(() => game.chat.at(-1)?.n ?? 0);
  const [seenChat, setSeenChat] = useState(firstChat);
  const [toastGone, setToastGone] = useState(firstChat);
  const [leaving, setLeaving] = useState(false);
  const [bestBefore] = useState(() => read(BEST_KEY) ?? 0);
  useWakeLock(true);

  // Replay each roll we haven't shown yet, one at a time, in order.
  const next = game.rolls.find((r) => r.n > shownN && !r.skip && !myNs.includes(r.n));
  const replay = useMemo(() => myRoll ?? (next ? { key: `r${next.n}`, n: next.n, seat: next.seat, ball: next.ball, frame: next.frame, throw: next.throw, before: next.before, color: colorOf(next.seat) } : null), [myRoll, next]);
  const behind = Boolean(next);
  const canRoll = myTurn && !replay && !sending;

  const onRoll = useCallback(
    async (t) => {
      if (!game.turn) return;
      const n = game.n + 1;
      setMyNs((list) => [...list, n]);
      setMyRoll({ key: `m${n}`, n, seat: me, ball: game.turn.ball, frame: game.turn.frame, throw: t, before: game.turn.standing, color: colorOf(me) });
      setSending(true);
      const after = await bowl.rollBall(game.n, t);
      if (!after) setMyNs((list) => list.filter((k) => k !== n));
      setSending(false);
    },
    [bowl, game.n, game.turn, me],
  );

  const onReplayDone = useCallback(
    (key, result) => {
      if (!replay || replay.key !== key) return;
      const call = callIt(replay, result);
      const who = replay.seat === me ? null : game.players[replay.seat]?.name;
      setCallout({ ...call, who, at: Date.now() });
      if (call.kind === "strike" || call.kind === "spare") cheerSound(call.kind === "strike");
      setShownN((s) => Math.max(s, replay.n));
      if (myRoll?.key === key) setMyRoll(null);
    },
    [replay, myRoll, me, game.players],
  );
  useEffect(() => {
    if (!callout) return undefined;
    const t = setTimeout(() => setCallout(null), 1800);
    return () => clearTimeout(t);
  }, [callout]);

  // New chat from someone else: a pop, a toast over the lane, and a count on the tab.
  const lastChat = game.chat.at(-1);
  const lastN = lastChat?.n ?? 0;
  const fromOther = lastChat && !game.players[lastChat.seat]?.you;
  const chatOpen = tab === "chat";
  const toast = fromOther && lastN > toastGone && !chatOpen ? lastChat : null;
  useEffect(() => {
    if (!toast) return undefined;
    chatSound();
    const t = setTimeout(() => setToastGone(toast.n), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  const unread = chatOpen ? 0 : game.chat.filter((m) => m.n > seenChat && !game.players[m.seat]?.you).length;
  const pickTab = (id) => {
    setTab(id);
    setSeenChat(lastN);
    if (id === "chat") setToastGone(lastN);
  };

  // Best practice score.
  const done = game.phase === "done" && !replay && !behind;
  const myScore = game.players[me]?.score ?? 0;
  const newBest = practice && done && myScore > bestBefore;
  useEffect(() => {
    if (newBest) write(BEST_KEY, myScore);
  }, [newBest, myScore]);

  // The score sheet waits for each roll to finish on screen before it counts it.
  const sheet = useMemo(() => hideUnseen(game, shownN), [game, shownN]);

  const up = game.turn ? game.players[game.turn.seat] : null;
  const rolling = replay ? game.players[replay.seat] : null;
  let status;
  if (replay) status = replay.seat === me ? "Rolling…" : `${rolling?.name} is bowling…`;
  else if (game.phase === "done") status = "Game over";
  else if (myTurn) status = `Your turn · Frame ${game.turn.frame + 1} · Ball ${game.turn.ball + 1}`;
  else if (up) status = `${up.name} is up · Frame ${game.turn.frame + 1}${up.away ? " (away)" : ""}`;
  const standing = replay ? replay.before : game.phase === "play" && game.turn ? game.turn.standing : ALL_PINS;
  const sendChat = async (text) => Boolean(await bowl.send({ type: "chat", text }));

  return (
    <div className="bf-game">
      <div className="bf-stage">
        <Lane standing={standing} replay={replay} onReplayDone={onReplayDone} canRoll={canRoll} onRoll={onRoll} color={colorOf(me)} />
        <div className="bf-status">
          <span className={`bf-status-text${myTurn && !replay ? " is-you" : ""}`}>{status}</span>
          {game.canSkip && !myTurn && !replay && up && (
            <button type="button" className="bf-btn bf-btn--small bf-btn--ghost" onClick={() => bowl.send({ type: "skip" })}>
              <SkipForward size={15} /> Skip {up.name}
            </button>
          )}
        </div>
        {canRoll && <p className="bf-hint">Slide to line up · Swipe up to bowl · Curve it to hook</p>}
        {callout && (
          <div key={callout.at} className={`bf-callout is-${callout.kind}`}>
            {callout.who && <small>{callout.who}</small>}
            {callout.word}
          </div>
        )}
        {toast && !chatOpen && (
          <button type="button" className="bf-toast" onClick={() => pickTab("chat")}>
            <b style={{ color: colorOf(toast.seat) }}>{toast.name}</b> {toast.text}
          </button>
        )}
        {done && (
          <div className="bf-over">
            <div className="bf-over-card bf-center">
              <Results game={game} practice={practice} newBest={newBest} />
              <button
                className="bf-btn bf-btn--go"
                type="button"
                onClick={() => {
                  if (onAgain) onAgain();
                  else bowl.send({ type: "again" });
                }}
              >
                <RotateCcw size={18} /> {practice ? "Bowl again" : "Play another game"}
              </button>
              <button className="bf-btn bf-btn--ghost" type="button" onClick={() => navigate("/bowl")}>
                {practice ? "Bowl with friends" : "Back to BowlFox"}
              </button>
            </div>
          </div>
        )}
      </div>

      <aside className="bf-side">
        {!practice && (
          <div className="bf-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "scores"} className={tab === "scores" ? "is-on" : ""} onClick={() => pickTab("scores")}>
              Scores
            </button>
            <button type="button" role="tab" aria-selected={chatOpen} className={chatOpen ? "is-on" : ""} onClick={() => pickTab("chat")}>
              Chat{unread > 0 && <span className="bf-badge">{unread}</span>}
            </button>
            <button type="button" role="tab" aria-selected={tab === "invite"} className={tab === "invite" ? "is-on" : ""} onClick={() => pickTab("invite")}>
              Invite
            </button>
          </div>
        )}
        <div className={`bf-panel bf-panel--scores${tab === "scores" || practice ? " is-on" : ""}`}>
          <ScoreSheet game={sheet} />
          {!practice && game.phase === "play" && game.players[me]?.bowler && (
            <button type="button" className={`bf-link bf-leave${leaving ? " is-sure" : ""}`} onClick={() => (leaving ? bowl.send({ type: "leave" }) : setLeaving(true))}>
              <LogOut size={15} /> {leaving ? "Tap again to stop bowling this game" : "Leave this game"}
            </button>
          )}
          {!practice && !game.players[me]?.bowler && game.phase === "play" && (
            <p className="bf-muted bf-note">You're watching this game. You'll bowl in the next one.</p>
          )}
          {game.history.length > 0 && <PastGames game={game} />}
        </div>
        {!practice && (
          <div className={`bf-panel bf-panel--chat${chatOpen ? " is-on" : ""}`}>
            <Chat game={game} onSend={sendChat} />
          </div>
        )}
        {!practice && (
          <div className={`bf-panel bf-panel--invite${tab === "invite" ? " is-on" : ""}`}>
            <p className="bf-muted">Anyone who opens this link can watch and chat now, and bowl in the next game.</p>
            <InviteButtons game={game} />
          </div>
        )}
      </aside>
    </div>
  );
}

/** The game with every roll after `shownN` taken back off the score sheet. */
function hideUnseen(game, shownN) {
  const hidden = game.rolls.filter((r) => r.n > shownN && !r.skip);
  if (!hidden.length) return game;
  const players = game.players.map((p) => ({ ...p, frames: p.frames.map((f) => [...f]) }));
  for (const r of hidden) {
    const p = players[r.seat];
    if (!p) continue;
    p.frames = p.frames.slice(0, r.frame + 1);
    if (p.frames[r.frame]) p.frames[r.frame] = p.frames[r.frame].slice(0, r.ball);
    if (p.frames[r.frame]?.length === 0) p.frames.pop();
  }
  for (const p of players) {
    p.totals = totals(p.frames);
    p.score = scoreNow(p.frames);
  }
  const first = hidden[0];
  // Highlight whoever is rolling on screen, not who the server says is up.
  return { ...game, players, turn: { seat: first.seat, frame: first.frame, ball: first.ball }, phase: "play" };
}

function Results({ game, practice, newBest }) {
  const rows = standings(game.players);
  if (practice) {
    const me = rows[0];
    return (
      <>
        <p className="bf-round">{newBest ? "New best! 🦊" : `Best ${read(BEST_KEY) ?? me?.score ?? 0}`}</p>
        <h2 className="bf-big">{me?.score ?? 0}</h2>
        <p className="bf-muted">{strikesAndSpares(me)}</p>
      </>
    );
  }
  const top = rows[0];
  const tie = rows.filter((r) => r.score === top?.score).length > 1;
  return (
    <>
      <p className="bf-round">Game {game.game} · Final</p>
      <h2 className="bf-big">{tie ? "It's a tie!" : top?.you ? "You win! 🦊" : `${top?.name} wins`}</h2>
      <ol className="bf-final">
        {rows.map((p) => (
          <li key={p.name} className={p.you ? "is-you" : ""}>
            <span>
              {p.score === top.score && <Crown size={14} className="bf-crown" />}
              {p.you ? "You" : p.name}
              {p.wins > 0 && <small> · {p.wins} {p.wins === 1 ? "win" : "wins"}</small>}
            </span>
            <b>{p.score}</b>
          </li>
        ))}
      </ol>
    </>
  );
}

function strikesAndSpares(p) {
  if (!p) return "";
  let x = 0;
  let s = 0;
  p.frames.forEach((f) => {
    if (f[0] === 10) x += 1;
    else if (f[0] + f[1] === 10) s += 1;
    if (f.length === 3) {
      if (f[0] === 10 && f[1] === 10) x += 1;
      if (f[2] === 10 && (f[1] === 10 || f[0] + f[1] === 10)) x += 1;
    }
  });
  return `${x} ${x === 1 ? "strike" : "strikes"}, ${s} ${s === 1 ? "spare" : "spares"}.`;
}

function PastGames({ game }) {
  return (
    <div className="bf-history">
      <h3>Past games</h3>
      <ul>
        {[...game.history].reverse().map((h) => (
          <li key={h.game}>
            <span>Game {h.game}</span>
            <span className="bf-muted">
              {[...h.scores]
                .sort((a, b) => b.score - a.score)
                .map((s) => `${s.name} ${s.score}`)
                .join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PracticePage() {
  const [round, setRound] = useState(0);
  return <PracticeGame key={round} onAgain={() => setRound((r) => r + 1)} />;
}

function PracticeGame({ onAgain }) {
  const bowl = useLocalGame(savedName() || "You");
  return (
    <div className="bf bf-playing" onPointerDown={unlockSound}>
      <AppBar appId="bowlfox" />
      <GameScreen bowl={bowl} game={bowl.game} practice onAgain={onAgain} />
    </div>
  );
}

// Keep the screen on while bowling.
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
