// BowlFox: a whole game night as plain data and pure steps, so the server
// (api/apps/_bowl.js), the tests and practice on the phone all run exactly
// the same rules.
//
// Ten-pin bowling the usual way: ten frames, two balls a frame, a strike
// (all ten on the first ball) scores 10 plus your next two balls, a spare
// (all ten with both) 10 plus your next ball, and the tenth frame gives you
// a third ball after a strike or spare. A perfect game is 300.
//
// Up to eight bowlers share one link. Everyone who's in when the game
// starts bowls, taking turns a frame at a time like at the alley. Anyone who
// opens the link after that watches (and can chat) and bowls in the next
// game. Every roll is kept with the throw that made it, so the other phones
// can replay it while it happens. Everyone in the game can chat.

import { ALL_PINS, cleanThrow, roll } from "./physics.js";

export const FRAMES = 10;
export const MAX_BOWLERS = 8;
export const MAX_PEOPLE = 20; // bowlers and watchers
export const LIMITS = { name: 20, chat: 200 };
export const AWAY_MS = 45 * 1000; // a player not seen this long shows as away
export const SKIP_MS = 90 * 1000; // a bowler this slow (or away) can be skipped
const CHAT_KEEP = 80;
const ROLLS_KEEP = 12;
const CHAT_GAP_MS = 500;

export class GameError extends Error {}
const fail = (message) => {
  throw new GameError(message);
};

export const cleanName = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, LIMITS.name);
export const cleanChat = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, LIMITS.chat);
/** Game codes are what the invite link carries. */
export const GAME_CODE = /^[a-z0-9]{8,16}$/;
export const cleanCode = (s) => String(s ?? "").trim().toLowerCase();

// ── Scoring ────────────────────────────────────────────────────────────────

/**
 * Running totals for a bowler's frames (arrays of pins per ball). A frame
 * whose bonus balls haven't been rolled yet is null.
 */
export function totals(frames) {
  const balls = [];
  const startOf = [];
  frames.forEach((f, i) => {
    startOf[i] = balls.length;
    balls.push(...f);
  });
  const out = [];
  let sum = 0;
  for (let i = 0; i < frames.length && i < FRAMES; i++) {
    const f = frames[i];
    const at = startOf[i];
    let need = 0;
    let score = null;
    if (i === FRAMES - 1) {
      const done = frameDone(f, i);
      if (done) score = f.reduce((a, b) => a + b, 0);
    } else if (f[0] === 10) need = 2;
    else if (f.length === 2) need = f[0] + f[1] === 10 ? 1 : 0;
    else need = -1; // still bowling this frame
    if (i < FRAMES - 1 && need >= 0) {
      const own = f[0] === 10 ? 1 : 2;
      const bonus = balls.slice(at + own, at + own + need);
      if (bonus.length === need) score = 10 * (need > 0 ? 1 : 0) + (need > 0 ? bonus.reduce((a, b) => a + b, 0) : f[0] + f[1]);
    }
    if (score == null) {
      // Everything after an unfinished frame is unfinished too.
      for (let k = i; k < frames.length && k < FRAMES; k++) out.push(null);
      return out;
    }
    sum += score;
    out.push(sum);
  }
  return out;
}

/** The score so far, counting frames that still wait on bonus balls as what they have. */
export function scoreNow(frames) {
  const t = totals(frames);
  const last = [...t].reverse().find((v) => v != null) ?? 0;
  // Add what's been knocked down in frames not yet scored.
  const done = t.filter((v) => v != null).length;
  let extra = 0;
  for (let i = done; i < frames.length; i++) extra += frames[i].reduce((a, b) => a + b, 0);
  return last + extra;
}

/** Whether frame `i` (0-based) with these balls is over. */
export function frameDone(f, i) {
  if (i < FRAMES - 1) return f[0] === 10 || f.length >= 2;
  if (f.length < 2) return false;
  if (f.length >= 3) return true;
  return f[0] + f[1] < 10; // no strike or spare: no third ball
}

