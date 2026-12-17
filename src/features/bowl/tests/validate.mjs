// Plays BowlFox through the same rules the server runs:
// node src/features/bowl/tests/validate.mjs
import assert from "node:assert/strict";
import { act, frameDone, marks, newGame, standingFor, standings, totals, view, GameError, FRAMES, MAX_BOWLERS, SKIP_MS } from "../model/game.js";
import { ALL_PINS, SPOTS, cleanThrow, roll, LIMITS } from "../model/physics.js";

const fails = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && re.test(e.message));

// ── Scoring ──
const perfect = [...Array(9)].map(() => [10]).concat([[10, 10, 10]]);
assert.equal(totals(perfect)[9], 300, "a perfect game is 300");
assert.equal(totals([...Array(10)].map(() => [9, 0]))[9], 90);
assert.equal(totals([...Array(9)].map(() => [5, 5]).concat([[5, 5, 5]]))[9], 150, "all spares of 5 is 150");
assert.deepEqual(totals([[9, 1], [10], [7, 2], [0, 0], [5, 5], [10], [10], [3, 4], [10], [9, 1, 10]]), [20, 39, 48, 48, 68, 91, 108, 115, 135, 155]);
assert.deepEqual(totals([[10], [10]]), [null, null], "strikes wait for their bonus balls");
assert.deepEqual(totals([[3, 4], [5]]), [7, null]);
assert.ok(frameDone([10], 0) && frameDone([3, 4], 0) && !frameDone([3], 0));
assert.ok(!frameDone([10, 3], 9) && frameDone([3, 4], 9) && !frameDone([3, 7], 9) && frameDone([3, 7, 2], 9));
assert.deepEqual(standingFor([10], 9, []), ALL_PINS, "pins are reset after a strike in the tenth");
assert.deepEqual(standingFor([3, 7], 9, []), ALL_PINS, "and after a spare");
assert.deepEqual(standingFor([3], 2, [4, 5]), [4, 5]);
assert.deepEqual(marks([10, 7, 3], 9), ["X", "7", "/"]);
assert.deepEqual(marks([0, 10, 5], 9), ["-", "/", "5"]);
assert.deepEqual(marks([10, 10, 10], 9), ["X", "X", "X"]);

// ── Physics ──
assert.equal(SPOTS.length, 10);
assert.ok(SPOTS[6].x < 0 && SPOTS[9].x > 0, "the 7 pin is on the left, the 10 on the right");
const pocket = { x: 0.07, aim: 0, speed: 8, spin: 0 };
const a = roll(pocket);
const b = roll(pocket);
assert.deepEqual(a.down, b.down, "the same throw knocks the same pins");
assert.deepEqual(a.frames.at(-1), b.frames.at(-1), "and draws the same");
assert.equal(roll(pocket, ALL_PINS, { record: false }).down.length, a.down.length, "recording doesn't change the result");
assert.ok(a.down.length >= 9, `a pocket hit knocks most pins (${a.down.length})`);
const gutter = roll({ x: 0.4, aim: 0.04, speed: 8, spin: 0 });
assert.ok(gutter.gutter && gutter.down.length === 0, "a ball angled off the lane is a gutter ball");
assert.deepEqual(roll({ x: 0, aim: 0, speed: 8, spin: 0 }, []).down, [], "nothing to knock over");
const hook = roll({ x: 0.25, aim: -0.004, speed: 8, spin: -0.6 });
assert.ok(hook.frames.some((f) => f.b[1] > 15 && f.b[0] < 0.2), "spin hooks the ball");
const t = cleanThrow({ x: 9, aim: -9, speed: "fast", spin: 3 });
assert.deepEqual(t, { x: LIMITS.x, aim: -LIMITS.aim, speed: 7, spin: 1 }, "throws are kept in range");
// A spread of throws gets a believable mix: some strikes, not all.
let strikes = 0;
let rolls = 0;
for (let x = -0.3; x <= 0.3; x += 0.02)
  for (const spin of [-0.5, 0, 0.5]) {
    rolls += 1;
    if (roll({ x, aim: -x * 0.012, speed: 8, spin }, ALL_PINS, { record: false }).down.length === 10) strikes += 1;
  }
assert.ok(strikes > 2 && strikes < rolls * 0.6, `some strikes, not too many (${strikes}/${rolls})`);

