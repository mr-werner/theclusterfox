// PuttFox: a round of mini golf with friends as plain data and pure steps,
// so the server (api/apps/_putt.js), the tests and practice on the phone all
// run exactly the same rules.
//
// Nine holes on one of the two courses. On each hole everyone tees off and
// then takes turns a putt at a time (balls pass through each other, like
// ghosts), until everyone is in. Water, lava or rolling off the edge costs a
// stroke and puts the ball back where it was hit from. Each course has a
// stroke limit per hole (6 on Pinewood Park, 8 on The Impossible Nine): hit
// it and you pick up and write down the limit. Fewest strokes wins.
//
// Up to eight golfers share one link. Anyone who opens it after the round
// starts watches (and can chat) and plays in the next round.

import { COURSE_IDS, courseOf } from "./courses.js";
import { cleanShot, simulate } from "./physics.js";

export const MAX_GOLFERS = 8;
export const MAX_PEOPLE = 20; // golfers and watchers
export const LIMITS = { name: 20, chat: 200 };
export const AWAY_MS = 45 * 1000; // a player not seen this long shows as away
export const SKIP_MS = 90 * 1000; // a golfer this slow (or away) can be skipped
const CHAT_KEEP = 80;
const SHOTS_KEEP = 16;
const CHAT_GAP_MS = 500;

export class GameError extends Error {}
const fail = (message) => {
  throw new GameError(message);
};

export const cleanName = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, LIMITS.name);
export const cleanChat = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, LIMITS.chat);
export const cleanCourse = (c) => (COURSE_IDS.includes(c) ? c : "classic");
/** Game codes are what the invite link carries. */
export const GAME_CODE = /^[a-z0-9]{8,16}$/;
export const cleanCode = (s) => String(s ?? "").trim().toLowerCase();

/** Total strokes over the holes played so far. */
export const strokesOf = (scores) => scores.reduce((a, s) => a + (s ?? 0), 0);
/** Strokes against par over the holes finished so far (−2 means two under). */
export function toPar(scores, courseId) {
  const holes = courseOf(courseId).holes;
  let d = 0;
  scores.forEach((s, i) => {
    if (s != null) d += s - holes[i].par;
  });
  return d;
}
export const parText = (d) => (d === 0 ? "E" : d > 0 ? `+${d}` : String(d));

/** What a finished hole is called: Ace, Eagle, Birdie, Par, Bogey… */
export function holeWord(strokes, par) {
  if (strokes === 1) return "Hole in one!";
  const d = strokes - par;
  if (d <= -3) return "Albatross!";
  if (d === -2) return "Eagle!";
  if (d === -1) return "Birdie!";
  if (d === 0) return "Par";
  if (d === 1) return "Bogey";
  if (d === 2) return "Double bogey";
  return `${strokes} strokes`;
}

// ── The game (on the server) ───────────────────────────────────────────────

export function newGame({ code, hostId, hostName, now, course = "classic" }) {
  const name = cleanName(hostName);
  if (!name) fail("Type your name.");
  return {
    code,
    created: now,
    phase: "lobby",
    course: cleanCourse(course),
    game: 1,
    n: 0,
    players: [newPlayer(hostId, name, now, true)],
    turn: null,
    shots: [],
    chat: [],
    chatN: 0,
    history: [],
  };
}

function newPlayer(id, name, now, golfer) {
  return { id, name, seen: now, golfer, left: false, scores: [], skipped: [], ball: null, strokes: 0, in: false, wins: 0, best: null, lastChat: 0 };
}

export const seatOf = (state, id) => state.players.findIndex((p) => p.id === id);
const golfers = (state) => state.players.map((p, i) => (p.golfer ? i : -1)).filter((i) => i >= 0);

function startHole(state, hole, now) {
  const course = courseOf(state.course);
  if (hole >= course.holes.length) {
    endGame(state, now);
    return;
  }
  const tee = course.holes[hole].tee;
  for (const i of golfers(state)) {
    const p = state.players[i];
    p.ball = [...tee];
    p.strokes = 0;
    p.in = false;
  }
  const order = golfers(state);
  if (!order.length) {
    endGame(state, now);
    return;
  }
  state.turn = { hole, seat: order[0], since: now };
}

