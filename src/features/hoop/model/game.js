// HoopFox: the whole challenge as plain data and pure steps, so the server
// (api/apps/_hoop.js) and the tests run exactly the same rules, and practice
// on the phone scores shots the same way.
//
// Two games:
// - The arcade shootout: one minute, make as many as you can. A basket is
//   worth 2, and in the last 10 seconds every basket is worth 3. Balls come
//   back fast, but not instantly: one shot every quarter second at most.
//   The hoop sits still at first, then slides side to side, then in and
//   out as well (physics.js hoopAt), always in the same pattern.
// - The three-point contest, the way the NBA runs it: five racks around the
//   arc, five balls each, 70 seconds. The first four balls on a rack are
//   worth 1, the last one is the money ball and is worth 2. 30 is perfect.
//   It takes a moment to grab each ball and a bit longer to get to the
//   next rack.
// Practice also has free shooting: the arcade lane, no clock, hoop still.
//
// Challenges: one link, up to eight friends. Everybody shoots their own
// minute whenever they open it, and the scores line up on one board. If two
// people happen to shoot at the same time they see each other's score tick
// up live. When everyone who joined has shot, anyone can start a new round.

import { arcadeSetup, cleanSwipe, courtSetup, simulate, SPOTS } from "./physics.js";

export const ROUND_SECONDS = 60;
export const THREE_AT = 50; // seconds in: from here on a basket is worth 3
export const MIN_GAP = 0.25; // seconds between shots
export const MODES = {
  arcade: { label: "Arcade shootout", seconds: ROUND_SECONDS },
  threes: { label: "3-point contest", seconds: 70 },
  free: { label: "Free shoot", seconds: Infinity },
};
export const RACK = 5; // balls on each rack
export const CONTEST_BALLS = SPOTS.length * RACK;
export const CONTEST_GAPS = { ball: 0.55, rack: 1.5 }; // seconds to grab a ball / get to the next rack
export const cleanMode = (m) => (m === "threes" ? "threes" : "arcade");

/** For the contest: which rack ball `n` (0…24) is on, and whether it's the money ball. */
export const contestBall = (n) => ({ spot: Math.floor(n / RACK), money: n % RACK === RACK - 1 });
export const MAX_PLAYERS = 8;
export const LIMITS = { name: 20 };
// A run that never sent "finish" (the phone closed) counts as over this long
// after it started.
const GRACE_MS = 8000;
// A player who hasn't been seen this long shows as away.
export const AWAY_MS = 45 * 1000;

export class GameError extends Error {}
const fail = (message) => {
  throw new GameError(message);
};

export const cleanName = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, LIMITS.name);
/** Game codes are what the invite link carries. */
export const GAME_CODE = /^[a-z0-9]{8,16}$/;
export const cleanCode = (s) => String(s ?? "").trim().toLowerCase();

/** What a made basket is worth at this many seconds into the minute. */
export const pointsAt = (at) => (at >= THREE_AT ? 3 : 2);

// ── One minute of shooting, shared by challenges and practice ──────────────

export function newRun(start, mode = "arcade") {
  const run = { start, mode, score: 0, made: 0, shots: 0, threes: 0, streak: 0, bestStreak: 0, lastAt: -1, done: false };
  if (mode === "threes") run.balls = [];
  return run;
}

/** Where a shot `at` seconds into a run flies from, and at what. */
export function shotSetup(mode, at, n = 0) {
  if (mode === "threes") return courtSetup(contestBall(n).spot);
  return arcadeSetup(mode === "free" ? null : at);
}

/**
 * Take one shot `at` seconds into the run. Returns { run, shot } where shot
 * says whether it went in and what it scored.
 */
export function runShot(run, { at, swipe }) {
  const mode = run.mode ?? "arcade";
  const limit = MODES[mode].seconds;
  if (run.done) fail("Your time is up.");
  const t = Math.round(Number(at) * 1000) / 1000;
  if (!Number.isFinite(t) || t < 0) fail("That shot didn't make sense.");
  if (t > limit) fail("Time's up.");
  const n = run.shots;
  let gap = MIN_GAP;
  if (mode === "threes") {
    if (n >= CONTEST_BALLS) fail("That was your last ball.");
    gap = n % RACK === 0 ? CONTEST_GAPS.rack : CONTEST_GAPS.ball;
  }
  if (n > 0 && t < run.lastAt + gap - 1e-6) fail("One ball at a time.");
  const s = cleanSwipe(swipe);
  const { made } = simulate(s, shotSetup(mode, t, n));
  let pts = 0;
  if (made) pts = mode === "threes" ? (contestBall(n).money ? 2 : 1) : mode === "arcade" ? pointsAt(t) : 2;
  const streak = made ? run.streak + 1 : 0;
  const next = {
    ...run,
    score: run.score + pts,
    made: run.made + (made ? 1 : 0),
    shots: n + 1,
    threes: run.threes + (made && mode === "arcade" && pts === 3 ? 1 : 0),
    streak,
    bestStreak: Math.max(run.bestStreak, streak),
    lastAt: t,
  };
  if (mode === "threes") next.balls = [...(run.balls ?? []), made ? 1 : 0];
  return { run: next, shot: { at: t, n, swipe: s, made, pts } };
}

