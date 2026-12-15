// CupFox: the whole game as plain data and pure steps, so the server and the
// tests run exactly the same rules. The server keeps one state per game
// (api/apps/_cup.js) and every phone sees it through view().
//
// Rules (house rules from the developer):
// - Two players, 10 cups each in a pyramid. Players trade throws, one ball
//   at a time. A made cup comes off the table.
// - Call a cup before you throw: make that exact cup and you get the ball
//   back (throw again).
// - Each player can ask for a rerack twice a game, on their turn, and set
//   the cups they're shooting at anywhere on that end of the table.
// - Clear the other end and your opponent gets a rebuttal: they keep
//   throwing until they miss. If they make every cup left, it's overtime.
// - Overtime: 3 cups each in a pyramid, no reracks, rebuttals still count.
//   Overtimes go on until somebody wins.
// - Pressure: the more cups your opponent has made on you, the shakier your
//   hand. The game adds a little random error to each throw that grows with
//   their progress (and with each overtime).
// - Wind changes with every throw and pushes the ball while it flies.

import { cleanSwipe, placementProblem, pyramid, simulate, RACK_AREA } from "./physics.js";

export const START_CUPS = 10;
export const OT_CUPS = 3;
export const RERACKS = 2;
export const LIMITS = { name: 20 };
export const WIND_LEVELS = {
  off: { label: "No wind", max: 0 },
  light: { label: "Breezy", max: 0.35 },
  strong: { label: "Gusty", max: 0.7 },
};
// A player who hasn't been seen this long shows as away.
export const AWAY_MS = 45 * 1000;
// How much the game shakes your throw at full pressure (a standard deviation).
export const SHAKE = { power: { base: 0.008, full: 0.06 }, aim: { base: 0.002, full: 0.022 } };

export class GameError extends Error {}
const fail = (message) => {
  throw new GameError(message);
};

export const cleanName = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, LIMITS.name);
/** Game codes are what the invite link carries. */
export const GAME_CODE = /^[a-z0-9]{8,16}$/;
export const cleanCode = (s) => String(s ?? "").trim().toLowerCase();