/** The next golfer still putting on this hole (round the table), or the next hole. */
function nextTurn(state, now) {
  const t = state.turn;
  const order = golfers(state).filter((i) => !state.players[i].in);
  if (!order.length) {
    startHole(state, t.hole + 1, now);
    return;
  }
  const seat = order.find((s) => s > t.seat) ?? order[0];
  state.turn = { hole: t.hole, seat, since: now };
}

function endGame(state, now) {
  state.phase = "done";
  state.turn = null;
  const course = courseOf(state.course);
  const scored = state.players.filter((p) => p.golfer && p.scores.length === course.holes.length);
  const totals = scored.map((p) => strokesOf(p.scores));
  if (scored.length >= 2) {
    const low = Math.min(...totals);
    scored.forEach((p, i) => {
      if (totals[i] === low) p.wins += 1;
    });
  }
  scored.forEach((p, i) => {
    p.best = p.best == null ? totals[i] : Math.min(p.best, totals[i]);
  });
  const shown = state.players.filter((p) => p.golfer && p.scores.length);
  state.history.push({ game: state.game, course: state.course, at: now, scores: shown.map((p) => ({ name: p.name, score: strokesOf(p.scores) })) });
  state.history = state.history.slice(-10);
}

/** Write down golfer `seat`'s score for the hole and mark them in. */
function holeOut(state, seat, strokes) {
  const p = state.players[seat];
  p.in = true;
  p.scores[state.turn.hole] = strokes;
}

/** Whether the golfer up can be skipped by someone else now. */
export function canSkip(state, now) {
  if (state.phase !== "play" || !state.turn) return false;
  const p = state.players[state.turn.seat];
  return now - (p.seen ?? 0) > AWAY_MS || now - state.turn.since > SKIP_MS;
}

/**
 * Apply one move by player `id`. Moves: join { name }, course { course },
 * start, putt { n, shot }, skip, leave, back, chat { text }, again { course }.
 * Returns the new state (the old one is untouched) or throws a GameError
 * with a message to show.
 */
