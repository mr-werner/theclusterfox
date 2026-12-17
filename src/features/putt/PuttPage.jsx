import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Check, Copy, Crown, LogOut, MessageCircle, Play, RotateCcw, Share2, Shuffle, SkipForward, Target, Users } from "lucide-react";

import AppBar from "../../components/AppBar";
import { NAME_KEY, read, recentGames, usePuttGame, useLocalGame, write } from "./state/usePuttGame";
import { MAX_GOLFERS, holeWord, parText, standings, strokesOf, toPar } from "./model/game";
import { COURSES, COURSE_IDS, courseOf, parOf } from "./model/courses";
import Course from "./components/Course";
import ScoreCard from "./components/ScoreCard";
import { colorOf } from "./model/colors";
import Chat from "./components/Chat";
import { chatSound, cheerSound, unlockSound } from "./components/sound";
import "./putt.css";
import "./identity.css";

const bestKey = (course) => `puttfox-best-${course}-v1`;
const TIPS_KEY = "puttfox-tips-seen-v1";

export default function PuttPage() {
  const [params] = useSearchParams();
  const code = (params.get("g") || "").toLowerCase();
  const practice = params.get("practice");
  if (practice != null) return <PracticePage key={`${practice}-${params.get("r")}`} course={COURSE_IDS.includes(practice) ? practice : "classic"} />;
  return <PuttGame key={code} code={code} />;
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

function PuttGame({ code }) {
  const putt = usePuttGame(code);
  const { game, error, setError, offline, gone } = putt;
  const playing = game && game.me >= 0 && game.phase !== "lobby";

  return (
    <div className={`pf${playing ? " pf-playing" : ""}`} onPointerDown={unlockSound}>
      <AppBar appId="puttfox" />
      {offline && <p className="pf-banner">Reconnecting…</p>}
      {error && (
        <p className="pf-error" role="alert" onClick={() => setError(null)}>
          {error}
        </p>
      )}
      {!code || gone ? (
        <Start putt={putt} />
      ) : !game ? (
        <p className="pf-muted pf-center pf-pad">Finding the game…</p>
      ) : game.me < 0 ? (
        <Join putt={putt} game={game} />
      ) : game.phase === "lobby" ? (
        <Lobby putt={putt} game={game} />
      ) : (
        <GameScreen putt={putt} game={game} />
      )}
    </div>
  );
}

function CoursePicker({ value, onChange, disabled }) {
  return (
    <div className="pf-courses" role="radiogroup" aria-label="Course">
      {COURSE_IDS.map((id) => {
        const c = COURSES[id];
        return (
          <button key={id} type="button" role="radio" aria-checked={value === id} disabled={disabled} className={`pf-course-pick pf-course-pick--${c.theme}${value === id ? " is-on" : ""}`} onClick={() => onChange(id)}>
            <b>{c.name}</b>
            <span>{c.blurb}</span>
            <small>
              9 holes · Par {parOf(id)} · {c.maxStrokes} strokes max
            </small>
          </button>
        );
      })}
    </div>
  );
}

function Start({ putt }) {
  const [name, setName] = useState(savedName);
  const [course, setCourse] = useState("classic");
  const navigate = useNavigate();
  const recent = recentGames();

  async function submit(event) {
    event.preventDefault();
    saveName(name);
    const code = await putt.create({ name, course });
    if (code) navigate(`/putt?g=${code}`);
  }

  return (
    <main className="pf-wrap">
      <section className="pf-hero">
        <HeroArt />
        <h1>PuttFox</h1>
        <p>Silly mini golf with your friends. Pick a course, send the link, take turns and watch every putt live, with chat.</p>
      </section>

      <form className="pf-card" onSubmit={submit}>
        <h2>Play with friends</h2>
        <label>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" placeholder="What your friends see" required />
        </label>
        <CoursePicker value={course} onChange={setCourse} />
        <button className="pf-btn" disabled={putt.busy || !name.trim()}>
          <Users size={18} /> Start a game
        </button>
        <p className="pf-muted">You get a link to text to your friends (up to {MAX_GOLFERS} golfers, and more can watch). Everyone putts on their own phone or computer, in turn, and sees each putt as it happens.</p>
      </form>

      <section className="pf-card">
        <h2>Practice</h2>
        <p className="pf-muted">A round on your own, to get the feel of the putter. Nothing is sent anywhere.</p>
        <div className="pf-row">
          {COURSE_IDS.map((id) => {
            const best = read(bestKey(id));
            return (
              <button key={id} type="button" className="pf-btn pf-btn--ghost" onClick={() => navigate(`/putt?practice=${id}&r=${Date.now().toString(36)}`)}>
                <Target size={18} /> {COURSES[id].name}
                {best ? <small> · best {best}</small> : null}
              </button>
            );
          })}
        </div>
      </section>

      {recent.length > 0 && (
        <section className="pf-card">
          <h2>Your games</h2>
          {recent.map((g) => (
            <button key={g.code} type="button" className="pf-recent" onClick={() => navigate(`/putt?g=${g.code}`)}>
              <span>{g.with ? `with ${g.with}` : "Waiting for friends"}</span>
              <span className="pf-muted">{new Date(g.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
            </button>
          ))}
        </section>
      )}

      <HowToPlay />
    </main>
  );
}

function HeroArt() {
  return (
    <div className="pf-hero-art" aria-hidden="true">
      <span className="pf-hero-flag" />
      <span className="pf-hero-cup" />
      <span className="pf-hero-ball" />
    </div>
  );
}

function HowToPlay() {
  return (
    <details className="pf-card pf-rules">
      <summary>How to play</summary>
      <ul>
        <li>
          <b>Aim:</b> drag sideways on the course to walk round your ball and point the dotted line where you want it to go. The turn buttons (or the arrow keys) nudge it. The map button shows the whole hole.
        </li>
        <li>
          <b>Putt:</b> put your finger (or mouse) on the course, pull it back towards you to draw the putter back, then push it forward to hit. The further back you pull, the harder the putt. Let go without pushing forward to call it off.
        </li>
        <li>
          <b>Pinewood Park</b> is a course you could find down the road: doglegs, a hill, a windmill, a pond and a sand trap. Water costs a stroke and puts you back where you hit from.
        </li>
        <li>
          <b>The Impossible Nine</b> couldn't exist: portals, a launch pad over open space, a black hole, conveyor belts, lava, spinning bars and a cup that won't sit still. Falling off the edge costs a stroke too.
        </li>
        <li>
          <b>With friends:</b> everyone putts in turn, a stroke at a time, until all the balls are in; then it's on to the next hole. Balls pass through each other. Each hole has a stroke limit, then you pick up. Fewest strokes after nine holes wins. If someone wanders off, anyone can skip their turn after a minute and a half.
        </li>
      </ul>
    </details>
  );
}

function InviteButtons({ game }) {
  const url = `${window.location.origin}/putt?g=${game.code}`;
  const host = game.players[0]?.name ?? "A friend";
  const text = `${host} is playing mini golf on PuttFox. Come join: ${url}`;
  const [copied, setCopied] = useState(false);
  // On iPhone the body goes after "&", on Android after "?". This form works on both.
  const sms = `sms:?&body=${encodeURIComponent(text)}`;

  async function share() {
    try {
      await navigator.share({ title: "PuttFox", text: text.replace(url, "").trim(), url });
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
      <code className="pf-linkbox">{url}</code>
      <div className="pf-row">
        <a className="pf-btn pf-btn--small" href={sms}>
          <MessageCircle size={17} /> Text it
        </a>
        {navigator.share && (
          <button className="pf-btn pf-btn--small pf-btn--ghost" type="button" onClick={share}>
            <Share2 size={17} /> Share
          </button>
        )}
        <button className="pf-btn pf-btn--small pf-btn--ghost" type="button" onClick={copy}>
          {copied ? <Check size={17} /> : <Copy size={17} />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </>
  );
}

function Join({ putt, game }) {
  const [name, setName] = useState(savedName);
  const host = game.players[0]?.name ?? "A friend";
  const golfers = game.players.filter((p) => p.golfer).map((p) => p.name);
  const on = game.phase !== "lobby";
  return (
    <main className="pf-wrap">
      <section className="pf-hero">
        <HeroArt />
        <h1>{host} invited you to mini golf</h1>
        <p>
          {courseOf(game.course).name}.{" "}
          {on ? `The round's on (${golfers.join(", ")}). Join to watch every putt and chat; you'll play in the next round.` : `Playing so far: ${golfers.join(", ")}.`}
        </p>
      </section>
      <form
        className="pf-card"
        onSubmit={(e) => {
          e.preventDefault();
          saveName(name);
          putt.join(name);
        }}
      >
        <label>
          <span>Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="nickname" required />
        </label>
        <button className="pf-btn" disabled={putt.busy || !name.trim()}>
          {on ? "Join and watch" : "Join the game"}
        </button>
      </form>
      <HowToPlay />
    </main>
  );
}

function Lobby({ putt, game }) {
  const navigate = useNavigate();
  const me = game.players[game.me];
  const golfers = game.players.filter((p) => p.golfer);
  return (
    <main className="pf-wrap pf-wrap--wide">
      <div className="pf-lobby">
        <div className="pf-col">
          <section className="pf-card pf-center">
            <p className="pf-round">Round {game.game} · Getting ready</p>
            <h2 className="pf-big">{golfers.length < 2 ? "Send the link to your friends" : `${golfers.length} golfers ready`}</h2>
            <ul className="pf-roster">
              {game.players.map((p, i) => (
                <li key={p.name}>
                  <span className="pf-dot" style={{ background: colorOf(i) }} />
                  {p.you ? `${p.name} (you)` : p.name}
                  {p.host && <Crown size={14} className="pf-crown" />}
                  {!p.golfer && <em> watching</em>}
                  {p.away && <em> away</em>}
                </li>
              ))}
            </ul>
            <CoursePicker value={game.course} onChange={(course) => putt.send({ type: "course", course })} disabled={!me.golfer} />
            {me.golfer ? (
              <button type="button" className="pf-btn pf-btn--go" onClick={() => putt.send({ type: "start" })}>
                <Play size={20} /> {golfers.length < 2 ? "Start, just me for now" : "Start the round"}
              </button>
            ) : (
              <button type="button" className="pf-btn" onClick={() => putt.send({ type: "back" })}>
                Play in this round
              </button>
            )}
            <p className="pf-muted">Anyone who joins after you start can watch and chat, and plays in the next round.</p>
          </section>
          <section className="pf-card pf-center">
            <h2>Invite friends</h2>
            <InviteButtons game={game} />
          </section>
          <button className="pf-link" type="button" onClick={() => navigate("/putt")}>
            Start a different game
          </button>
        </div>
        <section className="pf-card pf-chat-card">
          <h2>Chat</h2>
          <Chat game={game} onSend={async (text) => Boolean(await putt.send({ type: "chat", text }))} />
        </section>
      </div>
      <HowToPlay />
    </main>
  );
}

const HAZARD_WORDS = { water: "Splash! +1", lava: "Lava! +1", fall: "Lost in space! +1", void: "Eaten by the black hole! +1" };

/** What a putt did, for the big word over the course. */
function callIt(r, sim, par) {
  if (sim.sunk) {
    const strokes = r.stroke + 1;
    return { word: holeWord(strokes, par), kind: strokes === 1 ? "ace" : strokes < par ? "birdie" : "in" };
  }
  if (sim.hazard) return { word: HAZARD_WORDS[sim.hazard] ?? "Penalty +1", kind: "miss" };
  if (sim.events.some((e) => e.kind === "lip")) return { word: "Lipped out!", kind: "miss" };
  return null;
}

function GameScreen({ putt, game, practice = false, onAgain }) {
  const navigate = useNavigate();
  const me = game.me;
  const myTurn = game.phase === "play" && game.turn?.seat === me;
  const [shownN, setShownN] = useState(game.n); // putts before we opened the page aren't replayed
  const [myShot, setMyShot] = useState(null); // the putt you just hit, shown straight away
  const [myNs, setMyNs] = useState([]); // putt numbers that were yours (already shown)
  const [callout, setCallout] = useState(null);
  const [sending, setSending] = useState(false);
  const [tab, setTab] = useState("scores");
  const [firstChat] = useState(() => game.chat.at(-1)?.n ?? 0);
  const [seenChat, setSeenChat] = useState(firstChat);
  const [toastGone, setToastGone] = useState(firstChat);
  const [leaving, setLeaving] = useState(false);
  const [bestBefore] = useState(() => read(bestKey(game.course)) ?? null);
  // The how-to tip shows until your first putt on this phone, then stays out of the way.
  const [tipsSeen, setTipsSeen] = useState(() => Boolean(read(TIPS_KEY)));
  useWakeLock(true);
  const course = courseOf(game.course);

  // Replay each putt we haven't shown yet, one at a time, in order.
  const next = game.shots.find((s) => s.n > shownN && !s.skip && !myNs.includes(s.n));
  const replay = useMemo(
    () => myShot ?? (next ? { key: `r${next.n}`, n: next.n, seat: next.seat, hole: next.hole, stroke: next.stroke, from: next.from, shot: next.shot, color: colorOf(next.seat), mine: false } : null),
    [myShot, next],
  );
  const behind = Boolean(next);
  const canShoot = myTurn && !replay && !sending;

  // The hole on screen: the one a putt is still rolling on, else the one being played.
  const lastHole = course.holes.length - 1;
  const showHole = replay ? replay.hole : (game.turn?.hole ?? lastHole);
  // Where each ball lies, with putts not yet shown taken back.
  const unseen = game.shots.filter((s) => s.n > shownN && !s.skip);
  const balls = [];
  game.players.forEach((p, i) => {
    const pending = unseen.find((s) => s.seat === i && s.hole === showHole);
    if (pending) balls.push({ seat: i, at: pending.from, color: colorOf(i) });
    else if (showHole === game.turn?.hole && p.golfer && !p.in && p.ball) balls.push({ seat: i, at: p.ball, color: colorOf(i) });
  });
  const myBall = balls.find((b) => b.seat === me)?.at ?? null;

  const onShoot = useCallback(
    async (shot) => {
      if (!game.turn || !myBall) return;
      if (!tipsSeen) {
        setTipsSeen(true);
        write(TIPS_KEY, true);
      }
      const n = game.n + 1;
      setMyNs((list) => [...list, n]);
      setMyShot({ key: `m${n}`, n, seat: me, hole: game.turn.hole, stroke: game.players[me].strokes, from: myBall, shot, color: colorOf(me), mine: true });
      setSending(true);
      const after = await putt.puttBall(game.n, shot);
      if (!after) setMyNs((list) => list.filter((k) => k !== n));
      setSending(false);
    },
    [putt, game.n, game.turn, game.players, me, myBall, tipsSeen],
  );

  const onReplayDone = useCallback(
    (key, sim) => {
      if (!replay || replay.key !== key) return;
      const call = callIt(replay, sim, course.holes[replay.hole].par);
      const who = replay.seat === me ? null : game.players[replay.seat]?.name;
      if (call) {
        setCallout({ ...call, who, at: Date.now() });
        if (sim.sunk) cheerSound(call.kind === "ace" || call.kind === "birdie");
      }
      setShownN((s) => Math.max(s, replay.n));
      if (myShot?.key === key) setMyShot(null);
    },
    [replay, myShot, me, game.players, course],
  );
  useEffect(() => {
    if (!callout) return undefined;
    const t = setTimeout(() => setCallout(null), 1900);
    return () => clearTimeout(t);
  }, [callout]);

  // New chat from someone else: a pop, a toast over the course, and a count on the tab.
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

  // Best practice round, per course.
  const done = game.phase === "done" && !replay && !behind;
  const myTotal = game.players[me]?.total ?? 0;
  const finished = (game.players[me]?.scores ?? []).filter((s) => s != null).length === course.holes.length;
  const newBest = practice && done && finished && (bestBefore == null || myTotal < bestBefore);
  useEffect(() => {
    if (newBest) write(bestKey(game.course), myTotal);
  }, [newBest, myTotal, game.course]);

  // The scorecard waits for each putt to finish on screen before it counts it.
  const sheet = useMemo(() => hideUnseen(game, shownN), [game, shownN]);

  const up = game.turn ? game.players[game.turn.seat] : null;
  const rolling = replay ? game.players[replay.seat] : null;
  const myStrokes = game.players[me]?.strokes ?? 0;
  let status;
  if (replay) status = replay.seat === me ? "Rolling…" : `${rolling?.name} is putting…`;
  else if (game.phase === "done") status = "Round over";
  else if (myTurn) status = `Your putt · ${myStrokes + 1}`;
  else if (up) status = `${up.name} is up${up.away ? " (away)" : ""}`;
  const focus = replay ? null : balls.find((b) => b.seat === game.turn?.seat)?.at ?? null;
  const hole = course.holes[showHole];
  const sendChat = async (text) => Boolean(await putt.send({ type: "chat", text }));
  const other = COURSE_IDS.find((id) => id !== game.course);

  return (
    <div className="pf-game">
      <div className="pf-stage">
        <Course key={`${game.course}-${showHole}`} courseId={game.course} holeIndex={showHole} balls={balls} focus={focus} activeSeat={game.turn?.seat ?? null} canShoot={canShoot} shooter={canShoot && myBall ? { at: myBall, color: colorOf(me) } : null} onShoot={onShoot} replay={replay} onReplayDone={onReplayDone} />
        {/* One small tag up top, so the hole stays in view. */}
        <div className="pf-tag">
          <span className={`pf-tag-main${myTurn && !replay ? " is-you" : ""}`}>
            <b>{showHole + 1}</b>
            <span className="pf-tag-par">Par {hole.par}</span>
            <span className="pf-tag-status">{status}</span>
          </span>
          {game.canSkip && !myTurn && !replay && up && !practice && (
            <button type="button" className="pf-btn pf-btn--small pf-btn--ghost" onClick={() => putt.send({ type: "skip" })}>
              <SkipForward size={15} /> Skip
            </button>
          )}
        </div>
        {game.phase !== "done" && (
          <div key={`hole-${game.course}-${showHole}`} className="pf-holebanner" aria-hidden="true">
            Hole {showHole + 1}
            <small>
              {hole.name} · Par {hole.par}
            </small>
          </div>
        )}
        {canShoot && !tipsSeen && <p className="pf-hint">Drag sideways to aim · Pull back, push forward to putt</p>}
        {callout && (
          <div key={callout.at} className={`pf-callout is-${callout.kind}`}>
            {callout.who && <small>{callout.who}</small>}
            {callout.word}
          </div>
        )}
        {toast && !chatOpen && (
          <button type="button" className="pf-toast" onClick={() => pickTab("chat")}>
            <b style={{ color: colorOf(toast.seat) }}>{toast.name}</b> {toast.text}
          </button>
        )}
        {done && (
          <div className="pf-over">
            <div className="pf-over-card pf-center">
              <Results game={game} practice={practice} newBest={newBest} />
              <button
                className="pf-btn pf-btn--go"
                type="button"
                onClick={() => {
                  if (onAgain) onAgain(game.course);
                  else putt.send({ type: "again", course: game.course });
                }}
              >
                <RotateCcw size={18} /> {practice ? "Play it again" : "Another round here"}
              </button>
              <button
                className="pf-btn pf-btn--ghost"
                type="button"
                onClick={() => {
                  if (onAgain) onAgain(other);
                  else putt.send({ type: "again", course: other });
                }}
              >
                <Shuffle size={18} /> Try {courseOf(other).name}
              </button>
              <button className="pf-link" type="button" onClick={() => navigate("/putt")}>
                {practice ? "Play with friends" : "Back to PuttFox"}
              </button>
            </div>
          </div>
        )}
      </div>

      <aside className="pf-side">
        {!practice && (
          <div className="pf-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "scores"} className={tab === "scores" ? "is-on" : ""} onClick={() => pickTab("scores")}>
              Scores
            </button>
            <button type="button" role="tab" aria-selected={chatOpen} className={chatOpen ? "is-on" : ""} onClick={() => pickTab("chat")}>
              Chat{unread > 0 && <span className="pf-badge">{unread}</span>}
            </button>
            <button type="button" role="tab" aria-selected={tab === "invite"} className={tab === "invite" ? "is-on" : ""} onClick={() => pickTab("invite")}>
              Invite
            </button>
          </div>
        )}
        <div className={`pf-panel pf-panel--scores${tab === "scores" || practice ? " is-on" : ""}`}>
          <p className="pf-coursename">
            {course.name} · Round {game.game}
          </p>
          <ScoreCard game={sheet} />
          {!practice && game.phase === "play" && game.players[me]?.golfer && (
            <button type="button" className={`pf-link pf-leave${leaving ? " is-sure" : ""}`} onClick={() => (leaving ? putt.send({ type: "leave" }) : setLeaving(true))}>
              <LogOut size={15} /> {leaving ? "Tap again to stop playing this round" : "Leave this round"}
            </button>
          )}
          {!practice && !game.players[me]?.golfer && game.phase === "play" && <p className="pf-muted pf-note">You're watching this round. You'll play in the next one.</p>}
          {game.history.length > 0 && <PastGames game={game} />}
        </div>
        {!practice && (
          <div className={`pf-panel pf-panel--chat${chatOpen ? " is-on" : ""}`}>
            <Chat game={game} onSend={sendChat} />
          </div>
        )}
        {!practice && (
          <div className={`pf-panel pf-panel--invite${tab === "invite" ? " is-on" : ""}`}>
            <p className="pf-muted">Anyone who opens this link can watch and chat now, and play in the next round.</p>
            <InviteButtons game={game} />
          </div>
        )}
      </aside>
    </div>
  );
}

/** The game with every putt after `shownN` taken back off the scorecard. */
function hideUnseen(game, shownN) {
  const hidden = game.shots.filter((s) => s.n > shownN && !s.skip);
  if (!hidden.length) return game;
  const players = game.players.map((p) => ({ ...p, scores: [...p.scores] }));
  const taken = new Set();
  for (const s of hidden) {
    const p = players[s.seat];
    // Only the first putt not yet shown counts: it's where they stood.
    if (!p || taken.has(`${s.seat}-${s.hole}`)) continue;
    taken.add(`${s.seat}-${s.hole}`);
    p.scores[s.hole] = null;
    p.strokes = s.stroke;
    p.in = false;
  }
  for (const p of players) {
    p.total = strokesOf(p.scores);
    p.toPar = toPar(p.scores, game.course);
  }
  const first = hidden[0];
  // Highlight whoever is putting on screen, not who the server says is up.
  return { ...game, players, turn: { seat: first.seat, hole: first.hole }, phase: "play" };
}

function Results({ game, practice, newBest }) {
  const rows = standings(game.players);
  const par = parOf(game.course);
  if (practice) {
    const me = rows[0];
    return (
      <>
        <p className="pf-round">{newBest ? "New best! 🦊" : `${courseOf(game.course).name} · Best ${read(bestKey(game.course)) ?? me?.total ?? 0}`}</p>
        <h2 className="pf-big">{me?.total ?? 0}</h2>
        <p className="pf-muted">
          {parText((me?.total ?? 0) - par)} against a par of {par}. {acesOf(me)}
        </p>
      </>
    );
  }
  const top = rows[0];
  const full = (p) => p.scores.filter((s) => s != null).length;
  const tie = rows.filter((r) => r.total === top?.total && full(r) === full(top)).length > 1;
  return (
    <>
      <p className="pf-round">
        Round {game.game} · {courseOf(game.course).name}
      </p>
      <h2 className="pf-big">{tie ? "It's a tie!" : top?.you ? "You win! 🦊" : `${top?.name} wins`}</h2>
      <ol className="pf-final">
        {rows.map((p) => (
          <li key={p.name} className={p.you ? "is-you" : ""}>
            <span>
              {p.total === top.total && full(p) === full(top) && <Crown size={14} className="pf-crown" />}
              {p.you ? "You" : p.name}
              {p.wins > 0 && (
                <small>
                  {" "}
                  · {p.wins} {p.wins === 1 ? "win" : "wins"}
                </small>
              )}
            </span>
            <b>
              {p.total} <small>{parText(p.total - par)}</small>
            </b>
          </li>
        ))}
      </ol>
    </>
  );
}

function acesOf(p) {
  if (!p) return "";
  const aces = p.scores.filter((s) => s === 1).length;
  return aces ? `${aces} ${aces === 1 ? "hole in one" : "holes in one"}!` : "";
}

function PastGames({ game }) {
  return (
    <div className="pf-history">
      <h3>Past rounds</h3>
      <ul>
        {[...game.history].reverse().map((h) => (
          <li key={h.game}>
            <span>
              Round {h.game} <small className="pf-muted">{courseOf(h.course).name}</small>
            </span>
            <span className="pf-muted">
              {[...h.scores]
                .sort((a, b) => a.score - b.score)
                .map((s) => `${s.name} ${s.score}`)
                .join(" · ")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PracticePage({ course: first }) {
  const [round, setRound] = useState({ n: 0, course: first });
  return <PracticeGame key={round.n} course={round.course} onAgain={(course) => setRound((r) => ({ n: r.n + 1, course }))} />;
}

function PracticeGame({ course, onAgain }) {
  const putt = useLocalGame(savedName() || "You", course);
  return (
    <div className="pf pf-playing" onPointerDown={unlockSound}>
      <AppBar appId="puttfox" />
      <GameScreen putt={putt} game={putt.game} practice onAgain={onAgain} />
    </div>
  );
}

// Keep the screen on while playing.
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
