// WitFox: checks the prompt bank and plays whole games with the same rules
// the server uses.
import assert from "node:assert/strict";

import { PROMPTS, TOPICS } from "../data/prompts.js";
import { PRESENCE, SCORING, TIMING } from "../model/config.js";
import { act, cleanCode, finalStats, newGame, pairUp, ROOM_CODE, sameAnswer, scoreMatchup, tick, view } from "../model/game.js";

// ---- prompt bank
assert.ok(PROMPTS.length >= 300, `at least 300 prompts (have ${PROMPTS.length})`);
const ids = new Set();
const texts = new Set();
const topics = new Set(TOPICS.map((t) => t.id));
for (const p of PROMPTS) {
  assert.ok(!ids.has(p.id), `unique id ${p.id}`);
  ids.add(p.id);
  assert.ok(topics.has(p.topic), `${p.id} topic`);
  assert.ok([7, 13].includes(p.minAge), `${p.id} minAge`);
  assert.ok(p.text.length > 10 && p.text.length <= 120, `${p.id} length`);
  assert.ok(!/\s$|^\s/.test(p.text), `${p.id} trimmed`);
  assert.ok(!texts.has(p.text.toLowerCase()), `prompt used once: ${p.text}`);
  texts.add(p.text.toLowerCase());
}
assert.ok(PROMPTS.filter((p) => p.minAge <= 10).length >= 250, "enough all-ages prompts");
for (const t of TOPICS) assert.ok(PROMPTS.filter((p) => p.topic === t.id).length >= 20, `${t.id} has enough prompts`);

// ---- codes and answers
assert.equal(cleanCode(" ab-c 23x "), "ABC23X");
assert.ok(ROOM_CODE.test("ABC234"));
assert.ok(sameAnswer("A Banana!", "a banana"));
assert.ok(!sameAnswer("banana", "bananas"));
assert.ok(!sameAnswer("", ""));

// ---- pairing: everyone gets exactly two prompts and two different opponents
let seed = 11;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
for (const n of [3, 4, 5, 8, 10]) {
  const list = Array.from({ length: n }, (_, i) => `p${i}`);
  const pairs = pairUp(list, [], rand);
  assert.equal(pairs.length, n);
  for (const id of list) assert.equal(pairs.filter((p) => p.includes(id)).length, 2, `${id} gets two prompts`);
  for (const [a, b] of pairs) assert.notEqual(a, b);
}

// ---- scoring
{
  const p = { authors: ["a", "b"], answers: { a: "x", b: "y" } };
  let r = scoreMatchup(p, { c: "a", d: "a", e: "b" }, { mult: 1 });
  assert.equal(r.outcome, "win");
  assert.equal(r.points.a, 2 * SCORING.vote + SCORING.win);
  assert.equal(r.points.b, SCORING.vote);
  r = scoreMatchup(p, { c: "a", d: "a" }, { mult: 2 });
  assert.equal(r.sweep, "a");
  assert.equal(r.points.a, 2 * (2 * SCORING.vote + SCORING.win + SCORING.sweep));
  r = scoreMatchup(p, { c: "a" }, { mult: 1 });
  assert.equal(r.sweep, null, "one voter is never a sweep");
  r = scoreMatchup(p, { c: "a", d: "b" }, { mult: 1 });
  assert.equal(r.outcome, "tie");
  assert.equal(r.points.a, SCORING.vote);
  r = scoreMatchup({ authors: ["a", "b"], answers: { a: "Pickles", b: "pickles!" } }, {}, { mult: 1 });
  assert.equal(r.outcome, "jinx");
  assert.equal(r.points.a + r.points.b, 0);
  r = scoreMatchup({ authors: ["a", "b"], answers: { b: "hi" } }, {}, { mult: 3 });
  assert.equal(r.outcome, "default");
  assert.equal(r.points.b, 3 * SCORING.byDefault);
  r = scoreMatchup({ authors: ["a", "b", "c"], answers: { a: "1", b: "2", c: "3" } }, { a: "b", b: "c", c: "b" }, { mult: 3, finale: true });
  assert.deepEqual(r.winners, ["b"]);
  assert.equal(r.points.b, 3 * (2 * SCORING.vote + SCORING.win));
  assert.equal(r.points.c, 3 * SCORING.vote);
  assert.equal(r.points.a, 0);
}

// ---- a whole game
let now = 1_000_000;
const join = (s, id, name) => act(s, id, { type: "join", name }, { now, rand });
const seeAll = (s) => {
  for (const p of s.players) p.seen = now;
};

