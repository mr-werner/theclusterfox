// Plays HoopFox through the same rules the server runs:
// node src/features/hoop/tests/validate.mjs
import assert from "node:assert/strict";
import { act, contestBall, newGame, newRun, pointsAt, runShot, shotSetup, standings, view, GameError, CONTEST_BALLS, CONTEST_GAPS, MODES, ROUND_SECONDS, THREE_AT, MAX_PLAYERS } from "../model/game.js";
import { arcadeSetup, courtSetup, hoopAt, simulate, cleanSwipe, MOTION, SPOTS } from "../model/physics.js";

const fails = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && re.test(e.message));

/** The steadiest swipe that scores from `setup`: the middle of every one that does. */
function makeFor(setup) {
  let n = 0;
  let sp = 0;
  let sa = 0;
  for (let p = 0; p <= 1; p += 0.02)
    for (let a = -1; a <= 1; a += 0.05)
      if (simulate({ power: p, aim: a }, setup).made) {
        n++;
        sp += p;
        sa += a;
      }
  assert.ok(n > 0, "some swipe scores");
  // The middle of a bent window can miss; walk out from it to the nearest make.
  const mid = { power: sp / n, aim: sa / n };
  let best = null;
  for (let p = Math.max(0, mid.power - 0.2); p <= Math.min(1, mid.power + 0.2); p += 0.01)
    for (let a = Math.max(-1, mid.aim - 0.4); a <= Math.min(1, mid.aim + 0.4); a += 0.02) {
      const d = Math.hypot(p - mid.power, a - mid.aim);
      if ((!best || d < best.d) && simulate({ power: p, aim: a }, setup).made) best = { d, power: Math.round(p * 1000) / 1000, aim: Math.round(a * 1000) / 1000 };
    }
  return { power: best.power, aim: best.aim };
}
const window = (setup) => {
  let m = 0;
  let t = 0;
  for (let p = 0; p <= 1; p += 0.01)
    for (let a = -1; a <= 1; a += 0.05) {
      t++;
      if (simulate({ power: p, aim: a }, setup).made) m++;
    }
  return m / t;
};
const MISS = { power: 0.05, aim: 0 };

// The physics is the same every time for the same swipe.
assert.deepEqual(simulate({ power: 0.5, aim: 0 }), simulate({ power: 0.5, aim: 0 }));
assert.deepEqual(cleanSwipe({ power: 3, aim: -9 }), { power: 1, aim: -1 });

// The still arcade hoop: a straight swipe of the right length goes in; too
// short, too long or way off to the side doesn't.
const MAKE = { power: 0.5, aim: 0 };
assert.ok(simulate(MAKE).made, "a good shot goes in");
assert.ok(!simulate({ power: 0.1, aim: 0 }).made, "an air ball misses");
assert.ok(!simulate({ power: 0.95, aim: 0 }).made, "over the top misses");
assert.ok(!simulate({ power: 0.5, aim: 0.9 }).made, "wide misses");
// The window is real but not huge: a skill shot, not a coin flip.
const still = window(arcadeSetup());
assert.ok(still > 0.02 && still < 0.12, `make window ${still.toFixed(3)}`);
for (const p of [0, 0.3, 0.5, 0.7, 1]) {
  const r = simulate({ power: p, aim: 0.3 });
  assert.ok(r.duration < 3.01 && r.path.length > 10, "every flight ends on the floor");
}

// The moving hoop: still at first, then side to side, then in and out too,
// smoothly (no jumps) and the same every time.
assert.deepEqual(hoopAt(5), hoopAt(MOTION.sideFrom));
assert.equal(hoopAt(MOTION.sideFrom + 0.5).z, hoopAt(MOTION.sideFrom).z);
assert.ok(Math.abs(hoopAt(MOTION.sideFrom + MOTION.side.period / 4).x) > 0.25, "it slides sideways");
assert.ok(Math.abs(hoopAt(MOTION.deepFrom + MOTION.deep.period / 4).z - hoopAt(5).z) > 0.25, "later it moves in and out");
for (let t = 0; t < 60; t += 0.05) {
  const a = hoopAt(t);
  const b = hoopAt(t + 0.05);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.05, `no jump at ${t.toFixed(2)}s`);
}
// When the hoop has slid over, the straight shot misses and you have to lead it.
const slid = MOTION.sideFrom + MOTION.side.period / 4 - 0.4;
assert.ok(!simulate(MAKE, arcadeSetup(slid)).made, "a moved hoop needs a different shot");
const lead = makeFor(arcadeSetup(slid));
assert.ok(lead.aim > 0.1, "aim toward where it's going");
assert.ok(simulate(lead, arcadeSetup(slid)).made);
const deep = window(arcadeSetup(45));
assert.ok(deep > 0.02 && deep < 0.12, `moving make window ${deep.toFixed(3)}`);

