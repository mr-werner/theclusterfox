// The Impostor Answer: the whole game as plain data and pure steps, so the
// server and the tests run exactly the same rules. The server keeps one state
// per room (api/apps/_impostor.js) and every phone sees it through view(),
// which never shows a phone anything it shouldn't know yet.
//
// Phases: lobby → deal → answer → discuss → vote → results → (deal …) → final.
// Clocks are stored as server times (endsAt). tick() moves a phase on when
// its clock runs out; it runs on every poll, so the game keeps going even if
// the host's phone is asleep.

import { QUESTIONS } from "../data/questions.js";
import { AGE_GROUPS, AVATARS, COLORS, DEFAULT_SETTINGS, LIMITS, MODES, OPTIONS, PLAYERS, PRESENCE, SCORING, TIMING } from "./config.js";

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

export const cleanName = (s) =>
  String(s ?? "")
    .replace(/\p{Cc}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LIMITS.name);
export const cleanAnswer = (s) =>
  String(s ?? "")
    .replace(/\p{Cc}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LIMITS.answer);
const cleanQuestion = (s) => {
  let q = String(s ?? "")
    .replace(/\p{Cc}/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LIMITS.question);
  if (q && !/[?!.]$/.test(q)) q += "?";
  return q;
};

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

const freshStats = () => ({ rounds: 0, correct: 0, votes: 0, impostor: 0, escapes: 0, votesAgainst: 0, votersFaced: 0 });

