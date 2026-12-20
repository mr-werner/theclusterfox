// The Impostor Answer: checks the question bank and plays whole games with
// the same rules the server uses.
import assert from "node:assert/strict";

import { CATEGORIES, QUESTIONS } from "../data/questions.js";
import { DEFAULT_SETTINGS, PRESENCE, SCORING, TIMING } from "../model/config.js";
import { act, cleanCode, finalStats, newGame, ROOM_CODE, scoreRound, tick, view } from "../model/game.js";

// ---- question bank
assert.ok(QUESTIONS.length >= 300, `at least 300 pairs (have ${QUESTIONS.length})`);
const ids = new Set();
const texts = new Set();
const cats = new Set(CATEGORIES.map((c) => c.id));
for (const q of QUESTIONS) {
  assert.ok(!ids.has(q.id), `unique id ${q.id}`);
  ids.add(q.id);
  for (const key of ["id", "majority", "impostor", "category", "difficulty", "minAge", "language", "active"]) assert.ok(key in q, `${q.id} has ${key}`);
  assert.ok(cats.has(q.category), `${q.id} category`);
  assert.ok(["easy", "medium", "hard"].includes(q.difficulty), `${q.id} difficulty`);
  assert.ok([7, 10, 13, 18].includes(q.minAge), `${q.id} minAge`);
  assert.ok(q.majority.endsWith("?") && q.impostor.endsWith("?"), `${q.id} questions end with ?`);
  assert.notEqual(q.majority, q.impostor, `${q.id} differs`);
  for (const t of [q.majority, q.impostor]) {
    assert.ok(!texts.has(t.toLowerCase()), `question used once: ${t}`);
    texts.add(t.toLowerCase());
  }
}
for (const c of CATEGORIES) assert.ok(QUESTIONS.filter((q) => q.category === c.id).length >= 25, `${c.id} has enough pairs`);
for (const d of ["easy", "medium", "hard"]) assert.ok(QUESTIONS.filter((q) => q.difficulty === d).length >= 40, `${d} has enough pairs`);

// ---- codes
assert.equal(cleanCode(" ab-c 23x "), "ABC23X");
assert.ok(ROOM_CODE.test("ABC234"));
assert.ok(!ROOM_CODE.test("ABC10O"));

// ---- scoring
{
  const round = { players: ["a", "b", "c", "d"], impostors: ["c"], votes: { a: "c", b: "d", c: "a", d: "c" } };
  const r = scoreRound(round);
  // 2 of 3 eligible voters → caught
  assert.equal(r.points.a, SCORING.correctVote);
  assert.equal(r.points.b, 0);
  assert.equal(r.points.d, SCORING.correctVote);
  assert.equal(r.points.c, SCORING.impostorCaught);
  assert.equal(r.impostors[0].against, 2);
  assert.equal(r.impostors[0].eligible, 3);
}
{
  // 1 of 3 votes → escaped; impostor's own vote never counts
  const r = scoreRound({ players: ["a", "b", "c", "d"], impostors: ["c"], votes: { a: "c", b: "d", d: "b", c: "a" } });
  assert.equal(r.points.c, SCORING.impostorEscapes);
}
{
  // nobody votes for the impostor (one abstains) → escape plus bonus
  const r = scoreRound({ players: ["a", "b", "c", "d"], impostors: ["c"], votes: { a: "b", b: "a" } });
  assert.equal(r.points.c, SCORING.impostorEscapes + SCORING.impostorNoVotes);
  assert.equal(r.points.d, 0);
}
{
  // exactly half of 4 eligible → caught
  const r = scoreRound({ players: ["a", "b", "c", "d", "e"], impostors: ["e"], votes: { a: "e", b: "e", c: "a", d: "a" } });
  assert.equal(r.impostors[0].caught, true);
}
{
  // two impostors, scored one by one
  const r = scoreRound({ players: ["a", "b", "c", "d", "e", "f"], impostors: ["a", "b"], votes: { c: "a", d: "a", e: "b", f: "c", a: "b", b: "c" } });
  assert.equal(r.impostors.find((x) => x.id === "a").caught, true);
  assert.equal(r.impostors.find((x) => x.id === "b").caught, false);
  assert.equal(r.points.a, 0, "impostors earn nothing for votes");
  assert.equal(r.points.b, SCORING.impostorEscapes);
}