function play(count, settings = {}, { jinx = false, skipAnswer = null } = {}) {
  const names = ["Justin", "Ava", "Ben", "Cleo", "Dev", "Eli", "Fay", "Gus", "Hana", "Ivo"];
  let s = newGame({ code: "ABC234", hostId: "p0", hostName: names[0], now });
  for (let i = 1; i < count; i++) s = join(s, `p${i}`, names[i]);
  assert.equal(view(s, "p0", now).startProblem, count >= 3 ? null : view(s, "p0", now).startProblem);
  s = act(s, "p0", { type: "settings", ...settings }, { now, rand });
  s = act(s, "p0", { type: "start" }, { now, rand });
  const total = s.settings.rounds + (s.settings.finale ? 1 : 0);
  const seenPrompts = new Set();
  for (let round = 1; round <= total; round++) {
    assert.equal(s.phase, "intro");
    assert.equal(s.round.n, round);
    now += TIMING.introMs + 10;
    seeAll(s);
    tick(s, now, rand);
    assert.equal(s.phase, "answer");
    for (const p of s.round.prompts) {
      assert.ok(!seenPrompts.has(p.id), "no prompt repeats in a game");
      seenPrompts.add(p.id);
    }
    // Everyone answers their prompts (one player may skip one).
    for (const pl of s.players) {
      const v = view(s, pl.id, now);
      const mine = v.round.mine;
      assert.equal(mine.length, s.round.kind === "finale" ? 1 : 2, "two prompts each, one in the finale");
      for (const m of mine) {
        if (skipAnswer === pl.id && round === 1) continue;
        const text = jinx && round === 1 ? "same thing" : `${pl.name} on ${m.i} r${round}`;
        s = act(s, pl.id, { type: "answer", prompt: m.i, text }, { now, rand });
      }
    }
    if (skipAnswer && round === 1) {
      assert.equal(s.phase, "answer", "waits for the missing answer");
      now += s.settings.answerSec * 1000 + TIMING.graceMs + 10;
      seeAll(s);
      tick(s, now, rand);
    }
    // Matchups.
    let guard = 0;
    while (s.phase === "vote" || s.phase === "reveal") {
      if (++guard > 40) throw new Error("stuck");
      if (s.phase === "vote") {
        const v0 = view(s, "p0", now);
        const m = s.round.prompts[s.round.matchups[s.round.at]];
        // Nobody can see who wrote what while voting.
        for (const a of v0.round.matchup.answers) assert.equal(a.author, null);
        for (const pl of s.players) {
          const v = view(s, pl.id, now);
          if (!v.round.matchup.canVote) {
            assert.ok(m.authors.includes(pl.id));
            assert.throws(() => act(s, pl.id, { type: "vote", slot: v.round.matchup.answers[0].key }, { now, rand }));
            continue;
          }
          const options = v.round.matchup.answers.filter((a) => !a.mine);
          s = act(s, pl.id, { type: "vote", slot: options[0].key }, { now, rand });
          if (s.phase !== "vote") break;
        }
      }
      assert.equal(s.phase, "reveal");
      const rv = view(s, "p1", now).round.matchup;
      assert.ok(rv.authors.length >= 2);
      for (const a of rv.answers) assert.ok(a.author);
      now += s.settings.revealSec * 1000 + 10;
      seeAll(s);
      tick(s, now, rand);
    }
    if (round < total) {
      assert.equal(s.phase, "scores");
      now += TIMING.scoresMs + 10;
      seeAll(s);
      tick(s, now, rand);
    }
  }
  assert.equal(s.phase, "final");
  return s;
}

{
  const s = play(3);
  const f = finalStats(s);
  assert.equal(f.rows.length, 3);
  assert.equal(f.rounds, 3);
  assert.ok(f.rows[0].score > 0);
  assert.ok(f.winners.length >= 1);
}
{
  const s = play(8, { rounds: 3 });
  assert.equal(s.round.kind, "finale");
  assert.equal(s.round.mult, 4);
  assert.ok(finalStats(s).bestLine);
}
{
  // Jinx: every pair says the same thing in round 1, so nobody scores then.
  const s = play(4, { rounds: 1, finale: false }, { jinx: true });
  assert.ok(s.players.every((p) => p.score === 0));
  assert.ok(s.players.every((p) => p.stats.jinxes === 2));
}
{
  // A missing answer: the other player wins by default.
  const s = play(5, { rounds: 1, finale: false }, { skipAnswer: "p2" });
  const r = s.round.results.filter((x) => x.outcome === "default");
  assert.equal(r.length, 2);
}