export function act(state, id, action, { now }) {
  const s = structuredClone(state);
  const seat = seatOf(s, id);
  const type = action?.type;

  if (type === "join") {
    if (seat >= 0) return s;
    const name = cleanName(action.name);
    if (!name) fail("Type your name.");
    if (s.players.length >= MAX_PEOPLE) fail("This game is full. Ask for a new link.");
    if (s.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) fail("Someone in this game already has that name. Add an initial.");
    const playing = s.phase === "lobby" && golfers(s).length < MAX_GOLFERS;
    s.players.push(newPlayer(id, name, now, playing));
    return s;
  }

  if (seat < 0) fail("Join the game first.");
  const me = s.players[seat];
  me.seen = now;

  if (type === "ping") return s;

  if (type === "chat") {
    const text = cleanChat(action.text);
    if (!text) return s;
    if (now - (me.lastChat ?? 0) < CHAT_GAP_MS) fail("Slow down a little.");
    me.lastChat = now;
    s.chatN += 1;
    s.chat.push({ n: s.chatN, seat, name: me.name, text, at: now });
    s.chat = s.chat.slice(-CHAT_KEEP);
    return s;
  }

  if (type === "course") {
    if (s.phase === "play") fail("Finish this round first.");
    s.course = cleanCourse(action.course);
    return s;
  }

  if (type === "start") {
    if (s.phase !== "lobby") return s;
    if (!me.golfer) fail("Only golfers can start the round.");
    s.phase = "play";
    startHole(s, 0, now);
    return s;
  }

  if (type === "putt") {
    if (s.phase !== "play" || !s.turn) fail("The round isn't on right now.");
    if (s.turn.seat !== seat) fail("It's not your turn.");
    if (action.n != null && Number(action.n) !== s.n) fail("That putt was already taken.");
    const t = s.turn;
    const hole = courseOf(s.course).holes[t.hole];
    const shot = cleanShot(action.shot);
    const from = me.ball ?? hole.tee;
    const r = simulate(hole, from, shot, { record: false });
    const max = courseOf(s.course).maxStrokes;
    const penalty = r.hazard ? 1 : 0;
    const stroke = me.strokes;
    me.strokes = Math.min(max, me.strokes + 1 + penalty);
    me.ball = r.end;
    s.n += 1;
    s.shots.push({ n: s.n, seat, hole: t.hole, stroke, shot, from, to: r.end, sunk: r.sunk, hazard: r.hazard, strokes: me.strokes, at: now });
    s.shots = s.shots.slice(-SHOTS_KEEP);
    if (r.sunk) holeOut(s, seat, me.strokes);
    else if (me.strokes >= max) holeOut(s, seat, max);
    nextTurn(s, now);
    return s;
  }

  if (type === "skip") {
    if (s.phase !== "play" || !s.turn) return s;
    const target = s.turn.seat;
    if (target !== seat && !canSkip(s, now)) fail("Give them a little longer.");
    const p = s.players[target];
    const max = courseOf(s.course).maxStrokes;
    if (!p.skipped.includes(s.turn.hole)) p.skipped.push(s.turn.hole);
    s.n += 1;
    s.shots.push({ n: s.n, seat: target, hole: s.turn.hole, stroke: p.strokes, skip: true, at: now });
    s.shots = s.shots.slice(-SHOTS_KEEP);
    holeOut(s, target, max);
    nextTurn(s, now);
    return s;
  }

  if (type === "leave") {
    if (!me.golfer) {
      me.left = true;
      return s;
    }
    me.golfer = false;
    me.left = true;
    if (s.phase === "play") {
      if (!golfers(s).length) endGame(s, now);
      else if (s.turn?.seat === seat) nextTurn(s, now);
    }
    return s;
  }

  if (type === "back") {
    // A watcher (or someone who left) asks to play in the next round.
    me.left = false;
    if (s.phase === "lobby" && !me.golfer && golfers(s).length < MAX_GOLFERS) me.golfer = true;
    return s;
  }

  if (type === "again") {
    if (s.phase !== "done") fail("Finish this round first.");
    s.game += 1;
    if (action.course) s.course = cleanCourse(action.course);
    let room = MAX_GOLFERS;
    for (const p of s.players) {
      p.scores = [];
      p.skipped = [];
      p.ball = null;
      p.strokes = 0;
      p.in = false;
      p.golfer = !p.left && room > 0;
      if (p.golfer) room -= 1;
    }
    s.phase = "play";
    startHole(s, 0, now);
    return s;
  }

  fail("Unknown move.");
}

/** The game as player `id` sees it: everything but the other phones' ids. */
export function view(state, id, now = Date.now()) {
  const me = seatOf(state, id);
  return {
    code: state.code,
    phase: state.phase,
    course: state.course,
    game: state.game,
    n: state.n,
    me,
    turn: state.turn ? { ...state.turn } : null,
    canSkip: canSkip(state, now),
    players: state.players.map((p, i) => ({
      name: p.name,
      you: i === me,
      host: i === 0,
      golfer: p.golfer,
      left: p.left,
      away: i !== me && now - (p.seen ?? 0) > AWAY_MS,
      wins: p.wins,
      best: p.best,
      scores: p.scores,
      skipped: p.skipped,
      ball: p.ball,
      strokes: p.strokes,
      in: p.in,
      total: strokesOf(p.scores),
      toPar: toPar(p.scores, state.course),
    })),
    shots: state.shots,
    chat: state.chat,
    history: state.history,
  };
}

const played = (p) => p.scores.filter((s) => s != null).length;
/** Golfers sorted for a results list: most holes played, then fewest strokes. */
export function standings(players) {
  return players
    .map((p, i) => ({ ...p, i }))
    .filter((p) => p.golfer || p.scores.length)
    .sort((a, b) => played(b) - played(a) || a.total - b.total || a.i - b.i);
}