// Arcade scoring: 2 points, 3 in the last 10 seconds, with the moving hoop.
assert.equal(pointsAt(0), 2);
assert.equal(pointsAt(THREE_AT - 0.01), 2);
assert.equal(pointsAt(THREE_AT), 3);
// Shots for the same spot (contest) or the same moment (arcade) are cached.
const cache = new Map();
const good = (mode, t, n = 0) => {
  const key = mode === "threes" ? `threes ${contestBall(n).spot}` : `${mode} ${t}`;
  if (!cache.has(key)) cache.set(key, makeFor(shotSetup(mode, t, n)));
  return cache.get(key);
};
const shoot = (run, at) => runShot(run, { at, swipe: good(run.mode, at, run.shots) });
let run = newRun(0);
({ run } = shoot(run, 1));
assert.equal(run.score, 2);
fails(() => runShot(run, { at: 1.1, swipe: MAKE }), /One ball/);
({ run } = shoot(run, 55));
assert.equal(run.score, 5);
assert.equal(run.threes, 1);
({ run } = runShot(run, { at: 56, swipe: MISS }));
assert.equal(run.score, 5);
assert.equal(run.shots, 3);
assert.equal(run.made, 2);
assert.equal(run.bestStreak, 2);
assert.equal(run.streak, 0);
fails(() => runShot(run, { at: ROUND_SECONDS + 1, swipe: MAKE }), /Time's up/);
// Free shooting in practice: no clock, the hoop stays still, no threes.
const free = runShot(newRun(0, "free"), { at: 500, swipe: MAKE });
assert.equal(free.run.score, 2);

// The three-point contest court: every spot can be made, it's harder than
// the arcade, and short or long misses.
assert.equal(SPOTS.length, 5);
for (let i = 0; i < SPOTS.length; i++) {
  const setup = courtSetup(i);
  const shot = good("threes", 0, i * 5);
  assert.ok(simulate(shot, setup).made, `${SPOTS[i].name} can be made`);
  assert.ok(!simulate({ ...shot, power: 0.1 }, setup).made, `${SPOTS[i].name}: short misses`);
  assert.ok(!simulate({ ...shot, power: 1 }, setup).made, `${SPOTS[i].name}: long misses`);
  const w = window(setup);
  assert.ok(w > 0.01 && w < still * 1.8, `${SPOTS[i].name} window ${w.toFixed(3)}`);
}
// The corners are mirror images.
assert.equal(SPOTS[0].x, -SPOTS[4].x);

// The contest: 25 balls, rack by rack, money balls worth 2, 30 is perfect.
assert.equal(CONTEST_BALLS, 25);
assert.deepEqual(contestBall(0), { spot: 0, money: false });
assert.deepEqual(contestBall(4), { spot: 0, money: true });
assert.deepEqual(contestBall(5), { spot: 1, money: false });
assert.deepEqual(contestBall(24), { spot: 4, money: true });
let c = newRun(0, "threes");
let at = 0.5;
for (let n = 0; n < CONTEST_BALLS; n++) {
  if (n > 0) at += n % 5 === 0 ? CONTEST_GAPS.rack : CONTEST_GAPS.ball;
  ({ run: c } = shoot(c, at));
}
assert.equal(c.score, 30, "a perfect round is 30");
assert.equal(c.balls.length, 25);
assert.ok(at < MODES.threes.seconds, "a quick shooter gets through all 25 in time");
fails(() => shoot(c, at + 2), /last ball/);
// Misses score nothing; a made money ball scores 2; the racks need walking.
let d = newRun(0, "threes");
for (let n = 0; n < 4; n++) ({ run: d } = runShot(d, { at: 1 + n, swipe: MISS }));
({ run: d } = shoot(d, 5));
assert.equal(d.score, 2);
assert.deepEqual(d.balls, [0, 0, 0, 0, 1]);
fails(() => runShot(d, { at: 5 + CONTEST_GAPS.ball, swipe: MISS }), /One ball/);
fails(() => runShot(d, { at: 80, swipe: MISS }), /Time's up/);

// A challenge.
let now = 1_000_000;
let s = newGame({ code: "abcd1234", hostId: "h", hostName: "Justin", now });
assert.equal(s.mode, "arcade");
const play = (st, id, action, when = (now += 10)) => act(st, id, action, { now: when });
fails(() => play(s, "g", { type: "start" }), /Join/);
s = play(s, "g", { type: "join", name: "Sam" });
fails(() => play(s, "x", { type: "join", name: "sam" }), /already has that name/);
assert.equal(play(s, "g", { type: "join", name: "Sam" }).players.length, 2, "joining twice is fine");
assert.equal(view(s, "x", now).me, -1);
assert.equal(view(s, "g", now).me, 1);
assert.equal(view(s, "g", now).mode, "arcade");
fails(() => play(s, "h", { type: "shot", at: 1, swipe: MAKE }), /Start your minute/);

// Justin shoots: 3 makes, one in the last 10 seconds.
s = play(s, "h", { type: "start" });
const t0 = now;
s = play(s, "h", { type: "shot", at: 1, swipe: good("arcade", 1) }, t0 + 1200);
fails(() => play(s, "h", { type: "shot", at: 30, swipe: MAKE }, t0 + 2000), /future/);
s = play(s, "h", { type: "shot", at: 2, swipe: good("arcade", 2) }, t0 + 2300);
s = play(s, "h", { type: "shot", at: 51, swipe: good("arcade", 51) }, t0 + 51200);
assert.equal(view(s, "g", t0 + 52000).players[0].status, "playing");
assert.equal(view(s, "g", t0 + 52000).players[0].run.left, 8);
s = play(s, "h", { type: "finish" }, t0 + 60500);
fails(() => play(s, "h", { type: "shot", at: 59, swipe: MAKE }, t0 + 60600), /time is up/);
fails(() => play(s, "h", { type: "start" }, t0 + 61000), /had your turn/);
assert.equal(view(s, "h", t0 + 61000).players[0].run.score, 7);
fails(() => play(s, "h", { type: "rematch" }, t0 + 61000), /Wait until everyone/);

// Sam starts and closes the app: the run ends on its own after the grace.
const t1 = t0 + 100_000;
s = play(s, "g", { type: "start" }, t1);
s = play(s, "g", { type: "shot", at: 3, swipe: good("arcade", 3) }, t1 + 3500);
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

// A three-point contest challenge: the server scores racks and money balls,
// and a run is over as soon as the 25th ball is up.
let k = newGame({ code: "efgh5678", hostId: "h", hostName: "Justin", now, mode: "threes" });
assert.equal(k.mode, "threes");
assert.equal(newGame({ code: "x1234567", hostId: "h", hostName: "J", now, mode: "bogus" }).mode, "arcade");
k = play(k, "h", { type: "start" });
const t2 = now;
assert.equal(k.players[0].run.mode, "threes");
let when = 0.4;
for (let n = 0; n < CONTEST_BALLS; n++) {
  if (n > 0) when += n % 5 === 0 ? CONTEST_GAPS.rack : CONTEST_GAPS.ball;
  const swipe = n % 5 === 4 ? good("threes", when, n) : MISS; // only the money balls
  k = play(k, "h", { type: "shot", at: when, swipe }, t2 + when * 1000 + 300);
}
const kv = view(k, "h", t2 + when * 1000 + 400);
assert.equal(kv.players[0].run.score, 10, "five money balls");
assert.equal(kv.players[0].status, "done", "25 balls ends it");
assert.equal(kv.players[0].run.balls.length, 25);
assert.equal(kv.players[0].run.left, Math.ceil(MODES.threes.seconds - (when * 1000 + 400) / 1000));

console.log("HoopFox checks passed");