// ── A game night ──
let now = 1_000_000;
const tick = (ms = 1000) => (now += ms);
let s = newGame({ code: "abcdefgh23", hostId: "host-id-1", hostName: "Ana", now });
fails(() => newGame({ code: "x", hostId: "y", hostName: "  ", now }), /name/);
s = act(s, "guest-id-22", { type: "join", name: "Ben" }, { now: tick() });
fails(() => act(s, "guest-id-33", { type: "join", name: "ana" }, { now }), /already has that name/);
fails(() => act(s, "stranger-1", { type: "chat", text: "hi" }, { now }), /Join/);
s = act(s, "guest-id-22", { type: "chat", text: "  hello   lane 3  " }, { now: tick() });
assert.equal(s.chat.at(-1).text, "hello lane 3");
fails(() => act(s, "guest-id-22", { type: "chat", text: "again" }, { now: now + 100 }), /Slow down/);
fails(() => act(s, "host-id-1", { type: "roll", throw: pocket }, { now }), /isn't on/);
s = act(s, "host-id-1", { type: "start" }, { now: tick() });
assert.equal(s.phase, "play");
assert.equal(s.turn.seat, 0);
fails(() => act(s, "guest-id-22", { type: "roll", throw: pocket }, { now }), /not your turn/);
// Someone opening the link now watches, and can chat.
s = act(s, "watcher-id-4", { type: "join", name: "Cy" }, { now: tick() });
assert.equal(s.players[2].bowler, false);
s = act(s, "watcher-id-4", { type: "chat", text: "go Ana" }, { now: tick() });

// Bowl the whole game: Ana rolls the pocket ball, Ben throws gutters.
const ballFor = (seat) => (seat === 0 ? pocket : { x: 0.4, aim: 0.04, speed: 8, spin: 0 });
let guard = 0;
while (s.phase === "play" && guard++ < 200) {
  const seat = s.turn.seat;
  const id = s.players[seat].id;
  const n = s.n;
  s = act(s, id, { type: "roll", n, throw: ballFor(seat) }, { now: tick(4000) });
  fails(() => act(s, id, { type: "roll", n, throw: ballFor(seat) }, { now }), /already rolled|not your turn|isn't on/);
}
assert.equal(s.phase, "done");
assert.equal(s.players[0].frames.length, FRAMES);
assert.equal(s.players[1].frames.length, FRAMES);
assert.equal(totals(s.players[1].frames)[9], 0, "all gutters is 0");
const ana = totals(s.players[0].frames)[9];
assert.ok(ana > 100, `Ana scores (${ana})`);
assert.equal(s.players[0].wins, 1);
assert.equal(s.history.length, 1);
assert.ok(s.rolls.length > 0 && s.rolls.at(-1).throw, "the last rolls are kept, with their throws");
const last = s.rolls.at(-1);
assert.deepEqual(roll(last.throw, last.before).down, last.down, "a phone replays a roll to the same pins");

// The next game: the watcher bowls too.
s = act(s, "guest-id-22", { type: "again" }, { now: tick() });
assert.equal(s.phase, "play");
assert.equal(s.game, 2);
assert.equal(s.players.filter((p) => p.bowler).length, 3);
assert.ok(s.players.every((p) => p.frames.length === 0));

// Skipping a bowler who walked away, and leaving.
fails(() => act(s, "guest-id-22", { type: "skip" }, { now: tick() }), /longer/);
s = act(s, "guest-id-22", { type: "skip" }, { now: tick(SKIP_MS + 1000) });
assert.equal(s.turn.seat, 1, "Ana's frame was skipped");
assert.deepEqual(s.players[0].frames[0], [0, 0]);
assert.deepEqual(s.players[0].skipped, [0]);
s = act(s, "guest-id-22", { type: "leave" }, { now: tick() });
assert.equal(s.turn.seat, 2, "leaving on your turn passes it on");
const v = view(s, "watcher-id-4", now);
assert.equal(v.me, 2);
assert.equal(v.players[2].you, true);
assert.ok(!JSON.stringify(v).includes("host-id-1"), "the view hides the other phones' ids");
assert.equal(standings(v.players)[0].name, "Ana");

// Eight bowlers at most; more can watch.
let big = newGame({ code: "bigbigbig2", hostId: "p-0-aaaaaa", hostName: "P0", now });
for (let i = 1; i < 10; i++) big = act(big, `p-${i}-aaaaaa`, { type: "join", name: `P${i}` }, { now });
assert.equal(big.players.filter((p) => p.bowler).length, MAX_BOWLERS);

console.log("BowlFox checks passed");