// ---- someone leaves during voting, and the host goes quiet
{
  now += 1000;
  let s = newGame({ code: "ABC234", hostId: "h", hostName: "Host", now });
  for (const id of ["a", "b", "c"]) s = join(s, id, `P${id}`);
  s = act(s, "h", { type: "start" }, { now, rand });
  s = act(s, "h", { type: "skip" }, { now, rand }); // past the intro
  for (const pl of s.players) for (const m of (view(s, pl.id, now).round.mine ?? [])) s = act(s, pl.id, { type: "answer", prompt: m.i, text: `${pl.id}${m.i}` }, { now, rand });
  assert.equal(s.phase, "vote");
  const m = s.round.prompts[s.round.matchups[s.round.at]];
  const voter = s.players.find((p) => !m.authors.includes(p.id) && p.id !== "h");
  const other = s.players.find((p) => !m.authors.includes(p.id) && p.id !== voter.id);
  s = act(s, other.id, { type: "vote", slot: view(s, other.id, now).round.matchup.answers[0].key }, { now, rand });
  assert.equal(s.phase, "vote");
  s = act(s, voter.id, { type: "leave" }, { now, rand });
  assert.equal(s.phase, "reveal", "the last voter leaving closes the vote");
  // Pause holds the clock.
  s = act(s, s.hostId, { type: "pause" }, { now, rand });
  now += 60_000;
  tick(s, now, rand);
  assert.equal(s.phase, "reveal");
  // The host has been away a while: hosting moves to someone who's here.
  const keep = s.players.find((p) => p.id !== s.hostId);
  keep.seen = now;
  now += PRESENCE.hostAwayMs - 1000;
  keep.seen = now;
  now += 2000;
  assert.ok(tick(s, now, rand));
  assert.equal(s.hostId, keep.id);
}

// ---- custom prompts, kicked players, a full room
{
  let s = newGame({ code: "ABC234", hostId: "h", hostName: "Host", now });
  assert.throws(() => act(s, "h", { type: "settings", customPrompts: "only" }, { now, rand }));
  s = act(s, "h", { type: "addPrompt", text: "The best name for our group chat" }, { now, rand });
  assert.throws(() => act(s, "h", { type: "addPrompt", text: "the best name for our group chat" }, { now, rand }));
  s = act(s, "h", { type: "settings", customPrompts: "only", rounds: 1 }, { now, rand });
  for (const id of ["a", "b", "c"]) s = join(s, id, `P${id}`);
  assert.equal(view(s, "a", now).customPrompts[0].text, undefined, "only the host sees custom prompt text in the lobby");
  s = act(s, "h", { type: "start" }, { now, rand });
  assert.ok(s.round.prompts.every((p) => p.text === "The best name for our group chat"));
  s = act(s, "h", { type: "kick", playerId: "c" }, { now, rand });
  assert.throws(() => join(s, "c", "Back"));
}
{
  let s = newGame({ code: "ABC234", hostId: "h", hostName: "Host", now });
  for (let i = 1; i < 10; i++) s = join(s, `p${i}`, `P${i}`);
  assert.throws(() => join(s, "late", "Late"), /full/);
  assert.throws(() => join(s, "dupe", "p3"), /already called/);
}

// ---- someone joins mid-game: they vote now and get prompts next round
{
  let s = newGame({ code: "ABC234", hostId: "h", hostName: "Host", now });
  for (const id of ["a", "b"]) s = join(s, id, `P${id}`);
  s = act(s, "h", { type: "start" }, { now, rand });
  s = join(s, "late", "Late");
  s = act(s, "h", { type: "skip" }, { now, rand });
  assert.equal(view(s, "late", now).round.mine.length, 0);
  assert.throws(() => act(s, "late", { type: "answer", prompt: 0, text: "hi" }, { now, rand }));
  for (const pl of s.players) for (const m of (view(s, pl.id, now).round.mine ?? [])) s = act(s, pl.id, { type: "answer", prompt: m.i, text: `${pl.id}${m.i}` }, { now, rand });
  assert.equal(s.phase, "vote");
  assert.ok(view(s, "late", now).round.matchup.canVote);
}

console.log(`wit: ok (${PROMPTS.length} prompts)`);
