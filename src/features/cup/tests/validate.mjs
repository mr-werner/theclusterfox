/* global process */
// Plays CupFox games through the same rules the server runs:
// node src/features/cup/tests/validate.mjs
import assert from "node:assert/strict";
import { act, newGame, newPractice, practiceThrow, pressure, tick, view, GameError, START_CUPS } from "../model/game.js";
import { simulate, pyramid, placementProblem, cupZ, MIN_GAP, AIM_MAX, RELEASE, STAND_MAX } from "../model/physics.js";

const fails = (fn, re) => assert.throws(fn, (e) => e instanceof GameError && re.test(e.message));
let now = 1_000_000;
const step = (s, id, action) => act(s, id, action, { now: (now += 1000) });
// Every throw waits for the other player to block or not. Most tests just
// let the ball through.
const play = (s, id, action) => {
  const next = step(s, id, action);
  if (action.type !== "throw" || next.pending?.stage !== "block") return next;
  return step(next, next.players[next.pending.defender].id, { type: "block", blocked: false, n: next.pending.n });
};

// Racks.
assert.equal(pyramid(4).length, 10);
assert.equal(pyramid(2).length, 3);
assert.equal(placementProblem(pyramid(4)), null);
assert.match(placementProblem([{ x: 0, d: 0 }, { x: 0.01, d: 0 }]), /on top of each other/);
assert.match(placementProblem([{ x: 0.5, d: 0 }]), /end of the table/);

// The physics is the same every time for the same inputs.
const a = simulate({ swipe: { power: 0.64, aim: 0, curve: 0 }, cups: pyramid(4) });
const b = simulate({ swipe: { power: 0.64, aim: 0, curve: 0 }, cups: pyramid(4) });
assert.deepEqual(a, b);

// A throw that lands in each cup exists with no wind (find one by search).
const aimCache = new Map();
function aimFor(cups, id, wind = { x: 0, z: 0 }) {
  const key = JSON.stringify([cups, id, wind]);
  if (!aimCache.has(key)) aimCache.set(key, findAim(cups, id, wind));
  return aimCache.get(key);
}
function findAim(cups, id, wind) {
  const c = cups.find((k) => k.id === id);
  const straight = Math.atan2(c.x - RELEASE.x, cupZ(c.d) - RELEASE.z) / AIM_MAX;
  // The middle of every line that drops in: the steadiest shot at that cup.
  let n = 0;
  let sp = 0;
  let sa = 0;
  for (let p = 0.25; p <= 0.85; p += 0.005)
    for (let s = straight - 0.08; s <= straight + 0.08; s += 0.01) {
      const r = simulate({ swipe: { power: p, aim: s, curve: 0 }, wind, cups });
      if (r.cup === id) {
        n++;
        sp += p;
        sa += s;
      }
    }
  if (!n) return null;
  const shot = { power: Math.round((sp / n) * 1000) / 1000, aim: Math.round((sa / n) * 1000) / 1000, curve: 0 };
  return simulate({ swipe: shot, wind, cups }).cup === id ? shot : null;
}
const rack = pyramid(4);
const shots = new Map();
for (const c of rack) {
  const shot = aimFor(rack, c.id);
  assert.ok(shot, `cup ${c.id} can be hit`);
  shots.set(c.id, shot);
}
// Wind pushes the ball sideways.
const calm = simulate({ swipe: { power: 0.95, aim: 0, curve: 0 }, cups: [] });
const windy = simulate({ swipe: { power: 0.95, aim: 0, curve: 0 }, wind: { x: 0.6, z: 0 }, cups: [] });
assert.ok(windy.path.at(-1)[0] > calm.path.at(-1)[0] + 0.05, "wind moves the ball");
// Curve bends it too.
const curved = simulate({ swipe: { power: 0.95, aim: 0, curve: -1 }, cups: [] });
assert.ok(curved.path.at(-1)[0] < calm.path.at(-1)[0] - 0.05, "curve bends the ball");
assert.ok(cupZ(0) < 2.44);
assert.ok(MIN_GAP > 0.08);