// ---- a whole game
let seed = 7;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
let now = 1_000_000;
const names = ["Justin", "Ava", "Ben", "Cleo", "Dev", "Eli"];
const pid = (i) => `player-${i}-xxxx`;

function room(n, settings = {}) {
  let s = newGame({ code: "ABC234", hostId: pid(0), hostName: names[0], now });
  for (let i = 1; i < n; i++) s = act(s, pid(i), { type: "join", name: names[i] }, { now, rand });
  s = act(s, pid(0), { type: "settings", ...settings }, { now, rand });
  return s;
}
const everyone = (s) => s.players.map((p) => p.id);

function playRound(s, voteFor) {
  assert.equal(s.phase, "deal");
  now += TIMING.dealMs + 10;
  tick(s, now, rand);
  assert.equal(s.phase, "answer");
  const r = s.round;
  // Privacy: crew sees the majority question, the impostor the other one, nobody learns their role.
  for (const id of r.players) {
    const v = view(s, id, now);
    if (r.impostors.includes(id)) {
      if (r.recipe.gets === "question") assert.equal(v.round.question, r.pair.impostor);
      assert.ok(!JSON.stringify(v).includes(r.pair.majority), "impostor can't see majority question");
    } else {
      assert.equal(v.round.question, r.pair.majority);
      assert.ok(!JSON.stringify(v).includes(r.pair.impostor), "crew can't see the impostor question");
    }
    if (!r.recipe.knows) assert.equal(v.round.role, null);
    assert.ok(!("impostorIds" in v.round));
  }
  for (const id of r.players) {
    if (r.recipe.gets === "answers" && r.impostors.includes(id)) continue;
    s = act(s, id, { type: "answer", text: `answer from ${id}` }, { now, rand });
  }
  if (r.recipe.gets === "answers") {
    const imp = s.round.impostors[0];
    const v = view(s, imp, now);
    assert.ok(Array.isArray(v.round.peek) && v.round.peek.length > 0, "impostor peeks");
    assert.equal(v.round.question, null);
    s = act(s, imp, { type: "answer", text: "a guess" }, { now, rand });
  }
  assert.equal(s.phase, "discuss");
  const dv = view(s, s.round.players[0], now);
  assert.equal(dv.round.answers.length, s.round.players.length);
  assert.ok(!JSON.stringify(dv).includes(s.round.pair.impostor), "the impostor question stays hidden while discussing");
  for (const id of s.round.players) s = act(s, id, { type: "readyToVote" }, { now, rand });
  assert.equal(s.phase, "vote");
  const ids2 = s.round.players;
  for (const [i, id] of ids2.entries()) {
    const target = voteFor(s, id, i);
    s = act(s, id, { type: "vote", target }, { now, rand });
    if (s.phase === "vote") {
      const v = view(s, ids2[0], now);
      assert.ok(!("votes" in v.round), "votes stay hidden while voting");
    }
  }
  assert.equal(s.phase, "results");
  return s;
}

{
  let s = room(4, { rounds: 10 });
  assert.equal(s.settings.answerSec, DEFAULT_SETTINGS.answerSec);
  assert.throws(() => act(s, pid(1), { type: "start" }, { now, rand }), /host/);
  s = act(s, pid(0), { type: "start" }, { now, rand });
  const seen = new Set();
  const impostorCount = {};
  for (let n = 1; n <= 10; n++) {
    // Everyone accuses whoever they like, never themselves.
    s = playRound(s, (st, id) => {
      const imp = st.round.impostors[0];
      return id === imp ? st.round.players.find((x) => x !== id) : imp;
    });
    assert.ok(!seen.has(s.round.pair.id), "no repeats in a game");
    seen.add(s.round.pair.id);
    impostorCount[s.round.impostors[0]] = (impostorCount[s.round.impostors[0]] ?? 0) + 1;
    assert.ok(s.round.result.impostors[0].caught);
    if (n < 10) {
      s = act(s, pid(0), { type: "next" }, { now, rand });
    }
  }
  // Balanced: 10 rounds over 4 players → 2 or 3 each.
  for (const id of everyone(s)) assert.ok(impostorCount[id] >= 2 && impostorCount[id] <= 3, `balanced impostor turns ${JSON.stringify(impostorCount)}`);
  s = act(s, pid(0), { type: "next" }, { now, rand });
  assert.equal(s.phase, "final");
  const f = finalStats(s);
  assert.equal(f.rows.length, 4);
  assert.ok(f.detective);
  // Everyone always caught the impostor: each crew vote scored 100.
  const total = s.players.reduce((a, p) => a + p.score, 0);
  assert.equal(total, 10 * 3 * SCORING.correctVote);
  s = act(s, pid(0), { type: "playAgain" }, { now, rand });
  assert.equal(s.phase, "deal");
  assert.ok(s.players.every((p) => p.score === 0));
}