/** The pins standing for the next ball of frame `i`, given the balls so far. */
export function standingFor(f, i, left) {
  if (f.length === 0) return ALL_PINS;
  if (i === FRAMES - 1) {
    // In the tenth, the pins are set again after a strike or a spare.
    if (f.length === 1 && f[0] === 10) return ALL_PINS;
    if (f.length === 2 && (f[1] === 10 && f[0] === 10)) return ALL_PINS;
    if (f.length === 2 && f[0] !== 10 && f[0] + f[1] === 10) return ALL_PINS;
  }
  return left;
}

/** How a ball shows on the score sheet: X, /, -, F or a number. */
export function marks(f, i) {
  const out = [];
  f.forEach((pins, b) => {
    const tenth = i === FRAMES - 1;
    const fresh = b === 0 || (tenth && (f[b - 1] === 10 || (b === 2 && f[0] !== 10 && f[0] + f[1] === 10) || (b === 2 && f[0] === 10 && f[1] === 10)));
    if (fresh && pins === 10) out.push("X");
    else if (!fresh && f[b - 1] + pins === 10) out.push("/");
    else out.push(pins === 0 ? "-" : String(pins));
  });
  return out;
}

// ── The game (on the server) ───────────────────────────────────────────────

export function newGame({ code, hostId, hostName, now }) {
  const name = cleanName(hostName);
  if (!name) fail("Type your name.");
  return {
    code,
    created: now,
    phase: "lobby",
    game: 1,
    n: 0,
    players: [newPlayer(hostId, name, now, true)],
    turn: null,
    rolls: [],
    chat: [],
    chatN: 0,
    history: [],
  };
}

function newPlayer(id, name, now, bowler) {
  return { id, name, seen: now, bowler, left: false, frames: [], skipped: [], wins: 0, best: 0, lastChat: 0 };
}

export const seatOf = (state, id) => state.players.findIndex((p) => p.id === id);
const bowlers = (state) => state.players.map((p, i) => (p.bowler ? i : -1)).filter((i) => i >= 0);

function firstTurn(state, now) {
  const order = bowlers(state);
  state.turn = order.length ? { seat: order[0], frame: 0, standing: ALL_PINS, since: now } : null;
  if (!order.length) state.phase = "done";
}

/** Move to the next bowler (and the next frame after the last one). */
function nextTurn(state, now) {
  const order = bowlers(state);
  const t = state.turn;
  if (!order.length) {
    endGame(state, now);
    return;
  }
  let frame = t.frame;
  let seat = order.find((s) => s > t.seat);
  if (seat == null) {
    seat = order[0];
    frame += 1;
  }
  // Someone who left (or joined part way) may already have this frame.
  for (let guard = 0; guard < order.length * FRAMES + 1; guard++) {
    if (frame >= FRAMES) {
      endGame(state, now);
      return;
    }
    if ((state.players[seat].frames.length ?? 0) <= frame) break;
    const nextSeat = order.find((s) => s > seat);
    if (nextSeat == null) {
      seat = order[0];
      frame += 1;
    } else seat = nextSeat;
  }
  state.turn = { seat, frame, standing: ALL_PINS, since: now };
}

function endGame(state, now) {
  state.phase = "done";
  state.turn = null;
  const scored = state.players.filter((p) => p.bowler && p.frames.length);
  const scores = scored.map((p) => scoreNow(p.frames));
  if (scored.length >= 2) {
    const top = Math.max(...scores);
    scored.forEach((p, i) => {
      if (scores[i] === top) p.wins += 1;
    });
  }
  scored.forEach((p, i) => (p.best = Math.max(p.best, scores[i])));
  state.history.push({ game: state.game, at: now, scores: scored.map((p, i) => ({ name: p.name, score: scores[i] })) });
  state.history = state.history.slice(-10);
}

/** Put one ball into the current frame and move the game on. */
function addBall(state, pins, left, now) {
  const t = state.turn;
  const p = state.players[t.seat];
  if (!p.frames[t.frame]) p.frames[t.frame] = [];
  const f = p.frames[t.frame];
  f.push(pins);
  if (frameDone(f, t.frame)) nextTurn(state, now);
  else {
    t.standing = standingFor(f, t.frame, left);
    t.since = now;
  }
}

/** Whether the bowler up can be skipped by someone else now. */
export function canSkip(state, now) {
  if (state.phase !== "play" || !state.turn) return false;
  const p = state.players[state.turn.seat];
  return now - (p.seen ?? 0) > AWAY_MS || now - state.turn.since > SKIP_MS;
}