/** Whether a run is over at time `now` (ms), even if its phone went quiet. */
export const runOver = (run, now) =>
  Boolean(
    run &&
      (run.done ||
        (run.mode === "threes" && run.shots >= CONTEST_BALLS) ||
        now > run.start + MODES[run.mode ?? "arcade"].seconds * 1000 + GRACE_MS),
  );

// ── Challenges (on the server) ─────────────────────────────────────────────

export function newGame({ code, hostId, hostName, now, mode }) {
  const name = cleanName(hostName);
  if (!name) fail("Type your name.");
  return {
    code,
    mode: cleanMode(mode),
    created: now,
    round: 1,
    players: [{ id: hostId, name, seen: now, run: null, wins: 0, best: 0 }],
    history: [],
  };
}

const seatOf = (state, id) => state.players.findIndex((p) => p.id === id);

/** Every joined player has shot this round (or their phone gave up). */
export const roundOver = (state, now) => state.players.every((p) => runOver(p.run, now));

function closeRound(s, now) {
  const scores = s.players.map((p) => (p.run ? p.run.score : null));
  const shot = scores.filter((v) => v != null);
  if (shot.length >= 2) {
    const top = Math.max(...shot);
    s.players.forEach((p, i) => {
      if (scores[i] === top) p.wins += 1;
    });
  }
  s.history.push({ round: s.round, at: now, scores: s.players.map((p) => ({ name: p.name, score: p.run?.score ?? null })) });
  s.history = s.history.slice(-10);
}

/**
 * Apply one move by player `id`. Moves: join { name }, start, shot { at,
 * swipe }, finish, rematch. Returns the new state (the old one is
 * untouched) or throws a GameError with a message to show.
 */
export function act(state, id, action, { now }) {
  const s = structuredClone(state);
  const seat = seatOf(s, id);
  const type = action?.type;

  if (type === "join") {
    if (seat >= 0) return s;
    const name = cleanName(action.name);
    if (!name) fail("Type your name.");
    if (s.players.length >= MAX_PLAYERS) fail(`This challenge already has ${MAX_PLAYERS} players. Ask for a new link.`);
    if (s.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) fail("Someone in this challenge already has that name. Add an initial.");
    s.players.push({ id, name, seen: now, run: null, wins: 0, best: 0 });
    return s;
  }

  if (seat < 0) fail("Join the challenge first.");
  const me = s.players[seat];
  me.seen = now;

  if (type === "start") {
    if (me.run && !runOver(me.run, now)) return s; // already going: same run
    if (me.run) fail("You've had your turn this round.");
    me.run = newRun(now, cleanMode(s.mode));
    return s;
  }

  if (type === "shot") {
    if (!me.run) fail("Start your minute first.");
    if (runOver(me.run, now)) fail("Your time is up.");
    // The phone's clock starts when it hears back, so it can only be behind
    // the server's, never ahead.
    const elapsed = (now - me.run.start) / 1000;
    if (Number(action.at) > elapsed + 1.5) fail("That shot came from the future. Check your connection.");
    me.run = runShot(me.run, action).run;
    me.best = Math.max(me.best, me.run.score);
    return s;
  }

  if (type === "finish") {
    if (me.run && !me.run.done) {
      me.run.done = true;
      me.best = Math.max(me.best, me.run.score);
    }
    return s;
  }

  if (type === "rematch") {
    if (!me.run || !roundOver(s, now)) fail("Wait until everyone has had their turn.");
    closeRound(s, now);
    s.round += 1;
    for (const p of s.players) p.run = null;
    return s;
  }

  fail("Unknown move.");
}

/** The game as player `id` sees it: everything but the other phones' ids. */
export function view(state, id, now = Date.now()) {
  const me = seatOf(state, id);
  const players = state.players.map((p, i) => {
    const run = p.run;
    let status = "ready";
    if (run) status = runOver(run, now) ? "done" : "playing";
    return {
      name: p.name,
      you: i === me,
      host: i === 0,
      away: i !== me && now - (p.seen ?? 0) > AWAY_MS,
      wins: p.wins,
      best: p.best,
      status,
      run: run
        ? {
            score: run.score,
            made: run.made,
            shots: run.shots,
            threes: run.threes,
            bestStreak: run.bestStreak,
            start: run.start,
            balls: run.balls,
            left: Math.max(0, Math.ceil(MODES[run.mode ?? "arcade"].seconds - (now - run.start) / 1000)),
          }
        : null,
    };
  });
  return {
    code: state.code,
    mode: cleanMode(state.mode),
    round: state.round,
    me,
    players,
    roundOver: roundOver(state, now),
    history: state.history,
  };
}

/** Players sorted for the board: highest score first, then who hasn't shot. */
export function standings(players) {
  return players
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => (b.run?.score ?? -1) - (a.run?.score ?? -1) || a.i - b.i);
}