// Timers: answers and votes close by the clock; a missing answer is just blank.
{
  let s = room(3, { answerSec: 15, discussSec: 30, voteSec: 15 });
  s = act(s, pid(0), { type: "start" }, { now, rand });
  now += TIMING.dealMs + 10;
  tick(s, now, rand);
  s = act(s, pid(0), { type: "answer", text: "Dog" }, { now, rand });
  s = act(s, pid(0), { type: "answer", text: "Cat" }, { now, rand }); // edits are fine
  assert.equal(s.round.answers[pid(0)], "Cat");
  // pause holds the clock
  s = act(s, pid(0), { type: "pause" }, { now, rand });
  now += 60_000;
  tick(s, now, rand);
  assert.equal(s.phase, "answer");
  s = act(s, pid(0), { type: "resume" }, { now, rand });
  now += 15_000 + TIMING.graceMs + 10;
  tick(s, now, rand);
  assert.equal(s.phase, "discuss");
  assert.equal(view(s, pid(1), now).round.answers.filter((a) => a.text === null).length, 2);
  now += 30_000 + 10;
  tick(s, now, rand);
  assert.equal(s.phase, "vote");
  assert.throws(() => act(s, pid(1), { type: "vote", target: pid(1) }, { now, rand }), /yourself/);
  now += 15_000 + TIMING.graceMs + 10;
  tick(s, now, rand);
  assert.equal(s.phase, "results");
  // Nobody voted: the impostor escaped with no votes.
  assert.equal(s.round.result.impostors[0].points, SCORING.impostorEscapes + SCORING.impostorNoVotes);
}

// Double impostor needs 6, and scores both.
{
  let s = room(5);
  s = act(s, pid(0), { type: "settings", mode: "double" }, { now, rand });
  assert.match(s.phase === "lobby" ? view(s, pid(0), now).startProblem : "", /at least 6/);
  s = act(s, pid(5), { type: "join", name: names[5] }, { now, rand });
  s = act(s, pid(0), { type: "start" }, { now, rand });
  assert.equal(s.round.impostors.length, 2);
  s = playRound(s, (st, id) => st.round.players.find((x) => x !== id));
  assert.equal(s.round.result.impostors.length, 2);
}

// Undercover: the impostor is told, and so is everyone else (that they're not).
{
  let s = room(4, { mode: "undercover" });
  s = act(s, pid(0), { type: "start" }, { now, rand });
  now += TIMING.dealMs + 10;
  tick(s, now, rand);
  const imp = s.round.impostors[0];
  assert.equal(view(s, imp, now).round.role, "impostor");
  assert.equal(view(s, s.round.players.find((x) => x !== imp), now).round.role, "crew");
}

// No Question mode: the impostor waits, peeks, then answers.
{
  let s = room(4, { mode: "noquestion" });
  s = act(s, pid(0), { type: "start" }, { now, rand });
  s = playRound(s, (st, id) => st.round.players.find((x) => x !== id));
  assert.equal(view(s, pid(0), now).round.impostorQuestion, null);
}

