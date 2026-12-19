// WitFox: the whole game as plain data and pure steps, so the server and the
// tests run exactly the same rules. The server keeps one state per room
// (api/apps/_wit.js) and every phone sees it through view(), which never
// shows a phone anything it shouldn't know yet.
//
// A game is a few head-to-head rounds and, if it's on, a finale:
//   lobby → intro → answer → (vote → reveal) for each matchup → scores → intro …
//   finale: intro → answer (one prompt for everyone) → vote → reveal → final.
// In a head-to-head round every prompt goes to exactly two players and every
// player gets two prompts. Everyone who didn't write a pair of answers votes
// for the one they like. Clocks are stored as server times (endsAt); tick()
// moves a phase on when its clock runs out, on every poll.

import { PROMPTS } from "../data/prompts.js";
import { AGE_GROUPS, AVATARS, COLORS, DEFAULT_SETTINGS, LIMITS, OPTIONS, PLAYERS, PRESENCE, SCORING, TIMING } from "./config.js";

export const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE = /^[A-HJ-NP-Z2-9]{6}$/;
export const cleanCode = (s) =>
  String(s ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);

export class GameError extends Error {}
const fail = (message) => {
  throw new GameError(message);
};

const tidy = (s, max) =>
  String(s ?? "")
    .replace(/\p{Cc}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
export const cleanName = (s) => tidy(s, LIMITS.name);
export const cleanAnswer = (s) => tidy(s, LIMITS.answer);
const cleanPrompt = (s) => tidy(s, LIMITS.prompt);
/** Two answers that read the same once case, spaces and end punctuation are ignored. */
export const sameAnswer = (a, b) => {
  const k = (t) =>
    String(t ?? "")
      .toLowerCase()
      .replace(/[\s.!?,'"’]+/g, "");
  return Boolean(a && b) && k(a) === k(b);
};

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const freshStats = () => ({ votes: 0, wins: 0, sweeps: 0, matchups: 0, jinxes: 0, best: null });

export function newGame({ code, hostId, hostName, avatar, color, account, now }) {
  const s = {
    code,
    hostId,
    createdAt: now,
    settings: structuredClone(DEFAULT_SETTINGS),
    customPrompts: [],
    players: [],
    kicked: [],
    phase: "lobby",
    endsAt: null,
    paused: null,
    roundNo: 0,
    used: [],
    pairsSeen: [],
    round: null,
    game: 1,
  };
  addPlayer(s, { id: hostId, name: hostName, avatar, color, account, now });
  return s;
}

const findPlayer = (s, id) => s.players.find((p) => p.id === id);
export const isConnected = (p, now) => Boolean(p) && now - (p.seen ?? 0) < PRESENCE.connectedMs;

function addPlayer(s, { id, name, avatar, color, account, now }) {
  const clean = checkName(s, name, id);
  if (s.players.length >= PLAYERS.max) fail(`This room is full (${PLAYERS.max} players).`);
  const taken = new Set(s.players.map((p) => p.color));
  const colorId = COLORS.some((c) => c.id === color) && !taken.has(color) ? color : (COLORS.find((c) => !taken.has(c.id))?.id ?? COLORS[0].id);
  const usedAvatars = new Set(s.players.map((p) => p.avatar));
  const avatarId = AVATARS.some((a) => a.id === avatar) ? avatar : (AVATARS.find((a) => !usedAvatars.has(a.id))?.id ?? AVATARS[0].id);
  const p = { id, name: clean, avatar: avatarId, color: colorId, account: Boolean(account), ready: false, seen: now, joinedAt: now, score: 0, stats: freshStats() };
  s.players.push(p);
  return p;
}

function checkName(s, raw, exceptId) {
  const name = cleanName(raw);
  if (!name) fail("Type a nickname.");
  const clash = s.players.find((p) => p.id !== exceptId && p.name.toLowerCase() === name.toLowerCase());
  if (clash) fail(`Someone here is already called ${clash.name}. Try another nickname.`);
  return name;
}

function applySettings(s, input) {
  const next = structuredClone(s.settings);
  for (const key of ["rounds", "answerSec", "voteSec", "revealSec", "ageGroup", "customPrompts"]) {
    if (!(key in input)) continue;
    const v = typeof OPTIONS[key][0] === "number" ? Number(input[key]) : input[key];
    if (!OPTIONS[key].includes(v)) fail("That option isn't available.");
    next[key] = v;
  }
  if ("finale" in input) next.finale = Boolean(input.finale);
  if (next.customPrompts === "only" && input.customPrompts === "only" && !s.customPrompts.length) fail("Add at least one prompt of your own first.");
  s.settings = next;
}

// ---------------------------------------------------------------- rounds

const totalRounds = (s) => s.settings.rounds + (s.settings.finale ? 1 : 0);
const isFinale = (s, n) => s.settings.finale && n === totalRounds(s);
/** Points multiplier: round 1 ×1, round 2 ×2, and the finale one more than the last head-to-head round. */
export const multiplierFor = (n) => n;

/** Prompts that fit the settings. */
export function promptPool(s) {
  const maxAge = (AGE_GROUPS[s.settings.ageGroup] || AGE_GROUPS.family).maxMinAge;
  const custom = s.customPrompts.map((p) => ({ ...p, minAge: 0, active: true }));
  if (s.settings.customPrompts === "only" && custom.length) return custom;
  const base = PROMPTS.filter((p) => p.active && p.minAge <= maxAge);
  return s.settings.customPrompts === "mix" ? [...custom, ...base] : base;
}

/** Take `count` prompts nobody has seen this game; custom ones come first when mixed in. */
function drawPrompts(s, count, rand) {
  const pool = promptPool(s);
  const out = [];
  for (let k = 0; k < count; k++) {
    let fresh = pool.filter((p) => !s.used.includes(p.id) && !out.includes(p));
    if (!fresh.length) {
      // Every prompt has been used this game: start over (fine for "custom only" with a short list).
      s.used = [];
      fresh = pool.filter((p) => !out.includes(p));
      if (!fresh.length) fresh = pool;
    }
    const custom = fresh.filter((p) => String(p.id).startsWith("custom-"));
    const from = custom.length && s.settings.customPrompts === "mix" && rand() < 0.5 ? custom : fresh;
    const p = from[Math.floor(rand() * from.length)];
    out.push(p);
    s.used.push(p.id);
  }
  return out;
}

/**
 * Seat the players in a ring and hand prompt i to seats i and i+1, so every
 * player gets exactly two prompts and two different opponents. Try a few
 * seatings and keep the one that repeats the fewest pairings from earlier
 * rounds.
 */
export function pairUp(ids, seen, rand) {
  let best = null;
  for (let t = 0; t < 12; t++) {
    const ring = shuffle(ids, rand);
    const pairs = ring.map((id, i) => [id, ring[(i + 1) % ring.length]]);
    const repeats = pairs.filter(([a, b]) => seen.includes([a, b].sort().join("|"))).length;
    if (!best || repeats < best.repeats) best = { pairs, repeats };
    if (!repeats) break;
  }
  return best.pairs;
}

function startRound(s, now, rand) {
  const ids = s.players.map((p) => p.id);
  if (ids.length < PLAYERS.min) fail(`You need at least ${PLAYERS.min} players.`);
  s.roundNo += 1;
  const finale = isFinale(s, s.roundNo);
  let prompts;
  if (finale) {
    const [p] = drawPrompts(s, 1, rand);
    prompts = [{ id: p.id, text: p.text, authors: ids.slice(), answers: {}, order: shuffle(ids, rand) }];
  } else {
    const pairs = pairUp(ids, s.pairsSeen, rand);
    for (const [a, b] of pairs) s.pairsSeen.push([a, b].sort().join("|"));
    const drawn = drawPrompts(s, pairs.length, rand);
    prompts = pairs.map((authors, i) => ({ id: drawn[i].id, text: drawn[i].text, authors, answers: {}, order: shuffle(authors, rand) }));
  }
  s.round = {
    n: s.roundNo,
    kind: finale ? "finale" : "duel",
    mult: multiplierFor(s.roundNo),
    players: ids,
    prompts,
    matchups: shuffle(
      prompts.map((_, i) => i),
      rand,
    ),
    at: -1,
    votes: {},
    results: [],
    delta: Object.fromEntries(ids.map((id) => [id, 0])),
    startedAt: now,
  };
  s.phase = "intro";
  s.endsAt = now + TIMING.introMs;
  s.paused = null;
}

const secs = (n) => (n ? n * 1000 : null);
const inRound = (s, id) => Boolean(s.round?.players.includes(id));
const myPrompts = (r, id) => r.prompts.map((p, i) => ({ p, i })).filter(({ p }) => p.authors.includes(id));

function toAnswer(s, now) {
  s.paused = null;
  s.phase = "answer";
  const sec = s.round.kind === "finale" && s.settings.answerSec ? Math.min(s.settings.answerSec, TIMING.finaleAnswerSec) : s.settings.answerSec;
  s.endsAt = sec ? now + secs(sec) : null;
}

/** Everyone still here has answered all their prompts. */
function answeringDone(s) {
  const r = s.round;
  const here = new Set(s.players.map((p) => p.id));
  return r.prompts.every((p) => p.authors.every((id) => !here.has(id) || p.answers[id]));
}

/** Who may vote on the current matchup: everyone in the room who didn't write it. */
function voters(s) {
  const r = s.round;
  const p = r.prompts[r.matchups[r.at]];
  if (!p) return [];
  if (r.kind === "finale") return s.players.map((x) => x.id);
  return s.players.map((x) => x.id).filter((id) => !p.authors.includes(id));
}

/** Answers in the order they're shown, without their authors (for voting). */
const shownAnswers = (p) => p.order.filter((id) => p.answers[id]);

/** The matchup needs no vote: nobody answered, only one did, or both said the same thing. */
function noVoteNeeded(s) {
  const r = s.round;
  const p = r.prompts[r.matchups[r.at]];
  const given = shownAnswers(p);
  if (r.kind === "finale") return given.length < 2;
  return given.length < 2 || sameAnswer(p.answers[p.authors[0]], p.answers[p.authors[1]]);
}

/** Move on to the next matchup (or the leaderboard after the last). */
function nextMatchup(s, now) {
  const r = s.round;
  r.votes = {};
  r.at += 1;
  if (r.at >= r.matchups.length) return toScores(s, now);
  const p = r.prompts[r.matchups[r.at]];
  // Nobody answered at all: skip it quietly.
  if (!shownAnswers(p).length) {
    r.results.push({ prompt: r.matchups[r.at], outcome: "empty", votes: {}, points: {} });
    return nextMatchup(s, now);
  }
  if (noVoteNeeded(s) || !voters(s).length) return toReveal(s, now);
  s.paused = null;
  s.phase = "vote";
  s.endsAt = s.settings.voteSec ? now + secs(s.settings.voteSec) : null;
}

/** Score one matchup. `votes` maps voter → author picked. */
export function scoreMatchup(prompt, votes, { mult = 1, finale = false } = {}) {
  const given = prompt.authors.filter((id) => prompt.answers[id]);
  const points = Object.fromEntries(prompt.authors.map((id) => [id, 0]));
  const tally = Object.fromEntries(prompt.authors.map((id) => [id, 0]));
  for (const target of Object.values(votes)) if (target in tally && prompt.answers[target]) tally[target] += 1;
  if (finale) {
    for (const id of given) points[id] += tally[id] * SCORING.vote * mult;
    const top = Math.max(0, ...given.map((id) => tally[id]));
    const winners = top > 0 ? given.filter((id) => tally[id] === top) : [];
    for (const id of winners) points[id] += SCORING.win * mult;
    return { outcome: "finale", tally, points, winners, sweep: null };
  }
  const [a, b] = prompt.authors;
  if (given.length === 0) return { outcome: "empty", tally, points, winners: [], sweep: null };
  if (given.length === 1) {
    points[given[0]] += SCORING.byDefault * mult;
    return { outcome: "default", tally, points, winners: given, sweep: null };
  }
  if (sameAnswer(prompt.answers[a], prompt.answers[b])) return { outcome: "jinx", tally, points, winners: [], sweep: null };
  points[a] += tally[a] * SCORING.vote * mult;
  points[b] += tally[b] * SCORING.vote * mult;
  const cast = tally[a] + tally[b];
  if (tally[a] === tally[b]) return { outcome: "tie", tally, points, winners: [], sweep: null };
  const w = tally[a] > tally[b] ? a : b;
  points[w] += SCORING.win * mult;
  const sweep = cast >= 2 && tally[w] === cast ? w : null;
  if (sweep) points[w] += SCORING.sweep * mult;
  return { outcome: "win", tally, points, winners: [w], sweep };
}

function toReveal(s, now) {
  const r = s.round;
  const idx = r.matchups[r.at];
  const p = r.prompts[idx];
  const res = scoreMatchup(p, r.votes, { mult: r.mult, finale: r.kind === "finale" });
  r.results.push({ prompt: idx, ...res, votes: { ...r.votes } });
  for (const [id, pts] of Object.entries(res.points)) {
    const pl = findPlayer(s, id);
    r.delta[id] = (r.delta[id] ?? 0) + pts;
    if (!pl) continue;
    pl.score += pts;
    const st = pl.stats;
    if (p.answers[id]) {
      st.matchups += 1;
      st.votes += res.tally[id] ?? 0;
      if (res.winners.includes(id)) st.wins += 1;
      if (res.sweep === id) st.sweeps += 1;
      if (res.outcome === "jinx") st.jinxes += 1;
      const got = res.tally[id] ?? 0;
      if (got > 0 && (!st.best || got > st.best.votes)) st.best = { votes: got, text: p.answers[id], prompt: p.text };
    }
  }
  s.paused = null;
  s.phase = "reveal";
  s.endsAt = s.settings.revealSec ? now + secs(s.settings.revealSec) : null;
}

const lastRound = (s) => s.roundNo >= totalRounds(s);

function toScores(s, now) {
  s.paused = null;
  if (lastRound(s)) return toFinal(s);
  s.phase = "scores";
  s.endsAt = s.settings.revealSec ? now + TIMING.scoresMs : null;
}

function toFinal(s) {
  s.phase = "final";
  s.endsAt = null;
  s.paused = null;
}

function advance(s, now, rand) {
  if (s.phase === "intro") return toAnswer(s, now);
  if (s.phase === "answer") return nextMatchup(s, now);
  if (s.phase === "vote") return toReveal(s, now);
  if (s.phase === "reveal") return nextMatchup(s, now);
  if (s.phase === "scores") return startRound(s, now, rand);
  return null;
}

/** Someone left mid-game: their answers still get shown, their vote goes. */
function dropFromRound(s, id, now) {
  const r = s.round;
  if (!r) return;
  if (s.phase === "vote") {
    delete r.votes[id];
  }
  // Run the "is everyone done?" checks once they're gone.
  const gone = s.players.filter((p) => p.id !== id);
  const was = s.players;
  s.players = gone;
  if (s.phase === "answer" && answeringDone(s)) nextMatchup(s, now);
  else if (s.phase === "vote" && votingDone(s, now)) toReveal(s, now);
  s.players = was;
}

/** Every connected voter has voted (anyone away just doesn't hold the game up). */
function votingDone(s, now) {
  const r = s.round;
  const list = voters(s);
  const waiting = list.filter((id) => !r.votes[id] && isConnected(findPlayer(s, id), now));
  return list.some((id) => r.votes[id]) && !waiting.length;
}

/** Hand hosting to someone who's here if the host has been gone a while. */
function hostWatch(s, now) {
  const host = findPlayer(s, s.hostId);
  if (host && now - (host.seen ?? 0) < PRESENCE.hostAwayMs) return false;
  const here = s.players.filter((p) => isConnected(p, now)).sort((a, b) => (b.seen ?? 0) - (a.seen ?? 0));
  if (!here.length || here[0].id === s.hostId) return false;
  s.hostId = here[0].id;
  s.hostNote = { at: now, name: here[0].name };
  return true;
}

/** Move the clock along. Returns true when something changed. */
export function tick(s, now, rand = Math.random) {
  let changed = hostWatch(s, now);
  if (s.paused) return changed;
  for (let guard = 0; guard < 6; guard++) {
    if (s.endsAt == null || now < s.endsAt + (s.phase === "answer" || s.phase === "vote" ? TIMING.graceMs : 0)) break;
    try {
      advance(s, now, rand);
    } catch {
      // Not enough players left for another round: wait for the host.
      s.endsAt = null;
    }
    changed = true;
  }
  return changed;
}

function resetScores(s) {
  for (const p of s.players) {
    p.score = 0;
    p.stats = freshStats();
    p.ready = false;
  }
  s.roundNo = 0;
  s.used = [];
  s.pairsSeen = [];
  s.round = null;
  s.endsAt = null;
  s.paused = null;
}

// ---------------------------------------------------------------- moves

/**
 * Apply one player's move. Returns the new state (the input isn't changed).
 * Throws GameError with a message to show when it isn't allowed.
 */
export function act(state, playerId, action, { now, rand = Math.random } = {}) {
  const s = structuredClone(state);
  const me = findPlayer(s, playerId);
  if (me) me.seen = now;
  tick(s, now, rand);
  const type = action?.type;

  if (type === "join") {
    if (s.kicked.includes(playerId)) fail("The host removed you from this room.");
    if (me) {
      if (action.name) me.name = checkName(s, action.name, playerId);
      return s;
    }
    addPlayer(s, { id: playerId, name: action.name, avatar: action.avatar, color: action.color, account: action.account, now });
    return s;
  }

  if (!me) fail("You're not in this room any more. Join again.");
  const host = s.hostId === playerId;
  const needHost = () => host || fail("Only the host can do that.");
  const r = s.round;

  switch (type) {
    case "ping":
      return s;

    case "profile": {
      if ("name" in action) me.name = checkName(s, action.name, playerId);
      if ("avatar" in action) {
        if (!AVATARS.some((a) => a.id === action.avatar)) fail("Pick an avatar.");
        me.avatar = action.avatar;
      }
      if ("color" in action) {
        if (!COLORS.some((c) => c.id === action.color)) fail("Pick a color.");
        const owner = s.players.find((p) => p.color === action.color && p !== me);
        if (owner) fail(`${owner.name} already has that color.`);
        me.color = action.color;
      }
      return s;
    }

    case "ready": {
      if (s.phase !== "lobby") fail("The game has already started.");
      me.ready = action.ready == null ? !me.ready : Boolean(action.ready);
      return s;
    }

    case "settings": {
      needHost();
      if (s.phase !== "lobby") fail("Settings are locked while a game is on. Restart to change them.");
      applySettings(s, action);
      return s;
    }

    case "addPrompt": {
      needHost();
      if (s.phase !== "lobby") fail("Add prompts in the lobby.");
      if (s.customPrompts.length >= LIMITS.customPrompts) fail(`That's the most prompts a room can hold (${LIMITS.customPrompts}).`);
      const text = cleanPrompt(action.text);
      if (!text) fail("Type a prompt first.");
      if (s.customPrompts.some((p) => p.text.toLowerCase() === text.toLowerCase())) fail("You've already added that one.");
      let n = s.customPrompts.length + 1;
      while (s.customPrompts.some((p) => p.id === `custom-${n}`)) n++;
      s.customPrompts.push({ id: `custom-${n}`, text });
      return s;
    }

    case "removePrompt": {
      needHost();
      if (s.phase !== "lobby") fail("Change prompts in the lobby.");
      s.customPrompts = s.customPrompts.filter((p) => p.id !== action.id);
      if (!s.customPrompts.length && s.settings.customPrompts !== "off") s.settings.customPrompts = "off";
      return s;
    }

    case "start": {
      needHost();
      if (s.phase !== "lobby") fail("The game has already started.");
      const problem = startProblem(s);
      if (problem) fail(problem);
      resetScores(s);
      startRound(s, now, rand);
      return s;
    }

    case "answer": {
      if (s.phase !== "answer") fail("Answering time is over.");
      if (!inRound(s, playerId)) fail("You'll get prompts next round. You can still vote.");
      const i = Number(action.prompt);
      const p = r.prompts[i];
      if (!p || !p.authors.includes(playerId)) fail("That prompt isn't yours.");
      const text = cleanAnswer(action.text);
      if (!text) fail("Type an answer first.");
      p.answers[playerId] = text;
      if (answeringDone(s)) nextMatchup(s, now);
      return s;
    }

    case "vote": {
      if (s.phase !== "vote") fail("Voting is closed.");
      const p = r.prompts[r.matchups[r.at]];
      if (!voters(s).includes(playerId)) fail("You can't vote on your own answer.");
      // Phones only know the answers by slot, so voting never reveals who wrote what.
      const m = /^slot-(\d+)$/.exec(String(action.slot ?? ""));
      const target = m ? p.order[Number(m[1])] : null;
      if (!target || !p.answers[target]) fail("Pick one of the answers.");
      if (target === playerId) fail("You can't vote for your own answer.");
      r.votes[playerId] = target;
      if (votingDone(s, now)) toReveal(s, now);
      return s;
    }

    case "skip": {
      // The host moves the game on without waiting for the clock.
      needHost();
      if (!["intro", "answer", "vote", "reveal", "scores"].includes(s.phase)) fail("Nothing to skip right now.");
      s.paused = null;
      advance(s, now, rand);
      return s;
    }

    case "pause": {
      needHost();
      if (!["intro", "answer", "vote", "reveal", "scores"].includes(s.phase)) fail("Nothing to pause.");
      if (s.paused) return s;
      s.paused = { at: now, left: s.endsAt == null ? null : Math.max(0, s.endsAt - now) };
      return s;
    }

    case "resume": {
      needHost();
      if (!s.paused) return s;
      if (s.paused.left != null) s.endsAt = now + Math.max(s.paused.left, 3000);
      s.paused = null;
      return s;
    }

    case "end": {
      needHost();
      if (s.phase === "lobby" || s.phase === "final") fail("There's no game going.");
      if (!s.players.some((p) => p.score)) {
        resetScores(s);
        s.phase = "lobby";
        return s;
      }
      toFinal(s);
      return s;
    }

    case "restart":
    case "lobby": {
      needHost();
      if (type === "lobby" && s.phase !== "final") fail("Finish this game first.");
      resetScores(s);
      s.phase = "lobby";
      s.game += 1;
      return s;
    }

    case "playAgain": {
      needHost();
      if (s.phase !== "final") fail("Finish this game first.");
      if (s.players.length < PLAYERS.min) fail(`You need at least ${PLAYERS.min} players.`);
      resetScores(s);
      s.game += 1;
      startRound(s, now, rand);
      return s;
    }

    case "kick": {
      needHost();
      const target = findPlayer(s, action.playerId);
      if (!target) return s;
      if (target.id === playerId) fail("You can't remove yourself. Leave the room instead.");
      dropFromRound(s, target.id, now);
      s.players = s.players.filter((p) => p !== target);
      if (!s.kicked.includes(target.id)) s.kicked.push(target.id);
      return s;
    }

    case "leave": {
      dropFromRound(s, playerId, now);
      s.players = s.players.filter((p) => p !== me);
      if (s.hostId === playerId) {
        const here = s.players.filter((p) => isConnected(p, now));
        s.hostId = (here[0] ?? s.players[0])?.id ?? s.hostId;
      }
      return s;
    }

    case "makeHost": {
      const target = findPlayer(s, action.playerId ?? playerId);
      if (!target) fail("That player left.");
      const away = !isConnected(findPlayer(s, s.hostId), now);
      if (!host && !(away && target.id === playerId)) fail("Only the host can hand over hosting.");
      s.hostId = target.id;
      s.hostNote = null;
      return s;
    }

    default:
      fail("Unknown move.");
  }
  return s;
}

/** Why the host can't start yet, or null. */
export function startProblem(s) {
  if (s.players.length < PLAYERS.min) return `You need at least ${PLAYERS.min} players. Share the code to invite more.`;
  if (s.settings.customPrompts === "only" && !s.customPrompts.length) return "Add a prompt of your own, or turn custom prompts off.";
  return null;
}

// ---------------------------------------------------------------- final

/** Rankings and awards for the final screen. */
export function finalStats(s) {
  const ranked = s.players.slice().sort((a, b) => b.score - a.score || b.stats.votes - a.stats.votes || a.name.localeCompare(b.name));
  let place = 0;
  let prev = null;
  const rows = ranked.map((p, i) => {
    if (prev == null || p.score !== prev) place = i + 1;
    prev = p.score;
    return { id: p.id, place, score: p.score, votes: p.stats.votes, wins: p.stats.wins, sweeps: p.stats.sweeps, matchups: p.stats.matchups };
  });
  const most = (key) => {
    const fit = s.players.filter((p) => key(p) > 0).sort((a, b) => key(b) - key(a) || b.score - a.score);
    return fit.length ? fit[0].id : null;
  };
  const bestLine = s.players
    .filter((p) => p.stats.best)
    .map((p) => ({ id: p.id, ...p.stats.best }))
    .sort((a, b) => b.votes - a.votes)[0] ?? null;
  return {
    rows,
    winners: rows.filter((r) => r.place === 1 && r.score > 0).map((r) => r.id),
    crowd: most((p) => p.stats.votes),
    sweeper: most((p) => p.stats.sweeps),
    bestLine,
    rounds: s.roundNo,
  };
}

// ---------------------------------------------------------------- view

/** What one phone gets to see. */
export function view(s, playerId, now) {
  const me = findPlayer(s, playerId) || null;
  const r = s.round;
  const players = s.players.map((p) => ({
    id: p.id,
    name: p.name,
    avatar: p.avatar,
    color: p.color,
    account: p.account,
    ready: p.ready,
    connected: isConnected(p, now),
    score: p.score,
    inRound: inRound(s, p.id),
  }));

  let round = null;
  if (r && s.phase !== "lobby") {
    round = { n: r.n, kind: r.kind, mult: r.mult, total: totalRounds(s), playing: r.players.includes(playerId), matchups: r.matchups.length, at: r.at };
    if (s.phase === "intro" || s.phase === "answer") {
      round.mine = myPrompts(r, playerId).map(({ p, i }) => ({ i, text: p.text, answer: p.answers[playerId] ?? "" }));
      const here = new Set(s.players.map((p) => p.id));
      // Who's finished (not what they wrote), so the room can see who's still typing.
      round.done = r.players.filter((id) => here.has(id) && myPrompts(r, id).every(({ p }) => p.answers[id]));
      round.waiting = r.players.filter((id) => here.has(id) && !round.done.includes(id));
    }
    if ((s.phase === "vote" || s.phase === "reveal") && r.at >= 0 && r.at < r.matchups.length) {
      const p = r.prompts[r.matchups[r.at]];
      const reveal = s.phase === "reveal";
      const res = reveal ? r.results.at(-1) : null;
      round.matchup = {
        no: r.at + 1,
        prompt: p.text,
        // During voting the answers are anonymous: a slot letter and the text only.
        answers: (reveal ? p.order.filter((id) => p.answers[id] || r.kind !== "finale") : shownAnswers(p)).map((id, k) => ({
          slot: k,
          key: reveal ? id : `slot-${p.order.indexOf(id)}`,
          text: p.answers[id] ?? null,
          mine: id === playerId,
          author: reveal ? id : null,
          votes: reveal ? (res.tally[id] ?? 0) : null,
          voters: reveal ? Object.keys(res.votes).filter((v) => res.votes[v] === id) : null,
          points: reveal ? (res.points[id] ?? 0) : null,
        })),
        authors: reveal ? p.authors : null,
        iWrote: p.authors.includes(playerId),
        canVote: s.phase === "vote" && voters(s).includes(playerId),
        voted: s.phase === "vote" ? Object.keys(r.votes).length : null,
        voters: s.phase === "vote" ? voters(s).length : null,
        myVote: s.phase === "vote" && r.votes[playerId] ? `slot-${p.order.indexOf(r.votes[playerId])}` : null,
        outcome: reveal ? res.outcome : null,
        winners: reveal ? res.winners : null,
        sweep: reveal ? res.sweep : null,
      };
    }
    if (s.phase === "scores" || s.phase === "final") round.delta = r.delta;
    round.last = lastRound(s);
  }

  return {
    code: s.code,
    game: s.game,
    phase: s.phase,
    endsAt: s.endsAt,
    paused: Boolean(s.paused),
    pausedLeft: s.paused?.left ?? null,
    hostId: s.hostId,
    hostNote: s.hostNote && now - s.hostNote.at < 30000 ? s.hostNote.name : null,
    me: me ? { id: me.id, name: me.name, avatar: me.avatar, color: me.color, ready: me.ready } : null,
    players,
    settings: s.settings,
    customPrompts: s.hostId === playerId ? s.customPrompts : s.customPrompts.map((p) => ({ id: p.id })),
    roundNo: s.roundNo,
    totalRounds: totalRounds(s),
    round,
    startProblem: s.phase === "lobby" ? startProblem(s) : null,
    final: s.phase === "final" ? finalStats(s) : null,
  };
}
