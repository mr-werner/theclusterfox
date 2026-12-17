// Plays PuttFox through the same rules the server runs:
// node src/features/putt/tests/validate.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { act, newGame, view, standings, holeWord, toPar, GameError, MAX_GOLFERS, SKIP_MS } from "../model/game.js";
import { COURSES, courseOf } from "../model/courses.js";
import { BALL_R, CUP_R, cleanShot, heightAt, inPoly, onFloor, simulate } from "../model/physics.js";

const fails = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && re.test(e.message));

// ── The courses ──
for (const course of Object.values(COURSES)) {
  assert.equal(course.holes.length, 9, `${course.name} has nine holes`);
  course.holes.forEach((h, i) => {
    const at = `${course.name} hole ${i + 1}`;
    assert.ok(onFloor(h, ...h.tee), `${at}: the tee is on the green`);
    assert.ok(onFloor(h, ...h.cup), `${at}: the cup is on the green`);
    assert.ok(h.par >= 2 && h.par <= 5, `${at}: a sensible par`);
    for (const z of h.hazards ?? []) assert.ok(!(z.pts ? inPoly(...h.tee, z.pts) : Math.hypot(h.tee[0] - z.x, h.tee[1] - z.y) < z.r), `${at}: the tee isn't in the water`);
    assert.ok(Number.isFinite(heightAt(h, ...h.cup)));
  });
}

// Every hole can be played: the solutions found by solve.mjs still sink.
const solutions = JSON.parse(readFileSync(new URL("./solutions.json", import.meta.url), "utf8"));
for (const course of Object.values(COURSES)) {
  course.holes.forEach((h, i) => {
    const shots = solutions[course.id]?.[i];
    assert.ok(shots, `${course.name} hole ${i + 1} has a known way round (run solve.mjs --write)`);
    let at = h.tee;
    let r;
    for (const s of shots) {
      r = simulate(h, at, s, { record: false });
      at = r.end;
    }
    assert.ok(r.sunk, `${course.name} hole ${i + 1}: the known putts still sink (run solve.mjs --write after physics changes)`);
    assert.ok(shots.length <= h.par + 1, `${course.name} hole ${i + 1} is makeable around par`);
  });
}

// ── The physics ──
const straight = courseOf("classic").holes[0];
const a = simulate(straight, straight.tee, { angle: 0, power: 0.35, t0: 0 });
const b = simulate(straight, straight.tee, { angle: 0, power: 0.35, t0: 0 });
assert.deepEqual(a.end, b.end, "the same putt ends in the same place");
assert.deepEqual(a.path, b.path, "and rolls the same way");
assert.deepEqual(simulate(straight, straight.tee, { angle: 0, power: 0.35, t0: 0 }, { record: false }).end, a.end, "recording doesn't change it");
const soft = simulate(straight, straight.tee, { angle: 0, power: 0.1, t0: 0 });
assert.ok(!soft.sunk && soft.end[1] > 0.3 && soft.end[1] < 4, `a soft putt stops short (${soft.end})`);
const hard = simulate(straight, straight.tee, { angle: 0, power: 1, t0: 0 });
assert.ok(hard.events.some((e) => e.kind === "wall"), "a hard putt hits the back wall");
assert.ok(hard.end[1] < 9.4 && hard.end[1] > -1.2, "and stays on the green");
let sunkSome = false;
for (let p = 0.2; p <= 0.6; p += 0.01) if (simulate(straight, straight.tee, { angle: 0, power: p, t0: 0 }, { record: false }).sunk) sunkSome = true;
assert.ok(sunkSome, "a straight putt at the right pace drops on hole 1");
const sideways = simulate(straight, straight.tee, { angle: Math.PI / 2, power: 0.5, t0: 0 });
assert.ok(sideways.events.some((e) => e.kind === "wall") && Math.abs(sideways.end[0]) < 1.2, "a putt into the side rail bounces back");
const pond = courseOf("classic").holes[5];
const wet = simulate(pond, pond.tee, { angle: -0.25, power: 0.5, t0: 0 });
assert.equal(wet.hazard, "water", "aiming into the pond gets wet");
assert.deepEqual(wet.end, pond.tee, "and the ball goes back where it was hit from");
const warp = courseOf("crazy").holes[0];
const lost = simulate(warp, warp.tee, { angle: Math.atan2(-0.7, 3.8), power: 0.45, t0: 0 });
assert.equal(lost.hazard, "fall", "the pink portal drops you into space");
assert.deepEqual(cleanShot({ angle: -Math.PI / 2, power: 7, t0: -3 }), { angle: Math.round((Math.PI * 1.5) * 10000) / 10000, power: 1, t0: 0 }, "putts are kept in range");
assert.ok(CUP_R > BALL_R * 2, "the cup is wider than the ball");