// A game.
let s = newGame({ code: "abcd1234", hostId: "h", hostName: "Justin", now, seed: 42, wind: "off" });
assert.equal(s.phase, "waiting");
fails(() => play(s, "h", { type: "throw", swipe: {} }), /isn't going/);
fails(() => play(s, "g", { type: "join", name: "justin" }), /already playing/);
s = play(s, "g", { type: "join", name: "Sam" });
assert.equal(s.phase, "play");
fails(() => play(s, "x", { type: "join", name: "Kim" }), /two players/);
assert.equal(view(s, "x").me, -1, "a third phone watches");

const ids = ["h", "g"];
const shooter = (st) => ids[st.turn.seat];
const waiter = (st) => ids[1 - st.turn.seat];
fails(() => play(s, waiter(s), { type: "throw", swipe: {} }), /not your throw/);

// A plain miss passes the ball.
{
  const before = s.turn.seat;
  s = play(s, shooter(s), { type: "throw", swipe: { power: 0, aim: 1, curve: 0 } });
  assert.equal(s.last.cup, null);
  assert.equal(s.turn.seat, 1 - before);
}

// Pressure grows as the other side makes cups.
assert.equal(pressure(s, 0), 0);

// Make a cup without calling it: turn passes. With no wind and a known
// line the shake can still knock it out, so retry until one drops.
function sink(st, id, call) {
  const seat = st.turn.seat;
  const cups = st.racks[1 - seat];
  const shot = aimFor(cups, id);
  let tries = 0;
  for (;;) {
    const next = play(st, ids[seat], { type: "throw", swipe: shot, called: call ? id : undefined, n: st.turn.n });
    if (next.last.cup != null) return next;
    // Missed: give the other player a miss so it's our turn again.
    st = play(next, ids[next.turn.seat], { type: "throw", swipe: { power: 0, aim: 1, curve: 0 } });
    assert.ok(++tries < 40, "too many misses on an open shot");
  }
}

{
  const seat = s.turn.seat;
  s = sink(s, 9, false);
  assert.equal(s.made[seat], 1);
  assert.ok(pressure(s, 1 - seat) > 0);
  if (s.last.cup === 9 && s.last.called == null) assert.equal(s.turn.seat, 1 - seat);
}

// Called and made: ball back.
{
  let guard = 0;
  for (;;) {
    const seat = s.turn.seat;
    const target = s.racks[1 - seat];
    const id = target[0].id;
    const t = sink(s, id, true);
    if (t.last.cup === id) {
      assert.equal(t.turn.seat, seat, "ball back after a called cup");
      assert.equal(t.last.outcome, "again");
      s = t;
      break;
    }
    s = t;
    assert.ok(guard++ < 10);
  }
}

// Reracks: twice, on your turn, not overlapping.
{
  const seat = s.turn.seat;
  const n = s.racks[1 - seat].length;
  fails(() => play(s, ids[1 - seat], { type: "rerack", cups: [] }), /your turn/);
  fails(() => play(s, ids[seat], { type: "rerack", cups: [] }), /Place all/);
  const line = Array.from({ length: n }, (_, i) => ({ x: 0, d: i * 0.1 }));
  fails(() => play(s, ids[seat], { type: "rerack", cups: line.map((c) => ({ ...c, d: c.d * 0.5 })) }), /on top/);
  if (n <= 6) {
    s = play(s, ids[seat], { type: "rerack", cups: line.map((c, i) => ({ x: i % 2 ? 0.1 : -0.1, d: Math.floor(i / 2) * 0.1 })) });
    s = play(s, ids[seat], { type: "rerack", cups: s.racks[1 - seat].map((c) => ({ x: c.x, d: c.d })) });
    fails(() => play(s, ids[seat], { type: "rerack", cups: s.racks[1 - seat] }), /both reracks/);
  } else {
    const spots = s.racks[1 - seat].map((c) => ({ x: c.x, d: c.d + 0.05 }));
    s = play(s, ids[seat], { type: "rerack", cups: spots });
    assert.equal(s.reracks[seat], 1);
  }
}

// Play it out: the shooter always aims at a cup. Check the end-of-game rules
// hold whatever happens.
let sawRebuttal = false;
let sawOT = false;
let guard = 0;
while (s.phase !== "done" && guard++ < 3000) {
  const seat = s.turn.seat;
  const target = s.racks[1 - seat];
  const shot = aimFor(target, target[0].id) ?? { power: 0.6, aim: 0, curve: 0 };
  const phaseBefore = s.phase;
  // Force a rebuttal miss sometimes so games end.
  const miss = phaseBefore === "rebuttal" && s.ot >= 1;
  s = play(s, ids[seat], { type: "throw", swipe: miss ? { power: 0, aim: 1, curve: 0 } : shot, called: target[0].id });
  if (s.phase === "rebuttal") {
    sawRebuttal = true;
    assert.equal(s.racks[1 - s.rebuttal.finisher].length, 0);
    assert.equal(s.turn.seat, s.rebuttal.seat);
  }
  if (s.ot > 0) {
    sawOT = true;
    if (s.phase === "play" && s.made[0] + s.made[1] === 0) assert.deepEqual([s.racks[0].length, s.racks[1].length], [3, 3]);
    fails(() => play(s, ids[s.turn?.seat ?? 0], { type: "rerack", cups: [] }), /overtime|isn't|rerack|turn/i);
  }
}
assert.equal(s.phase, "done", "the game ends");
assert.ok(sawRebuttal, "a rebuttal happened");
assert.ok(s.winner === 0 || s.winner === 1);
assert.equal(s.wins[s.winner], 1);

// Rematch keeps the players and resets the cups.
s = play(s, "g", { type: "rematch" });
assert.equal(s.phase, "play");
assert.equal(s.racks[0].length, START_CUPS);
assert.equal(s.ot, 0);
assert.deepEqual(s.reracks, [2, 2]);

// A rebuttal miss ends it: build one directly.
{
  let g = newGame({ code: "rebut1234", hostId: "h", hostName: "A", now, seed: 3, wind: "off" });
  g = play(g, "g", { type: "join", name: "B" });
  g.racks[1 - g.turn.seat] = g.racks[1 - g.turn.seat].slice(0, 1);
  const finisher = g.turn.seat;
  g = sink(g, g.racks[1 - finisher][0].id, false);
  // sink can pass turns on misses; once the last cup is gone we're in rebuttal.
  assert.equal(g.phase, "rebuttal");
  assert.equal(g.rebuttal.finisher, finisher);
  g = play(g, ids[g.turn.seat], { type: "throw", swipe: { power: 0, aim: 1, curve: 0 } });
  assert.equal(g.phase, "done");
  assert.equal(g.winner, finisher);
}

// Making every cup in a rebuttal forces overtime: 3 cups each, no reracks.
{
  let g = newGame({ code: "overt1234", hostId: "h", hostName: "A", now, seed: 5, wind: "off" });
  g = play(g, "g", { type: "join", name: "B" });
  const first = g.turn.seat;
  g.racks[1 - first] = g.racks[1 - first].slice(0, 1);
  g.racks[first] = g.racks[first].slice(0, 1);
  g = sink(g, g.racks[1 - first][0].id, false);
  if (g.phase === "rebuttal") {
    const finisher = g.rebuttal.finisher;
    // A rebuttal miss ends the game, so pick a steady hand for this one.
    const id = g.racks[finisher][0].id;
    const shot = aimFor(g.racks[finisher], id);
    for (let seed = 1; ; seed++) {
      const t = structuredClone(g);
      t.rng = seed;
      const r = play(t, ids[t.turn.seat], { type: "throw", swipe: shot });
      if (r.last.cup === id) {
        g = r;
        break;
      }
      assert.ok(seed < 50);
    }
    assert.equal(g.phase === "play" || g.phase === "rebuttal", true);
    if (g.ot === 1 && g.phase === "play") {
      sawOT = true;
      assert.deepEqual([g.racks[0].length, g.racks[1].length], [3, 3]);
      assert.equal(g.turn.seat, finisher, "the player who was matched throws first in overtime");
      fails(() => play(g, ids[g.turn.seat], { type: "rerack", cups: g.racks[1 - g.turn.seat] }), /overtime/);
      assert.ok(pressure(g, 0) >= 0.15, "overtime adds pressure");
    }
  }
  assert.ok(sawOT, "a match forced overtime");
}

// Pressure makes throws less reliable: same line, many tries.
{
  const line = shots.get(5);
  const rate = (made) => {
    let g = newGame({ code: "press1234", hostId: "h", hostName: "A", now, seed: 9, wind: "off" });
    g = play(g, "g", { type: "join", name: "B" });
    let hits = 0;
    for (let i = 0; i < 200; i++) {
      const t = structuredClone(g);
      t.rng = 1000 + i;
      t.made[1 - t.turn.seat] = made;
      const r = act(t, ids[t.turn.seat], { type: "throw", swipe: line }, { now });
      if (r.last.cup != null) hits++;
    }
    return hits / 200;
  };
  const easy = rate(0);
  const hard = rate(9);
  assert.ok(easy > hard + 0.15, `pressure hurts (${easy} vs ${hard})`);
  if (process.env.VERBOSE) console.log({ easy, hard });
}


// Stepping to the side moves where the ball starts.
{
  const mid = simulate({ swipe: { power: 0.95, aim: 0, curve: 0 }, cups: [] });
  const right = simulate({ swipe: { power: 0.95, aim: 0, curve: 0, stand: 1 }, cups: [] });
  assert.ok(Math.abs(right.path[0][0] - mid.path[0][0] - STAND_MAX) < 1e-6, "standing to the side moves the release");
}

// Called shots, bounces and blocks. Each case starts from a fresh game and
// retries the seeded shake until the ball does what the case needs.
{
  const fresh = (seed) => {
    let g = newGame({ code: "block1234", hostId: "h", hostName: "A", now, seed, wind: "off" });
    return step(g, "g", { type: "join", name: "B" });
  };
  // Throws until the ball (before any block) lands as wanted.
  const until = (swipe, called, want) => {
    for (let seed = 1; seed < 400; seed++) {
      const g = fresh(seed);
      const r = step(g, ids[g.turn.seat], { type: "throw", swipe, called, n: g.turn.n });
      if (want(r.last)) return r;
    }
    assert.fail("no throw found");
  };
  const defenderId = (g) => ids[g.pending.defender];

  // A called shot that drops in another cup doesn't count.
  {
    const g = until(shots.get(5), 0, (l) => l.cup === 5);
    assert.equal(g.pending.stage, "block");
    const shooterSeat = g.last.seat;
    fails(() => step(g, ids[shooterSeat], { type: "block", blocked: true }), /Only the player being shot at/);
    fails(() => step(g, ids[shooterSeat], { type: "throw", swipe: shots.get(5) }), /Wait for that throw/);
    const r = step(g, defenderId(g), { type: "block", blocked: false });
    assert.equal(r.racks[1 - shooterSeat].length, 10, "wrong cup stays on the table");
    assert.equal(r.made[shooterSeat], 0);
    assert.equal(r.turn.seat, 1 - shooterSeat, "and the turn passes");
    assert.equal(r.pending, null);
  }

  // A bounce shot that goes in: that cup, one the defender picks, ball back.
  let bounce = null;
  for (let p = 0; p <= 1 && !bounce; p += 0.01)
    for (let aim = -0.3; aim <= 0.3 && !bounce; aim += 0.02) {
      const swipe = { power: p, aim, curve: 0, bounce: true };
      const r = simulate({ swipe, cups: rack });
      if (r.cup != null && r.events[0]?.type === "table") bounce = swipe;
    }
  assert.ok(bounce, "a bounce shot can go in");
  {
    const g = until(bounce, null, (l) => l.cup != null && l.bounce);
    const seat = g.last.seat;
    const r = step(g, defenderId(g), { type: "block", blocked: false });
    assert.equal(r.pending.stage, "choose");
    assert.equal(r.racks[1 - seat].length, 9);
    fails(() => step(r, ids[seat], { type: "giveCup", cup: r.racks[1 - seat][0].id }), /other player picks/);
    const pick = r.racks[1 - seat][0].id;
    const d = step(r, defenderId(r), { type: "giveCup", cup: pick });
    assert.equal(d.racks[1 - seat].length, 8, "a bounce takes two cups");
    assert.equal(d.made[seat], 2);
    assert.equal(d.turn.seat, seat, "ball back after a bounce");
    // Blocked instead: a miss.
    const b = step(g, defenderId(g), { type: "block", blocked: true });
    assert.equal(b.racks[1 - seat].length, 10);
    assert.equal(b.turn.seat, 1 - seat);
    // Knocking your own cups over while blocking takes them off.
    const k = step(g, defenderId(g), { type: "block", blocked: true, knocked: [0, 1, 1, 99] });
    assert.equal(k.racks[1 - seat].length, 8);
    assert.equal(k.made[seat], 2);
    // Nobody answers: the ball goes through, then a cup is pulled for them.
    assert.equal(tick(g, now), null, "not yet");
    const t1 = tick(g, g.pending.deadline + 1);
    assert.equal(t1.pending.stage, "choose");
    const t2 = tick(t1, t1.pending.deadline + 1);
    assert.equal(t2.racks[1 - seat].length, 8);
    assert.equal(t2.turn.seat, seat);
  }

  // Blocking a straight shot is a foul: the blocker pulls a cup.
  {
    const g = until(shots.get(5), null, (l) => l.cup === 5 && !l.bounce);
    const seat = g.last.seat;
    const r = step(g, defenderId(g), { type: "block", blocked: true });
    assert.equal(r.pending.stage, "choose");
    assert.equal(r.pending.reason, "foul");
    assert.equal(r.racks[1 - seat].length, 10, "the blocked ball didn't count");
    const d = step(r, defenderId(r), { type: "giveCup", cup: 3 });
    assert.equal(d.racks[1 - seat].length, 9);
    assert.equal(d.turn.seat, 1 - seat, "turn passes after a foul");
  }

  // Practice: a bounce that goes in takes two cups; a wrong call doesn't count.
  {
    let done = false;
    for (let seed = 1; seed < 400 && !done; seed++) {
      const p = practiceThrow(newPractice({ wind: "off", seed }), { swipe: bounce });
      if (p.last.cup != null && p.last.bounce) {
        assert.equal(p.racks[1].length, 8);
        done = true;
      }
    }
    assert.ok(done);
    done = false;
    for (let seed = 1; seed < 400 && !done; seed++) {
      const p = practiceThrow(newPractice({ wind: "off", seed }), { swipe: shots.get(5), called: 0 });
      if (p.last.cup === 5) {
        assert.equal(p.racks[1].length, 10);
        done = true;
      }
    }
    assert.ok(done);
  }
}

console.log("cup ok");

// Practice: alone, drinks make it harder, clearing the rack ends a round.
{
  const { practiceReset, practiceRerack, drinksPressure } = await import("../model/game.js");
  assert.equal(drinksPressure(0), 0);
  assert.equal(drinksPressure(8), 1);
  assert.ok(drinksPressure(10) > 1, "past 8 drinks is worse than any real game");
  const line = shots.get(5);
  const rate = (drinks) => {
    let hits = 0;
    for (let i = 0; i < 200; i++) {
      const p = newPractice({ drinks, wind: "off", seed: 500 + i });
      if (practiceThrow(p, { swipe: line }).last.cup != null) hits++;
    }
    return hits / 200;
  };
  const sober = rate(0);
  const drunk = rate(10);
  assert.ok(sober > drunk + 0.2, `drinks hurt (${sober} vs ${drunk})`);
  let p = newPractice({ drinks: 0, wind: "off", seed: 3 });
  let guard = 0;
  while (p.phase !== "done" && guard++ < 200) {
    const target = p.racks[1];
    const shot = aimFor(target, target[0].id);
    p = practiceThrow(p, { swipe: shot, called: target[0].id });
  }
  assert.equal(p.phase, "done");
  assert.equal(p.stats.made, 10);
  assert.ok(p.stats.calledMade > 0);
  p = practiceReset(p, { drinks: 4 });
  assert.equal(p.racks[1].length, 10);
  assert.equal(p.drinks, 4);
  assert.equal(p.stats.made, 10, "running totals carry over");
  p = practiceRerack(p, p.racks[1].map((c) => ({ x: c.x, d: c.d + 0.02 })));
  assert.equal(p.racks[1][0].d, 0.02);
}
console.log("practice ok");