// A small seeded random number generator kept in the state, so a game can be
// replayed exactly in the tests.
function nextRand(state) {
  let t = (state.rng = (state.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
// A bell curve from two uniforms (Box–Muller).
function gauss(state) {
  const u = Math.max(1e-9, nextRand(state));
  const v = nextRand(state);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
const r4 = (n) => Math.round(n * 10000) / 10000;

function newWind(state) {
  const max = WIND_LEVELS[state.settings.wind]?.max ?? 0;
  if (!max) return { x: 0, z: 0 };
  // Mostly across the table, a bit along it; sometimes nearly calm.
  const strength = max * Math.pow(nextRand(state), 0.8);
  const angle = (nextRand(state) * 2 - 1) * Math.PI;
  return { x: r4(Math.sin(angle) * strength), z: r4(Math.cos(angle) * strength * 0.5) };
}

export const other = (seat) => 1 - seat;
export const seatOf = (state, playerId) => state.players.findIndex((p) => p?.id === playerId);

/** How shaky this seat's hand is now, 0…1. */
export function pressure(state, seat) {
  const cups = state.ot ? OT_CUPS : START_CUPS;
  const theirs = state.made[other(seat)] / cups;
  return Math.min(1, r4(theirs + 0.15 * state.ot));
}

export function newGame({ code, hostId, hostName, now, seed, wind = "light" }) {
  const name = cleanName(hostName);
  if (!name) fail("Type your name.");
  if (!GAME_CODE.test(code)) fail("That game code isn't right.");
  return {
    code,
    created: now,
    settings: { wind: WIND_LEVELS[wind] ? wind : "light" },
    phase: "waiting",
    players: [{ id: hostId, name, seen: now }, null],
    // racks[s] is the cups seat s defends; seat s throws at racks[1 - s].
    racks: [pyramid(4), pyramid(4)],
    made: [0, 0],
    reracks: [RERACKS, RERACKS],
    ot: 0,
    turn: null,
    rebuttal: null,
    winner: null,
    throws: 0,
    last: null,
    history: [],
    wins: [0, 0],
    rng: (Number(seed) >>> 0) || 1,
  };
}

function startTurn(state, seat) {
  state.turn = { seat, wind: newWind(state), n: state.throws + 1 };
}

function startPlay(state) {
  state.phase = "play";
  state.racks = [pyramid(4), pyramid(4)];
  state.made = [0, 0];
  state.reracks = [RERACKS, RERACKS];
  state.ot = 0;
  state.rebuttal = null;
  state.winner = null;
  state.last = null;
  state.history = [];
  startTurn(state, nextRand(state) < 0.5 ? 0 : 1);
}

function note(state, text) {
  state.history.push(text);
  if (state.history.length > 30) state.history.splice(0, state.history.length - 30);
}

const nameOf = (state, seat) => state.players[seat]?.name ?? "Player";

/** Apply one move. Returns a new state; throws GameError for a bad move. */
export function act(state0, playerId, action, { now = Date.now() } = {}) {
  const state = structuredClone(state0);
  const seat = seatOf(state, playerId);
  if (seat >= 0) state.players[seat].seen = now;

  switch (action?.type) {
    case "join": {
      if (seat >= 0) return state;
      if (state.players[1]) fail("This game already has two players. You can watch it.");
      const name = cleanName(action.name);
      if (!name) fail("Type your name.");
      if (name.toLowerCase() === state.players[0].name.toLowerCase()) fail(`${state.players[0].name} is already playing. Use another name.`);
      state.players[1] = { id: playerId, name, seen: now };
      startPlay(state);
      note(state, `${name} joined. ${nameOf(state, state.turn.seat)} throws first.`);
      return state;
    }

    case "settings": {
      if (seat !== 0) fail("Only the player who started the game can change that.");
      if (state.phase !== "waiting" && state.phase !== "done") fail("Change the wind between games.");
      if (action.wind && WIND_LEVELS[action.wind]) state.settings.wind = action.wind;
      return state;
    }

    case "rerack": {
      if (seat < 0) fail("You're watching this game.");
      if (state.phase !== "play") fail("You can only rerack on your turn, before you throw.");
      if (state.turn.seat !== seat) fail("Wait for your turn to rerack.");
      if (state.ot) fail("No reracks in overtime.");
      if (state.reracks[seat] <= 0) fail("You've used both reracks.");
      const target = state.racks[other(seat)];
      const spots = Array.isArray(action.cups) ? action.cups : [];
      if (spots.length !== target.length) fail(`Place all ${target.length} cups.`);
      const clean = spots.map((s) => ({ x: r4(Number(s?.x)), d: r4(Number(s?.d)) }));
      const problem = placementProblem(clean);
      if (problem) fail(problem);
      state.racks[other(seat)] = clean.map((s, i) => ({ id: i, x: s.x, d: s.d }));
      state.reracks[seat] -= 1;
      note(state, `${nameOf(state, seat)} reracked (${state.reracks[seat]} left).`);
      return state;
    }

    case "throw": {
      if (seat < 0) fail("You're watching this game.");
      if (state.phase !== "play" && state.phase !== "rebuttal") fail("The game isn't going right now.");
      if (state.turn.seat !== seat) fail("It's not your throw.");
      if (action.n != null && Number(action.n) !== state.turn.n) fail("That throw was already taken.");
      const swipe = cleanSwipe(action.swipe);
      const target = state.racks[other(seat)];
      const called = target.some((c) => c.id === action.called) ? action.called : null;
      const p = pressure(state, seat);
      const shake = {
        power: r4(gauss(state) * (SHAKE.power.base + (SHAKE.power.full - SHAKE.power.base) * p)),
        aim: r4(gauss(state) * (SHAKE.aim.base + (SHAKE.aim.full - SHAKE.aim.base) * p)),
      };
      const wind = state.turn.wind;
      const result = simulate({ swipe, wind, shake, cups: target });
      state.throws += 1;
      const throwRecord = {
        n: state.turn.n,
        seat,
        swipe,
        wind,
        shake,
        pressure: p,
        called,
        cups: target,
        cup: result.cup,
        rim: result.rimTouches > 0,
        at: now,
        ot: state.ot,
        phase: state.phase,
      };
      const who = nameOf(state, seat);
      const made = result.cup != null;
      let again = false;
      if (made) {
        state.racks[other(seat)] = target.filter((c) => c.id !== result.cup);
        state.made[seat] += 1;
        const left = state.racks[other(seat)].length;
        if (called != null && called === result.cup) {
          again = true;
          note(state, `${who} called it and made it. Ball back!`);
        } else note(state, `${who} made a cup${called != null ? " (not the one called)" : ""}. ${left} left.`);
      } else note(state, `${who} ${result.rimTouches ? "rimmed out" : "missed"}.`);

      const cleared = state.racks[other(seat)].length === 0;
      if (state.phase === "play") {
        if (cleared) {
          state.phase = "rebuttal";
          state.rebuttal = { seat: other(seat), finisher: seat };
          throwRecord.outcome = "rebuttal";
          note(state, `${who} cleared the table! ${nameOf(state, other(seat))} gets a rebuttal: make every cup left to force overtime.`);
          startTurn(state, other(seat));
        } else {
          throwRecord.outcome = again ? "again" : "next";
          startTurn(state, again ? seat : other(seat));
        }
      } else {
        // Rebuttal: keep throwing until a miss.
        if (!made) {
          state.phase = "done";
          state.winner = state.rebuttal.finisher;
          state.wins[state.winner] += 1;
          state.turn = null;
          throwRecord.outcome = "win";
          note(state, `${nameOf(state, state.winner)} wins!`);
        } else if (cleared) {
          state.ot += 1;
          state.racks = [pyramid(2), pyramid(2)];
          state.made = [0, 0];
          state.phase = "play";
          const first = state.rebuttal.finisher;
          state.rebuttal = null;
          throwRecord.outcome = "overtime";
          note(state, `Matched! Overtime${state.ot > 1 ? ` ${state.ot}` : ""}: 3 cups each. ${nameOf(state, first)} throws first.`);
          startTurn(state, first);
        } else {
          throwRecord.outcome = "rebuttal";
          startTurn(state, seat);
        }
      }
      state.last = throwRecord;
      return state;
    }

    case "rematch": {
      if (seat < 0) fail("You're watching this game.");
      if (state.phase !== "done") fail("Finish this game first.");
      startPlay(state);
      note(state, `Rematch! ${nameOf(state, state.turn.seat)} throws first.`);
      return state;
    }

    case "ping":
      return state;

    default:
      fail("Unknown move.");
  }
  return state;
}

/** What one phone sees. Nothing is secret in this game, so it's most of it. */
export function view(state, playerId, now = Date.now()) {
  const me = seatOf(state, playerId);
  return {
    code: state.code,
    me,
    settings: state.settings,
    phase: state.phase,
    players: state.players.map((p) => (p ? { name: p.name, away: now - (p.seen ?? 0) > AWAY_MS } : null)),
    racks: state.racks,
    made: state.made,
    reracks: state.reracks,
    ot: state.ot,
    turn: state.turn,
    rebuttal: state.rebuttal,
    winner: state.winner,
    last: state.last,
    history: state.history.slice(-8),
    wins: state.wins,
    pressure: [pressure(state, 0), pressure(state, 1)],
    rackArea: RACK_AREA,
  };
}

// Practice: you alone against a full rack, no server. Drinks stand in for
// pressure: each one makes your hand shakier, the same way an opponent's
// made cups do in a real game (and past 8 drinks it gets worse than any
// real game). Clear the rack to see how you did; it resets for another go.
export const MAX_DRINKS = 10;
export const drinksPressure = (drinks) => r4(Math.max(0, Math.min(MAX_DRINKS, Number(drinks) || 0)) / 8);

export function newPractice({ drinks = 0, wind = "light", seed = 1 } = {}) {
  const state = {
    practice: true,
    me: 0,
    settings: { wind: WIND_LEVELS[wind] ? wind : "light" },
    drinks: Math.max(0, Math.min(MAX_DRINKS, Math.round(Number(drinks) || 0))),
    phase: "play",
    players: [{ name: "You" }, null],
    racks: [[], pyramid(4)],
    made: [0, 0],
    reracks: [Infinity, 0],
    ot: 0,
    throws: 0,
    racksCleared: 0,
    stats: { throws: 0, made: 0, called: 0, calledMade: 0 },
    last: null,
    history: [],
    rng: (Number(seed) >>> 0) || 1,
  };
  state.pressure = [drinksPressure(state.drinks), 0];
  startTurn(state, 0);
  return state;
}

/** One practice throw. Returns the new state. */
export function practiceThrow(state0, { swipe, called }) {
  const state = structuredClone(state0);
  const target = state.racks[1];
  const call = target.some((c) => c.id === called) ? called : null;
  const p = drinksPressure(state.drinks);
  const shake = {
    power: r4(gauss(state) * (SHAKE.power.base + (SHAKE.power.full - SHAKE.power.base) * p)),
    aim: r4(gauss(state) * (SHAKE.aim.base + (SHAKE.aim.full - SHAKE.aim.base) * p)),
  };
  const clean = cleanSwipe(swipe);
  const result = simulate({ swipe: clean, wind: state.turn.wind, shake, cups: target });
  state.throws += 1;
  state.stats.throws += 1;
  if (call != null) state.stats.called += 1;
  state.last = { n: state.turn.n, seat: 0, swipe: clean, wind: state.turn.wind, shake, pressure: p, called: call, cups: target, cup: result.cup, rim: result.rimTouches > 0 };
  if (result.cup != null) {
    state.racks[1] = target.filter((c) => c.id !== result.cup);
    state.made[0] += 1;
    state.stats.made += 1;
    if (call === result.cup) state.stats.calledMade += 1;
    note(state, call === result.cup ? "Called it and made it!" : `Made one. ${state.racks[1].length} left.`);
  } else note(state, result.rimTouches ? "Rimmed out." : "Missed.");
  if (!state.racks[1].length) {
    state.racksCleared += 1;
    state.phase = "done";
    note(state, `Rack cleared in ${state.throws} throws.`);
  }
  startTurn(state, 0);
  return state;
}

/** Practice: set the cups anywhere (no limit on reracks). */
export function practiceRerack(state0, spots) {
  const state = structuredClone(state0);
  const clean = spots.map((s) => ({ x: r4(Number(s?.x)), d: r4(Number(s?.d)) }));
  const problem = placementProblem(clean);
  if (problem) fail(problem);
  state.racks[1] = clean.map((s, i) => ({ id: i, x: s.x, d: s.d }));
  return state;
}

/** Practice: a fresh rack, keeping the drinks, wind and running totals. */
export function practiceReset(state0, { drinks, wind } = {}) {
  const state = structuredClone(state0);
  if (drinks != null) state.drinks = Math.max(0, Math.min(MAX_DRINKS, Math.round(Number(drinks) || 0)));
  if (wind && WIND_LEVELS[wind]) state.settings.wind = wind;
  state.pressure = [drinksPressure(state.drinks), 0];
  state.racks = [[], pyramid(4)];
  state.made = [0, 0];
  state.throws = 0;
  state.phase = "play";
  startTurn(state, 0);
  return state;
}