// ── Words ──
assert.equal(holeWord(1, 3), "Hole in one!");
assert.equal(holeWord(2, 3), "Birdie!");
assert.equal(holeWord(3, 3), "Par");
assert.equal(holeWord(5, 3), "Double bogey");
assert.equal(toPar([2, 3, null], "classic"), 2 - 2 + 3 - 3);

// ── A round with friends ──
let now = 1_000_000;
const tick = (ms = 1000) => (now += ms);
let s = newGame({ code: "abcdefgh23", hostId: "host-id-1", hostName: "Ana", now, course: "classic" });
fails(() => newGame({ code: "x", hostId: "y", hostName: "  ", now }), /name/);
s = act(s, "guest-id-22", { type: "join", name: "Ben" }, { now: tick() });
fails(() => act(s, "guest-id-33", { type: "join", name: "ana" }, { now }), /already has that name/);
fails(() => act(s, "stranger-1", { type: "chat", text: "hi" }, { now }), /Join/);
s = act(s, "guest-id-22", { type: "chat", text: "  fore!  " }, { now: tick() });
assert.equal(s.chat[0].text, "fore!");
fails(() => act(s, "guest-id-22", { type: "chat", text: "again" }, { now: now + 100 }), /Slow down/);
s = act(s, "host-id-1", { type: "course", course: "crazy" }, { now: tick() });
assert.equal(s.course, "crazy");
s = act(s, "host-id-1", { type: "course", course: "nope" }, { now: tick() });
assert.equal(s.course, "classic", "an unknown course falls back to the park");
s = act(s, "host-id-1", { type: "start" }, { now: tick() });
assert.equal(s.phase, "play");
assert.deepEqual(s.turn, { hole: 0, seat: 0, since: now });
fails(() => act(s, "guest-id-22", { type: "putt", n: 0, shot: { angle: 0, power: 0.3 } }, { now }), /not your turn/);
fails(() => act(s, "host-id-1", { type: "course", course: "crazy" }, { now }), /Finish/);
// A late friend watches.
s = act(s, "late-id-333", { type: "join", name: "Cy" }, { now: tick() });
assert.equal(s.players[2].golfer, false, "someone who joins mid-round watches");
// Ana lags it up short, then Ben goes, then Ana again (a putt at a time).
s = act(s, "host-id-1", { type: "putt", n: 0, shot: { angle: 0, power: 0.12 } }, { now: tick() });
assert.equal(s.players[0].strokes, 1);
assert.equal(s.turn.seat, 1, "turns go round a putt at a time");
fails(() => act(s, "host-id-1", { type: "putt", n: 0, shot: { angle: 0, power: 0.3 } }, { now }), /not your turn/);
s = act(s, "guest-id-22", { type: "putt", n: 1, shot: { angle: 0, power: 0.12 } }, { now: tick() });
fails(() => act(s, "host-id-1", { type: "putt", n: 1, shot: { angle: 0, power: 0.3 } }, { now }), /already taken/);
assert.equal(s.shots.length, 2);
assert.equal(s.shots[1].from[1], 0, "a putt remembers where it was hit from");
// Find a putt that drops from where Ana's ball lies.
const hole1 = courseOf("classic").holes[0];
function finder(from) {
  for (let p = 0.05; p <= 1; p += 0.005) {
    const ang = Math.atan2(hole1.cup[0] - from[0], hole1.cup[1] - from[1]);
    if (simulate(hole1, from, { angle: ang, power: p, t0: 0 }, { record: false }).sunk) return { angle: ang, power: p, t0: 0 };
  }
  return null;
}
const make = finder(s.players[0].ball);
assert.ok(make, "there's a putt to hole out from there");
s = act(s, "host-id-1", { type: "putt", n: 2, shot: make }, { now: tick() });
assert.equal(s.players[0].in, true);
assert.equal(s.players[0].scores[0], 2, "two putts for Ana");
assert.equal(s.turn.seat, 1, "Ben keeps putting till he's in");
// Ben takes his time: Ana can skip him once he's slow.
fails(() => act(s, "host-id-1", { type: "skip" }, { now: tick() }), /longer/);
s = act(s, "host-id-1", { type: "skip" }, { now: tick(SKIP_MS + 1000) });
assert.equal(s.players[1].scores[0], courseOf("classic").maxStrokes, "a skipped hole counts the stroke limit");
assert.deepEqual(s.players[1].skipped, [0]);
assert.equal(s.turn.hole, 1, "on to hole 2");
assert.deepEqual(s.players[0].ball, courseOf("classic").holes[1].tee, "everyone starts the new hole on the tee");
// The stroke limit: keep putting nowhere.
let guard = 0;
while (s.turn?.hole === 1 && guard++ < 40) {
  const seat = s.turn.seat;
  s = act(s, seat === 0 ? "host-id-1" : "guest-id-22", { type: "putt", n: s.n, shot: { angle: Math.PI, power: 0.05 } }, { now: tick() });
}
assert.equal(s.players[0].scores[1], 6, "after six strokes you pick up");
assert.equal(s.turn.hole, 2);
// Water costs a stroke and puts you back.
for (let h = 2; h < 5; h++) {
  while (s.turn?.hole === h) s = act(s, s.turn.seat === 0 ? "host-id-1" : "guest-id-22", { type: "skip" }, { now: tick() });
}
assert.equal(s.turn.hole, 5, "on the pond");
const before = s.players[0].ball;
s = act(s, "host-id-1", { type: "putt", n: s.n, shot: { angle: -0.25, power: 0.5 } }, { now: tick() });
assert.equal(s.shots.at(-1).hazard, "water");
assert.equal(s.players[0].strokes, 2, "a splash is the stroke plus one");
assert.deepEqual(s.players[0].ball, before);
// Ben leaves; Ana finishes on her own.
s = act(s, "guest-id-22", { type: "leave" }, { now: tick() });
assert.equal(s.players[1].golfer, false);
while (s.phase === "play") s = act(s, "host-id-1", { type: "skip" }, { now: tick() });
assert.equal(s.phase, "done");
assert.equal(s.history.length, 1);
const v = view(s, "host-id-1", now);
assert.equal(v.me, 0);
assert.ok(!JSON.stringify(v).includes("guest-id-22"), "the view doesn't give away other phones' ids");
assert.equal(standings(v.players)[0].name, "Ana");
// Another round, on the crazy course: Ben (who left) and Cy (watching) come back.
s = act(s, "guest-id-22", { type: "back" }, { now: tick() });
s = act(s, "late-id-333", { type: "back" }, { now: tick() });
s = act(s, "late-id-333", { type: "again", course: "crazy" }, { now: tick() });
assert.equal(s.course, "crazy");
assert.equal(s.game, 2);
assert.equal(s.players.filter((p) => p.golfer).length, 3, "everyone plays round two");
assert.deepEqual(s.players[2].ball, courseOf("crazy").holes[0].tee);

// Full lobbies: the ninth person watches.
let big = newGame({ code: "abcdefgh24", hostId: "host-id-1", hostName: "P0", now });
for (let i = 1; i < 10; i++) big = act(big, `player-id-${i}`, { type: "join", name: `P${i}` }, { now });
assert.equal(big.players.filter((p) => p.golfer).length, MAX_GOLFERS);

console.log("PuttFox: all good");