/**
 * Apply one move by player `id`. Moves: join { name }, start, roll { n,
 * throw }, skip, leave, chat { text }, again. Returns the new state (the old
 * one is untouched) or throws a GameError with a message to show.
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
    const bowling = s.phase === "lobby" && bowlers(s).length < MAX_BOWLERS;
    s.players.push(newPlayer(id, name, now, bowling));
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

  if (type === "start") {
    if (s.phase !== "lobby") return s;
    if (!me.bowler) fail("Only bowlers can start the game.");
    s.phase = "play";
    firstTurn(s, now);
    return s;
  }

  if (type === "roll") {
    if (s.phase !== "play" || !s.turn) fail("The game isn't on right now.");
    if (s.turn.seat !== seat) fail("It's not your turn.");
    if (action.n != null && Number(action.n) !== s.n) fail("That ball was already rolled.");
    const t = s.turn;
    const throwIt = cleanThrow(action.throw);
    const before = t.standing;
    const result = roll(throwIt, before, { record: false });
    const frame = t.frame;
    const ball = (me.frames[frame] ?? []).length;
    s.n += 1;
    s.rolls.push({ n: s.n, seat, frame, ball, throw: throwIt, before, down: result.down, left: result.standing, at: now });
    s.rolls = s.rolls.slice(-ROLLS_KEEP);
    addBall(s, result.down.length, result.standing, now);
    return s;
  }

  if (type === "skip") {
    if (s.phase !== "play" || !s.turn) return s;
    const target = s.turn.seat;
    if (target !== seat && !canSkip(s, now)) fail("Give them a little longer.");
    const p = s.players[target];
    const f = (p.frames[s.turn.frame] ??= []);
    if (!p.skipped.includes(s.turn.frame)) p.skipped.push(s.turn.frame);
    s.n += 1;
    s.rolls.push({ n: s.n, seat: target, frame: s.turn.frame, ball: f.length, skip: true, at: now });
    s.rolls = s.rolls.slice(-ROLLS_KEEP);
    while (!frameDone(f, s.turn.frame)) f.push(0);
    nextTurn(s, now);
    return s;
  }

  if (type === "leave") {
    if (!me.bowler) {
      me.left = true;
      return s;
    }
    me.bowler = false;
    me.left = true;
    // nextTurn finds the next bowler after this seat.
    if (s.phase === "play" && s.turn?.seat === seat) nextTurn(s, now);
    if (s.phase === "play" && !bowlers(s).length) endGame(s, now);
    return s;
  }

  if (type === "back") {
    // A watcher (or someone who left) asks to bowl in the next game.
    me.left = false;
    if (s.phase === "lobby" && !me.bowler && bowlers(s).length < MAX_BOWLERS) me.bowler = true;
    return s;
  }

  if (type === "again") {
    if (s.phase !== "done") fail("Finish this game first.");
    s.game += 1;
    let room = MAX_BOWLERS;
    for (const p of s.players) {
      p.frames = [];
      p.skipped = [];
      p.bowler = !p.left && room > 0;
      if (p.bowler) room -= 1;
    }
    s.phase = "play";
    firstTurn(s, now);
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
    game: state.game,
    n: state.n,
    me,
    turn: state.turn ? { seat: state.turn.seat, frame: state.turn.frame, standing: state.turn.standing, ball: (state.players[state.turn.seat].frames[state.turn.frame] ?? []).length } : null,
    canSkip: canSkip(state, now),
    players: state.players.map((p, i) => ({
      name: p.name,
      you: i === me,
      host: i === 0,
      bowler: p.bowler,
      left: p.left,
      away: i !== me && now - (p.seen ?? 0) > AWAY_MS,
      wins: p.wins,
      best: p.best,
      frames: p.frames,
      skipped: p.skipped,
      totals: totals(p.frames),
      score: scoreNow(p.frames),
    })),
    rolls: state.rolls,
    chat: state.chat,
    history: state.history,
  };
}

/** Bowlers sorted for a results list: highest score first. */
export function standings(players) {
  return players
    .map((p, i) => ({ ...p, i }))
    .filter((p) => p.bowler || p.frames.length)
    .sort((a, b) => b.score - a.score || a.i - b.i);
}