export function newGame({ code, hostId, hostName, avatar, color, account, now }) {
  const s = {
    code,
    hostId,
    createdAt: now,
    settings: structuredClone(DEFAULT_SETTINGS),
    customPairs: [],
    players: [],
    kicked: [],
    phase: "lobby",
    endsAt: null,
    paused: null,
    roundNo: 0,
    used: [],
    lastImpostors: [],
    round: null,
    history: [],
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

// ---------------------------------------------------------------- settings

/** The recipe this round will use, given the settings and who's playing. */
export function modeRecipe(settings, playerCount) {
  const base = settings.mode === "custom" ? { ...MODES.custom, ...settings.custom } : MODES[settings.mode] || MODES.classic;
  const gets = base.gets === "answers" ? "answers" : "question";
  const knows = gets === "answers" ? true : Boolean(base.knows);
  const most = Math.max(1, Math.floor((playerCount - 1) / 2));
  const impostors = Math.min(Math.max(1, Math.round(base.impostors) || 1), most);
  return { impostors, knows, gets };
}

/** Why a mode can't be picked with this many players, or null. */
export function modeProblem(mode, playerCount) {
  const m = MODES[mode];
  if (!m) return "Pick a game mode.";
  if (playerCount < m.minPlayers) return `${m.name} needs at least ${m.minPlayers} players.`;
  return null;
}

function applySettings(s, input) {
  const next = structuredClone(s.settings);
  const choose = (key) => {
    if (!(key in input)) return;
    const v = typeof OPTIONS[key][0] === "number" ? Number(input[key]) : input[key];
    if (!OPTIONS[key].includes(v)) fail("That option isn't available.");
    next[key] = v;
  };
  for (const key of ["rounds", "answerSec", "discussSec", "voteSec", "autoNextSec", "difficulty", "ageGroup", "customQuestions"]) choose(key);
  if ("mode" in input) {
    if (!MODES[input.mode]) fail("Pick a game mode.");
    next.mode = input.mode;
  }
  if ("categories" in input) {
    const ids = new Set(QUESTIONS.map((q) => q.category));
    const list = (Array.isArray(input.categories) ? input.categories : []).filter((c) => c === "random" || ids.has(c));
    next.categories = list.length && !list.includes("random") ? [...new Set(list)] : ["random"];
  }
  if (input.custom && typeof input.custom === "object") {
    const c = { ...next.custom };
    if ("impostors" in input.custom) c.impostors = Math.min(3, Math.max(1, Math.round(Number(input.custom.impostors)) || 1));
    if ("knows" in input.custom) c.knows = Boolean(input.custom.knows);
    if ("gets" in input.custom) c.gets = input.custom.gets === "answers" ? "answers" : "question";
    next.custom = c;
  }
  if (next.customQuestions === "only" && !s.customPairs.length && input.customQuestions === "only") {
    fail("Add at least one question pair of your own first.");
  }
  s.settings = next;
}

// ---------------------------------------------------------------- rounds

/** Questions that fit the settings, best match first, never repeating in a game while others are left. */
export function questionPool(s) {
  const st = s.settings;
  const maxAge = (AGE_GROUPS[st.ageGroup] || AGE_GROUPS.family).maxMinAge;
  const custom = s.customPairs.map((q) => ({ ...q, category: "custom", difficulty: "custom", minAge: 0, active: true }));
  if (st.customQuestions === "only" && custom.length) return { all: custom, custom: true };
  const allCats = st.categories.includes("random");
  const base = QUESTIONS.filter((q) => q.active && q.language === "en" && q.minAge <= maxAge);
  return {
    all: st.customQuestions === "mix" ? [...base, ...custom] : base,
    inCats: (q) => allCats || q.category === "custom" || st.categories.includes(q.category),
    custom: false,
  };
}

function choosePair(s, rand) {
  const { all, inCats } = questionPool(s);
  const used = new Set(s.used);
  const level = s.settings.difficulty === "mixed" ? pick(["easy", "medium", "hard"], rand) : s.settings.difficulty;
  const fits = (q) => (!inCats || inCats(q)) && (q.difficulty === level || q.difficulty === "custom");
  const tries = [
    (q) => !used.has(q.id) && fits(q),
    (q) => !used.has(q.id) && (!inCats || inCats(q)),
    (q) => !used.has(q.id),
  ];
  for (const ok of tries) {
    const list = all.filter(ok);
    if (list.length) return { pair: pick(list, rand), level };
  }
  // Every question has been asked this game: start the list over.
  s.used = [];
  return { pair: pick(all, rand), level };
}

/** Pick the impostors so everyone gets about the same share over a game. */
function chooseImpostors(s, ids, count, rand) {
  const share = (id) => {
    const st = findPlayer(s, id).stats;
    return st.rounds ? st.impostor / st.rounds : 0;
  };
  const chosen = [];
  let left = ids.slice();
  for (let k = 0; k < count; k++) {
    // Lowest share first; avoid repeating last round's impostor if we can.
    const fresh = left.filter((id) => !s.lastImpostors.includes(id));
    const from = fresh.length ? fresh : left;
    const low = Math.min(...from.map(share));
    const id = pick(
      from.filter((x) => share(x) <= low + 1e-9),
      rand,
    );
    chosen.push(id);
    left = left.filter((x) => x !== id);
  }
  return chosen;
}

function startRound(s, now, rand) {
  const ids = s.players.map((p) => p.id);
  if (ids.length < PLAYERS.min) fail(`You need at least ${PLAYERS.min} players.`);
  const recipe = modeRecipe(s.settings, ids.length);
  if (s.settings.mode === "double" && ids.length < MODES.double.minPlayers) recipe.impostors = 1;
  const { pair, level } = choosePair(s, rand);
  s.used.push(pair.id);
  const impostors = chooseImpostors(s, ids, recipe.impostors, rand);
  s.lastImpostors = impostors;
  s.roundNo += 1;
  s.round = {
    n: s.roundNo,
    players: ids,
    impostors,
    recipe,
    pair: { id: pair.id, majority: pair.majority, impostor: pair.impostor, category: pair.category, difficulty: pair.difficulty === "custom" ? level : pair.difficulty },
    order: shuffle(ids, rand),
    answers: {},
    peek: null, // No Question mode: true once the impostor's own clock has started
    peekEndsAt: null,
    arrived: [], // who answered, in the order their first answer came in
    readyToVote: [],
    votes: {},
    result: null,
    cancelled: null,
    startedAt: now,
  };
  s.phase = "deal";
  s.endsAt = now + TIMING.dealMs;
  s.paused = null;
}

const secs = (n) => (n ? n * 1000 : null);
const inRound = (s, id) => Boolean(s.round?.players.includes(id));
const isImpostor = (s, id) => Boolean(s.round?.impostors.includes(id));

function toAnswer(s, now) {
  s.paused = null;
  s.phase = "answer";
  s.endsAt = s.settings.answerSec ? now + secs(s.settings.answerSec) : null;
}

/**
 * No Question mode: what the impostor sees. The first few answers from the
 * others, in the order they came in, shown live as each one arrives.
 */
export function peekAnswers(s) {
  const r = s.round;
  const order = r.arrived ?? r.players.filter((id) => r.answers[id]);
  return order
    .filter((id) => r.players.includes(id) && !isImpostor(s, id) && r.answers[id])
    .slice(0, TIMING.peekCount)
    .map((id) => r.answers[id]);
}

/** Two answers count as the same if they only differ in case, spacing, punctuation or a leading "a", "an" or "the". */
export const sameAnswer = (a, b) => {
  const key = (t) =>
    String(t ?? "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim()
      .replace(/^(a|an|the) /, "")
      .replace(/s$/, "");
  return key(a) !== "" && key(a) === key(b);
};

/** No Question mode: everyone else is done (or out of time), so the impostor gets a short clock of their own. */
function startPeek(s, now) {
  const r = s.round;
  r.peek = true;
  r.peekEndsAt = s.settings.answerSec ? Math.max(now + TIMING.impostorPeekSec * 1000, s.endsAt ?? 0) : null;
  s.endsAt = r.peekEndsAt;
}

const peekMode = (s) => s.round?.recipe.gets === "answers";

/**
 * Is answering over? In No Question mode the impostor first waits for the
 * others (or the clock), then peeks and gets a short clock of their own.
 */
function answeringDone(s, now, rand, clockRanOut) {
  const r = s.round;
  if (peekMode(s) && !r.peek) {
    if (r.players.every((id) => r.answers[id])) return true;
    const crewDone = r.players.filter((id) => !isImpostor(s, id)).every((id) => r.answers[id]);
    if (crewDone || clockRanOut) startPeek(s, now);
    return false;
  }
  return clockRanOut || r.players.every((id) => r.answers[id]);
}

function toDiscuss(s, now) {
  s.paused = null;
  s.phase = "discuss";
  s.round.readyToVote = [];
  s.endsAt = s.settings.discussSec ? now + secs(s.settings.discussSec) : null;
}

function toVote(s, now) {
  s.paused = null;
  s.phase = "vote";
  s.endsAt = s.settings.voteSec ? now + secs(s.settings.voteSec) : null;
}

/** Score the round. Missed votes count as no accusation; missing answers just show as blank. */
export function scoreRound(round) {
  const impostors = new Set(round.impostors);
  const crew = round.players.filter((id) => !impostors.has(id));
  const points = Object.fromEntries(round.players.map((id) => [id, 0]));
  const correct = [];
  for (const id of crew) {
    const target = round.votes[id];
    if (target && impostors.has(target)) {
      points[id] += SCORING.correctVote;
      correct.push(id);
    } else {
      points[id] += SCORING.wrongVote;
    }
  }
  const impostorResults = round.impostors.map((id) => {
    const against = crew.filter((v) => round.votes[v] === id).length;
    const caught = against * 2 >= crew.length;
    let pts = caught ? SCORING.impostorCaught : SCORING.impostorEscapes;
    if (against === 0) pts += SCORING.impostorNoVotes;
    points[id] += pts;
    return { id, against, eligible: crew.length, caught, points: pts };
  });
  const tally = {};
  for (const id of round.players) {
    const t = round.votes[id];
    if (t) tally[t] = (tally[t] ?? 0) + 1;
  }
  return { points, correct, impostors: impostorResults, tally };
}

function toResults(s, now) {
  s.paused = null;
  const r = s.round;
  s.phase = "results";
  if (!r.cancelled) {
    r.result = scoreRound(r);
    for (const id of r.players) {
      const p = findPlayer(s, id);
      if (!p) continue;
      p.score += r.result.points[id] ?? 0;
      p.stats.rounds += 1;
      if (isImpostor(s, id)) {
        const ir = r.result.impostors.find((x) => x.id === id);
        p.stats.impostor += 1;
        p.stats.votesAgainst += ir.against;
        p.stats.votersFaced += ir.eligible;
        if (!ir.caught) p.stats.escapes += 1;
      } else {
        if (r.votes[id]) p.stats.votes += 1;
        if (r.result.correct.includes(id)) p.stats.correct += 1;
      }
    }
    s.history.push({ n: r.n, impostors: r.impostors.slice(), caught: r.result.impostors.filter((x) => x.caught).map((x) => x.id) });
  }
  const auto = s.settings.autoNextSec;
  s.endsAt = auto ? now + TIMING.revealMs + auto * 1000 : null;
}

const lastRound = (s) => s.settings.rounds > 0 && s.roundNo >= s.settings.rounds;

function toFinal(s) {
  s.phase = "final";
  s.endsAt = null;
  s.paused = null;
}

function nextFromResults(s, now, rand) {
  if (lastRound(s)) return toFinal(s);
  if (s.players.length < PLAYERS.min) fail(`You need at least ${PLAYERS.min} players for another round.`);
  startRound(s, now, rand);
}

function cancelRound(s, now, why) {
  s.round.cancelled = why;
  s.round.result = null;
  s.phase = "results";
  s.endsAt = null;
  s.paused = null;
  void now;
}

/** Someone left mid-round: carry on without them, or call the round off. */
function dropFromRound(s, id, now, rand) {
  const r = s.round;
  if (!r || !["deal", "answer", "discuss", "vote"].includes(s.phase) || !r.players.includes(id)) return;
  r.players = r.players.filter((x) => x !== id);
  r.order = r.order.filter((x) => x !== id);
  delete r.answers[id];
  delete r.votes[id];
  r.readyToVote = r.readyToVote.filter((x) => x !== id);
  for (const [voter, target] of Object.entries(r.votes)) if (target === id) delete r.votes[voter];
  const wasImpostor = r.impostors.includes(id);
  r.impostors = r.impostors.filter((x) => x !== id);
  if (!r.impostors.length) return cancelRound(s, now, "The impostor left, so this round doesn't count.");
  if (r.players.length < PLAYERS.min) return cancelRound(s, now, `Fewer than ${PLAYERS.min} players are left, so this round doesn't count.`);
  if (r.players.length - r.impostors.length < 2) return cancelRound(s, now, "Not enough players are left to vote, so this round doesn't count.");
  void wasImpostor;
  // They may have been the one everyone was waiting on.
  if (s.phase === "answer" && answeringDone(s, now, rand, false)) toDiscuss(s, now);
  else if (s.phase === "discuss" && r.players.every((x) => r.readyToVote.includes(x))) toVote(s, now);
  else if (s.phase === "vote" && r.players.every((x) => r.votes[x])) toResults(s, now);
}

function advance(s, now, rand) {
  if (s.phase === "deal") return toAnswer(s, now);
  if (s.phase === "answer") return toDiscuss(s, now);
  if (s.phase === "discuss") return toVote(s, now);
  if (s.phase === "vote") return toResults(s, now);
  if (s.phase === "results") return nextFromResults(s, now, rand);
  return null;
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
  for (let guard = 0; guard < 4; guard++) {
    if (s.endsAt == null || now < s.endsAt + (s.phase === "answer" || s.phase === "vote" ? TIMING.graceMs : 0)) break;
    if (s.phase === "answer") {
      if (answeringDone(s, now, rand, true)) toDiscuss(s, now);
      // else the impostor's peek just started, with a clock of its own
    } else if (s.phase === "results") {
      try {
        nextFromResults(s, now, rand);
      } catch {
        s.endsAt = null;
      }
    } else {
      advance(s, now, rand);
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
  s.lastImpostors = [];
  s.round = null;
  s.history = [];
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
      me.seen = now;
      if (action.name) me.name = checkName(s, action.name, playerId);
      return s;
    }
    addPlayer(s, { id: playerId, name: action.name, avatar: action.avatar, color: action.color, account: action.account, now });
    return s;
  }

  if (!me) fail("You're not in this room any more. Join again.");
  me.seen = now;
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

    case "addPair": {
      needHost();
      if (s.phase !== "lobby") fail("Add questions in the lobby.");
      if (s.customPairs.length >= LIMITS.customPairs) fail(`That's the most custom pairs a room can hold (${LIMITS.customPairs}).`);
      const majority = cleanQuestion(action.majority);
      const impostor = cleanQuestion(action.impostor);
      if (!majority || !impostor) fail("Fill in both questions.");
      if (majority.toLowerCase() === impostor.toLowerCase()) fail("The two questions need to be different.");
      let n = s.customPairs.length + 1;
      while (s.customPairs.some((q) => q.id === `custom-${n}`)) n++;
      s.customPairs.push({ id: `custom-${n}`, majority, impostor, language: "en" });
      return s;
    }

    case "removePair": {
      needHost();
      if (s.phase !== "lobby") fail("Change questions in the lobby.");
      s.customPairs = s.customPairs.filter((q) => q.id !== action.id);
      if (!s.customPairs.length && s.settings.customQuestions !== "off") s.settings.customQuestions = "off";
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
      if (!inRound(s, playerId)) fail("You'll join in next round.");
      if (peekMode(s) && isImpostor(s, playerId) && !r.peek && !peekAnswers(s).length) fail("Wait a moment: you'll see the first answer soon.");
      const text = cleanAnswer(action.text);
      if (!text) fail("Type an answer first.");
      // No Question mode: the impostor can't just copy an answer they were shown.
      if (peekMode(s) && isImpostor(s, playerId) && peekAnswers(s).some((seen) => sameAnswer(seen, text))) {
        fail("Someone already said that. Come up with your own answer.");
      }
      r.answers[playerId] = text;
      r.arrived ??= [];
      if (!r.arrived.includes(playerId)) r.arrived.push(playerId);
      if (answeringDone(s, now, rand, false)) toDiscuss(s, now);
      return s;
    }

    case "readyToVote": {
      if (s.phase !== "discuss") fail("Discussion is over.");
      if (!inRound(s, playerId)) fail("You'll join in next round.");
      if (!r.readyToVote.includes(playerId)) r.readyToVote.push(playerId);
      if (r.players.every((id) => r.readyToVote.includes(id))) toVote(s, now);
      return s;
    }

    case "vote": {
      if (s.phase !== "vote") fail("Voting is closed.");
      if (!inRound(s, playerId)) fail("You'll join in next round.");
      if (action.target === playerId) fail("You can't vote for yourself.");
      if (!inRound(s, action.target)) fail("Pick someone who's playing this round.");
      r.votes[playerId] = action.target;
      if (r.players.every((id) => r.votes[id])) toResults(s, now);
      return s;
    }

    case "skip": {
      // The host moves the game on without waiting for the clock.
      needHost();
      if (!["deal", "answer", "discuss", "vote"].includes(s.phase)) fail("Nothing to skip right now.");
      if (s.phase === "answer" && peekMode(s) && !r.peek) {
        startPeek(s, now);
        return s;
      }
      s.paused = null;
      advance(s, now, rand);
      return s;
    }

    case "pause": {
      needHost();
      if (!["deal", "answer", "discuss", "vote", "results"].includes(s.phase)) fail("Nothing to pause.");
      if (s.paused) return s;
      s.paused = { at: now, left: s.endsAt == null ? null : Math.max(0, s.endsAt - now), peekLeft: r?.peekEndsAt ? Math.max(0, r.peekEndsAt - now) : null };
      return s;
    }

    case "resume": {
      needHost();
      if (!s.paused) return s;
      if (s.paused.left != null) s.endsAt = now + Math.max(s.paused.left, 3000);
      if (s.paused.peekLeft != null && r) r.peekEndsAt = now + Math.max(s.paused.peekLeft, 3000);
      s.paused = null;
      return s;
    }

    case "next": {
      needHost();
      if (s.phase !== "results") fail("Finish this round first.");
      nextFromResults(s, now, rand);
      return s;
    }

    case "end": {
      needHost();
      if (s.phase === "lobby" || s.phase === "final") fail("There's no game going.");
      if (!s.history.length) {
        resetScores(s);
        s.phase = "lobby";
        return s;
      }
      toFinal(s);
      return s;
    }

    case "restart": {
      needHost();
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

    case "lobby": {
      needHost();
      if (s.phase !== "final") fail("Finish this game first.");
      resetScores(s);
      s.phase = "lobby";
      s.game += 1;
      return s;
    }

    case "kick": {
      needHost();
      const target = findPlayer(s, action.playerId);
      if (!target) return s;
      if (target.id === playerId) fail("You can't remove yourself. Leave the room instead.");
      dropFromRound(s, target.id, now, rand);
      s.players = s.players.filter((p) => p !== target);
      if (!s.kicked.includes(target.id)) s.kicked.push(target.id);
      return s;
    }

    case "leave": {
      dropFromRound(s, playerId, now, rand);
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
  const modeIssue = modeProblem(s.settings.mode, s.players.length);
  if (modeIssue) return modeIssue;
  if (s.settings.customQuestions === "only" && !s.customPairs.length) return "Add a question pair of your own, or turn custom questions off.";
  return null;
}

// ---------------------------------------------------------------- final

/** Awards and rankings for the final screen. */
export function finalStats(s) {
  const ranked = s.players.slice().sort((a, b) => b.score - a.score || b.stats.correct - a.stats.correct || a.name.localeCompare(b.name));
  let place = 0;
  let prev = null;
  const rows = ranked.map((p, i) => {
    if (prev == null || p.score !== prev) place = i + 1;
    prev = p.score;
    return { id: p.id, place, score: p.score, correct: p.stats.correct, votes: p.stats.votes, impostor: p.stats.impostor, escapes: p.stats.escapes };
  });
  const top = rows.filter((r) => r.place === 1).map((r) => r.id);
  const best = (list, key, better) => {
    const fit = list.filter((p) => key(p) > 0);
    if (!fit.length) return null;
    fit.sort(better);
    return fit[0].id;
  };
  const voteShare = (p) => (p.stats.votersFaced ? p.stats.votesAgainst / p.stats.votersFaced : 1);
  const convincing = best(
    s.players,
    (p) => p.stats.escapes,
    (a, b) => b.stats.escapes - a.stats.escapes || voteShare(a) - voteShare(b),
  );
  const accuracy = (p) => (p.stats.votes ? p.stats.correct / p.stats.votes : 0);
  const detective = best(
    s.players,
    (p) => p.stats.correct,
    (a, b) => b.stats.correct - a.stats.correct || accuracy(b) - accuracy(a),
  );
  return { rows, winners: top, convincing, detective, rounds: s.history.length };
}

// ---------------------------------------------------------------- view

/** What one phone gets to see. */
export function view(s, playerId, now) {
  const me = findPlayer(s, playerId) || null;
  const r = s.round;
  const showResults = s.phase === "results" || s.phase === "final";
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
    const mine = r.players.includes(playerId);
    const imp = mine && isImpostor(s, playerId);
    round = { n: r.n, category: r.pair.category, difficulty: r.pair.difficulty, playing: mine, players: r.players.length };
    if (s.phase === "deal" || s.phase === "answer") {
      if (mine) {
        if (!imp) round.question = r.pair.majority;
        else if (r.recipe.gets === "question") round.question = r.pair.impostor;
        else round.question = null;
        // Only modes where impostors are told say so.
        round.role = r.recipe.knows ? (imp ? "impostor" : "crew") : null;
        round.gets = r.recipe.knows && imp ? r.recipe.gets : null;
        round.myAnswer = r.answers[playerId] ?? "";
        if (imp && r.recipe.gets === "answers") {
          round.peek = peekAnswers(s);
          round.peekOpen = Boolean(r.peek);
          round.peekEndsAt = r.peekEndsAt;
        }
      }
      round.submitted = r.players.filter((id) => r.answers[id]).length;
      round.knows = r.recipe.knows;
      round.impostors = r.recipe.impostors;
    }
    if (s.phase === "discuss" || s.phase === "vote" || showResults) {
      round.majority = r.pair.majority;
      round.answers = r.order.map((id) => ({ id, text: r.answers[id] ?? null }));
      round.impostors = r.recipe.impostors;
    }
    if (s.phase === "discuss") {
      round.readyToVote = r.readyToVote.length;
      round.iAmReady = r.readyToVote.includes(playerId);
      if (r.recipe.knows && mine) round.role = imp ? "impostor" : "crew";
    }
    if (s.phase === "vote") {
      round.voted = Object.keys(r.votes).length;
      round.myVote = r.votes[playerId] ?? null;
      if (r.recipe.knows && mine) round.role = imp ? "impostor" : "crew";
    }
    if (showResults) {
      round.cancelled = r.cancelled;
      round.impostorQuestion = r.recipe.gets === "question" ? r.pair.impostor : null;
      round.recipe = r.recipe;
      round.impostorIds = r.impostors;
      round.votes = r.votes;
      round.result = r.result;
      round.last = lastRound(s);
    }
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
    customPairs: s.hostId === playerId ? s.customPairs : s.customPairs.map((q) => ({ id: q.id })),
    roundNo: s.roundNo,
    rounds: s.settings.rounds,
    round,
    startProblem: s.phase === "lobby" ? startProblem(s) : null,
    final: s.phase === "final" ? finalStats(s) : null,
    stats: s.phase === "final" ? Object.fromEntries(s.players.map((p) => [p.id, p.stats])) : null,
  };
}
