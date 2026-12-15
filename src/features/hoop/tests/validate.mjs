// Plays HoopFox through the same rules the server runs:
// node src/features/hoop/tests/validate.mjs
import assert from "node:assert/strict";
import { act, newGame, newRun, pointsAt, runShot, standings, view, GameError, ROUND_SECONDS, THREE_AT, MAX_PLAYERS } from "../model/game.js";
import { simulate, cleanSwipe } from "../model/physics.js";

const fails = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && re.test(e.message));

// The physics is the same every time for the same swipe.
assert.deepEqual(simulate({ power: 0.5, aim: 0 }), simulate({ power: 0.5, aim: 0 }));
assert.deepEqual(cleanSwipe({ power: 3, aim: -9 }), { power: 1, aim: -1 });

// A straight swipe of the right length goes in; too short, too long or way
// off to the side doesn't.
const MAKE = { power: 0.5, aim: 0 };
assert.ok(simulate(MAKE).made, "a good shot goes in");
assert.ok(!simulate({ power: 0.1, aim: 0 }).made, "an air ball misses");
assert.ok(!simulate({ power: 0.95, aim: 0 }).made, "over the top misses");
assert.ok(!simulate({ power: 0.5, aim: 0.9 }).made, "wide misses");
// The window is real but not huge: a skill shot, not a coin flip.
let makes = 0;
let total = 0;
for (let p = 0; p <= 1; p += 0.01)
  for (let a = -1; a <= 1; a += 0.05) {
    total++;
    if (simulate({ power: p, aim: a }).made) makes++;
  }
assert.ok(makes / total > 0.02 && makes / total < 0.12, `make window ${(makes / total).toFixed(3)}`);
// Every flight ends on the floor within a few seconds.
for (const p of [0, 0.3, 0.5, 0.7, 1]) {
  const r = simulate({ power: p, aim: 0.3 });
  assert.ok(r.duration < 3.01 && r.path.length > 10);
}

// Scoring: 2 points, 3 in the last 10 seconds.
assert.equal(pointsAt(0), 2);
assert.equal(pointsAt(THREE_AT - 0.01), 2);
assert.equal(pointsAt(THREE_AT), 3);
let run = newRun(0);
({ run } = runShot(run, { at: 1, swipe: MAKE }));
assert.equal(run.score, 2);
fails(() => runShot(run, { at: 1.1, swipe: MAKE }), /One ball/);
({ run } = runShot(run, { at: 55, swipe: MAKE }));
assert.equal(run.score, 5);
assert.equal(run.threes, 1);
({ run } = runShot(run, { at: 56, swipe: { power: 0.1, aim: 0 } }));
assert.equal(run.score, 5);
assert.equal(run.shots, 3);
assert.equal(run.made, 2);
assert.equal(run.bestStreak, 2);
assert.equal(run.streak, 0);
fails(() => runShot(run, { at: ROUND_SECONDS + 1, swipe: MAKE }), /Time's up/);
// Free shooting in practice has no clock and no threes.
const free = runShot(newRun(0), { at: 500, swipe: MAKE }, { limit: false });
assert.equal(free.run.score, 2);

// A challenge.
let now = 1_000_000;
let s = newGame({ code: "abcd1234", hostId: "h", hostName: "Justin", now });
const play = (st, id, action, at = (now += 10)) => act(st, id, action, { now: at });
fails(() => play(s, "g", { type: "start" }), /Join/);
s = play(s, "g", { type: "join", name: "Sam" });
fails(() => play(s, "x", { type: "join", name: "sam" }), /already has that name/);
assert.equal(play(s, "g", { type: "join", name: "Sam" }).players.length, 2, "joining twice is fine");
assert.equal(view(s, "x", now).me, -1);
assert.equal(view(s, "g", now).me, 1);
fails(() => play(s, "h", { type: "shot", at: 1, swipe: MAKE }), /Start your minute/);

// Justin shoots: 3 makes, one in the last 10 seconds.
s = play(s, "h", { type: "start" });
const t0 = now;
s = play(s, "h", { type: "shot", at: 1, swipe: MAKE }, t0 + 1200);
fails(() => play(s, "h", { type: "shot", at: 30, swipe: MAKE }, t0 + 2000), /future/);
s = play(s, "h", { type: "shot", at: 2, swipe: MAKE }, t0 + 2300);
s = play(s, "h", { type: "shot", at: 51, swipe: MAKE }, t0 + 51200);
assert.equal(view(s, "g", t0 + 52000).players[0].status, "playing");
assert.equal(view(s, "g", t0 + 52000).players[0].run.left, 8);
s = play(s, "h", { type: "finish" }, t0 + 60500);
fails(() => play(s, "h", { type: "shot", at: 59, swipe: MAKE }, t0 + 60600), /minute is up/);
fails(() => play(s, "h", { type: "start" }, t0 + 61000), /shot your minute/);
assert.equal(view(s, "h", t0 + 61000).players[0].run.score, 7);
fails(() => play(s, "h", { type: "rematch" }, t0 + 61000), /Wait until everyone/);

// Sam starts and closes the app: the run ends on its own after the grace.
const t1 = t0 + 100_000;
s = play(s, "g", { type: "start" }, t1);
s = play(s, "g", { type: "shot", at: 3, swipe: MAKE }, t1 + 3500);
assert.equal(view(s, "h", t1 + 30_000).roundOver, false);
assert.equal(view(s, "h", t1 + 70_000).roundOver, true);
assert.equal(view(s, "h", t1 + 70_000).players[1].status, "done");
const order = standings(view(s, "h", t1 + 70_000).players);
assert.deepEqual(order.map((p) => p.name), ["Justin", "Sam"]);

// A new round: Justin gets the win, the runs clear, bests stay.
s = play(s, "g", { type: "rematch" }, t1 + 70_000);
assert.equal(s.round, 2);
assert.equal(s.players[0].wins, 1);
assert.equal(s.players[1].wins, 0);
assert.equal(s.players[0].best, 7);
assert.ok(s.players.every((p) => p.run == null));
assert.equal(s.history.length, 1);

// A late friend can join and shoot, up to the limit.
for (let i = 2; i < MAX_PLAYERS; i++) s = play(s, `p${i}`, { type: "join", name: `Friend ${i}` });
fails(() => play(s, "late", { type: "join", name: "Late" }), /already has 8/);

console.log("HoopFox checks passed");