// No Question mode, live: the impostor sees the first answers the moment
// they arrive, in order, never more than three, and can answer any time.
{
  let s = room(5, { mode: "noquestion" });
  s = act(s, pid(0), { type: "start" }, { now, rand });
  now += TIMING.dealMs + 10;
  tick(s, now, rand);
  const imp = s.round.impostors[0];
  const crew = s.round.players.filter((x) => x !== imp);
  assert.deepEqual(view(s, imp, now).round.peek, []);
  assert.throws(() => act(s, imp, { type: "answer", text: "too soon" }, { now, rand }), /first answer/);
  s = act(s, crew[2], { type: "answer", text: "first" }, { now, rand });
  assert.deepEqual(view(s, imp, now).round.peek, ["first"]);
  s = act(s, crew[0], { type: "answer", text: "second" }, { now, rand });
  s = act(s, crew[3], { type: "answer", text: "third" }, { now, rand });
  s = act(s, crew[1], { type: "answer", text: "fourth" }, { now, rand });
  assert.equal(s.phase, "answer", "still waiting on the impostor");
  const v = view(s, imp, now).round;
  assert.deepEqual(v.peek, ["first", "second", "third"], "only the first three, in the order they came");
  assert.equal(v.peekOpen, true);
  // No copying what they were shown, even with different case or a "the".
  for (const copy of ["first", "The First!", "  SECOND ", "thirds"]) {
    assert.throws(() => act(s, imp, { type: "answer", text: copy }, { now, rand }), /already said/, copy);
  }
  s = act(s, imp, { type: "answer", text: "fourth" }, { now, rand }); // not one they were shown
  assert.equal(s.phase, "discuss");
}
{
  // The impostor answers early; the round moves on once the rest are in.
  let s = room(4, { mode: "noquestion" });
  s = act(s, pid(0), { type: "start" }, { now, rand });
  now += TIMING.dealMs + 10;
  tick(s, now, rand);
  const imp = s.round.impostors[0];
  const crew = s.round.players.filter((x) => x !== imp);
  s = act(s, crew[0], { type: "answer", text: "first" }, { now, rand });
  s = act(s, imp, { type: "answer", text: "early bluff" }, { now, rand });
  s = act(s, crew[1], { type: "answer", text: "second" }, { now, rand });
  assert.equal(s.phase, "answer");
  s = act(s, crew[2], { type: "answer", text: "third" }, { now, rand });
  assert.equal(s.phase, "discuss");
}

// Custom questions only.
{
  let s = room(3);
  s = act(s, pid(0), { type: "addPair", majority: "What's a good name for a cat", impostor: "What's a good name for a boat" }, { now, rand });
  s = act(s, pid(0), { type: "settings", customQuestions: "only" }, { now, rand });
  s = act(s, pid(0), { type: "start" }, { now, rand });
  assert.equal(s.round.pair.majority, "What's a good name for a cat?");
}

// The impostor leaves mid-round: that round doesn't count.
{
  let s = room(4);
  s = act(s, pid(0), { type: "start" }, { now, rand });
  const imp = s.round.impostors[0];
  s = act(s, imp === pid(0) ? pid(0) : pid(0), { type: imp === pid(0) ? "leave" : "kick", playerId: imp }, { now, rand });
  assert.equal(s.phase, "results");
  assert.ok(s.round.cancelled);
  assert.ok(!s.players.some((p) => p.id === imp));
}

// The host goes quiet: hosting moves to someone who's still here.
{
  let s = room(3);
  now += PRESENCE.hostAwayMs + 1000;
  s = act(s, pid(1), { type: "ping" }, { now, rand });
  assert.equal(s.hostId, pid(1));
}

// Kicked players can't walk back in; full rooms stop at 12.
{
  let s = room(3);
  s = act(s, pid(0), { type: "kick", playerId: pid(2) }, { now, rand });
  assert.throws(() => act(s, pid(2), { type: "join", name: "Back" }, { now, rand }), /removed/);
  for (let i = 3; i < 13; i++) s = act(s, `extra-${i}-xxxx`, { type: "join", name: `P${i}` }, { now, rand });
  assert.equal(s.players.length, 12);
  assert.throws(() => act(s, "extra-99-xxxx", { type: "join", name: "Late" }, { now, rand }), /full/);
}

console.log(`impostor ok (${QUESTIONS.length} question pairs)`);
