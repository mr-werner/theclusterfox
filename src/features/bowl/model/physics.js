// BowlFox physics: one ball rolled down a ten-pin lane, seen from above.
// Everything is a circle on the lane surface (2D), stepped at a fixed rate
// with only + − × ÷ and square roots, so the server and every phone get
// the same pins down from the same throw. The server's answer is the one
// that counts; phones replay a throw only to draw it.
//
// Coordinates are metres: x across the lane (+x is the bowler's right,
// 0 the middle board), z down the lane from the foul line.
//
// A throw is { x, aim, speed, spin }:
//   x      where the ball is let go, across the foul line (−0.45…0.45)
//   aim    how much it angles across per metre down the lane (−0.05…0.05)
//   speed  metres a second at release (3.5…10.5; real bowlers ~7–9)
//   spin   −1…1: how hard it hooks once it leaves the oil (+ to the right)
//
// What makes a strike: the front of the lane is oiled, so the ball goes
// straight for the first 11 m and then hooks. Pins are knocked over by the
// ball or by other pins; a pin that's knocked falls the way it was hit and
// can take down a pin standing in its way.

export const LANE = {
  half: 0.527, // half the lane's width (41.5 in)
  gutter: 0.235, // each gutter's width
  head: 18.288, // foul line to the head pin (60 ft)
  oil: 11, // the oil pattern ends here: the ball starts to hook
  deck: 17.95, // the pin deck starts here
  pit: 19.34, // past this, pins and ball drop into the pit
};
export const KICK = LANE.half + LANE.gutter; // the side kickback plates
export const BALL = { r: 0.108, m: 6.8 };
export const PIN = { r: 0.06, m: 1.55, height: 0.381 };
export const LIMITS = { x: 0.45, aim: 0.05, speed: [3.5, 10.5], spin: 1 };

const ROW = 0.3048 * 0.8660254037844386; // rows of pins are 12 in apart along a 60° triangle
/** The ten pin spots, numbered 1…10 as bowlers do (index 0 is the head pin). */
export const SPOTS = (() => {
  const out = [];
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) out.push({ x: (i - row / 2) * 0.3048, z: LANE.head + row * ROW });
  // Bowlers number each row from left to right as they see it: 7 8 9 10.
  return out;
})();
export const ALL_PINS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const DT = 1 / 600;
const FRAME = 10; // record a frame every 10 steps (60 a second)
const KNOCK = 0.32; // m/s: hit harder than this and a pin goes over
const PIN_E = 0.55; // how bouncy pin collisions are
const BALL_E = 0.4;
const SLIDE = 2.8; // m/s²: how fast a fallen pin slows on the deck
const HOOK = 0.95; // m/s² of sideways pull at full spin
const ROLL_DRAG = 0.06; // m/s² the ball loses rolling
const TOPPLE = { reach: 0.4, width: 0.085, after: 0.16, min: 0.45 };

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const r4 = (n) => Math.round(n * 10000) / 10000;

/** A throw made safe: numbers in range, rounded so it stores small. */
export function cleanThrow(t) {
  const n = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
  return {
    x: r4(clamp(n(t?.x), -LIMITS.x, LIMITS.x)),
    aim: r4(clamp(n(t?.aim), -LIMITS.aim, LIMITS.aim)),
    speed: r4(clamp(n(t?.speed, 7), LIMITS.speed[0], LIMITS.speed[1])),
    spin: r4(clamp(n(t?.spin), -LIMITS.spin, LIMITS.spin)),
  };
}

/**
 * Roll one ball at the pins in `standing` (indices into SPOTS). Returns
 * { down, standing, gutter, frames, hits } where frames (60 a second) hold
 * the ball and every pin, for drawing:
 *   frame = { t, b: [x, z, inGutter], p: [[x, z, fallen 0…1, dirX, dirZ] | null…] }
 * (null for a pin that was never set or fell in the pit). hits are times a
 * pin was knocked, for sound.
 */
export function roll(throwIn, standing = ALL_PINS, { record = true } = {}) {
  const t0 = cleanThrow(throwIn);
  const norm = Math.sqrt(1 + t0.aim * t0.aim);
  const ball = { x: t0.x, z: 0, vx: (t0.speed * t0.aim) / norm, vz: t0.speed / norm, gutter: false, gone: false };
  const set = new Set(standing);
  // state 0 standing, 1 knocked (sliding), 2 in the pit / gone
  const pins = SPOTS.map((s, i) => ({ i, x: s.x, z: s.z, vx: 0, vz: 0, state: set.has(i) ? 0 : 2, set: set.has(i), at: 0, dx: 0, dz: 1 }));
  const topples = []; // { pin, at, dx, dz, power }
  const frames = [];
  const hits = [];
  let t = 0;
  let step = 0;
  let quietSince = null;
  let ballInDeckAt = null;

  const knock = (p, vx, vz) => {
    p.state = 1;
    p.at = t;
    const s = Math.sqrt(vx * vx + vz * vz);
    if (s > 1e-6) {
      p.dx = vx / s;
      p.dz = vz / s;
    }
    hits.push(r4(t));
    if (s > TOPPLE.min) topples.push({ pin: p, at: t + TOPPLE.after, dx: p.dx, dz: p.dz, power: s });
  };

  // Collide a moving body `a` with pin `b`.
  const collide = (a, ar, am, ae, b) => {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const d2 = dx * dx + dz * dz;
    const rr = ar + PIN.r;
    if (d2 >= rr * rr || d2 < 1e-12) return;
    const d = Math.sqrt(d2);
    const nx = dx / d;
    const nz = dz / d;
    const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rel < 0) {
      const j = (-(1 + ae) * rel) / (1 / am + 1 / PIN.m);
      const bvx = b.vx + (j / PIN.m) * nx;
      const bvz = b.vz + (j / PIN.m) * nz;
      const kick = Math.sqrt((bvx - b.vx) * (bvx - b.vx) + (bvz - b.vz) * (bvz - b.vz));
      if (b.state === 0 && kick < KNOCK) {
        // A nudge: the pin wobbles and stays up, and the hitter bounces off it.
        a.vx += (1 + ae) * rel * nx;
        a.vz += (1 + ae) * rel * nz;
      } else {
        a.vx -= (j / am) * nx;
        a.vz -= (j / am) * nz;
        b.vx = bvx;
        b.vz = bvz;
        if (b.state === 0) knock(b, bvx, bvz);
      }
    }
    // Push them apart (the standing pin doesn't move).
    const over = rr - d;
    if (b.state === 0) {
      a.x -= nx * over;
      a.z -= nz * over;
    } else {
      const wa = 1 / am / (1 / am + 1 / PIN.m);
      a.x -= nx * over * wa;
      a.z -= nz * over * wa;
      b.x += nx * over * (1 - wa);
      b.z += nz * over * (1 - wa);
    }
  };

  const snap = () =>
    frames.push({
      t: r4(t),
      b: [r4(ball.x), r4(ball.z), ball.gutter ? 1 : 0],
      p: pins.map((p) =>
        p.state === 2 && !(p.set && p.z > LANE.pit) ? null : [r4(p.x), r4(p.z), p.state === 0 ? 0 : r4(Math.min(1, (t - p.at) / 0.35)), r4(p.dx), r4(p.dz)],
      ),
    });

  for (;;) {
    // ── The ball ──
    if (!ball.gone) {
      const sp = Math.sqrt(ball.vx * ball.vx + ball.vz * ball.vz);
      if (sp > 0.01) {
        const slow = Math.max(0, sp - ROLL_DRAG * DT) / sp;
        ball.vx *= slow;
        ball.vz *= slow;
      }
      if (!ball.gutter && ball.z > LANE.oil && ball.z < LANE.pit) ball.vx += HOOK * t0.spin * DT * clamp(7.5 / Math.max(sp, 1), 0.7, 1.6);
      ball.x += ball.vx * DT;
      ball.z += ball.vz * DT;
      if (!ball.gutter && ball.z < LANE.deck && (ball.x > LANE.half || ball.x < -LANE.half)) {
        // Off the edge: it drops in the gutter and rides it to the pit.
        ball.gutter = true;
        ball.x = (ball.x > 0 ? 1 : -1) * (LANE.half + LANE.gutter / 2);
        ball.vx = 0;
      }
      if (ball.z > LANE.deck && ballInDeckAt == null) ballInDeckAt = t;
      if (!ball.gutter) for (const p of pins) if (p.state !== 2) collide(ball, BALL.r, BALL.m, BALL_E, p);
      if (ball.x > KICK - BALL.r) ball.vx = -Math.abs(ball.vx) * 0.3;
      if (ball.x < -KICK + BALL.r) ball.vx = Math.abs(ball.vx) * 0.3;
      if (ball.z > LANE.pit + 0.3) ball.gone = true;
    }

    // ── The pins ──
    for (const p of pins) {
      if (p.state !== 1) continue;
      const sp = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
      if (sp > 0) {
        const slow = Math.max(0, sp - SLIDE * DT) / sp;
        p.vx *= slow;
        p.vz *= slow;
      }
      p.x += p.vx * DT;
      p.z += p.vz * DT;
      if (p.x > KICK - PIN.r) {
        p.x = KICK - PIN.r;
        p.vx = -Math.abs(p.vx) * 0.6;
      }
      if (p.x < -KICK + PIN.r) {
        p.x = -KICK + PIN.r;
        p.vx = Math.abs(p.vx) * 0.6;
      }
      if (p.z > LANE.pit) p.state = 2;
      if (p.z < LANE.deck - 0.4) p.vz = Math.abs(p.vz) * 0.4; // the front of the deck
    }
    for (let a = 0; a < pins.length; a++) {
      const pa = pins[a];
      if (pa.state !== 1) continue;
      for (let b = 0; b < pins.length; b++) {
        if (a === b) continue;
        const pb = pins[b];
        if (pb.state === 2 || (pb.state === 1 && b < a)) continue;
        collide(pa, PIN.r, PIN.m, PIN_E, pb);
      }
    }
    // A pin that's falling over lands on whatever stands in its way.
    for (let k = topples.length - 1; k >= 0; k--) {
      const f = topples[k];
      if (t < f.at) continue;
      topples.splice(k, 1);
      for (const q of pins) {
        if (q.state !== 0) continue;
        const rx = q.x - f.pin.x;
        const rz = q.z - f.pin.z;
        const along = rx * f.dx + rz * f.dz;
        const across = rx * f.dz - rz * f.dx;
        if (along > 0 && along < TOPPLE.reach && across < TOPPLE.width && across > -TOPPLE.width) {
          const s = Math.min(f.power * 0.6, 2.2);
          // Pushed along the falling pin, and a little off to the side it was hit on.
          const side = across > 0 ? 0.25 : -0.25;
          q.vx = (f.dx + side * f.dz) * s;
          q.vz = (f.dz - side * f.dx) * s;
          knock(q, q.vx, q.vz);
        }
      }
    }

    if (record && step % FRAME === 0) snap();
    step += 1;
    t += DT;

    // Done when the ball is gone and the pins have settled.
    const moving = pins.some((p) => p.state === 1 && (p.vx * p.vx + p.vz * p.vz > 0.0025 || t - p.at < 0.4)) || topples.length > 0;
    if (ball.gone && !moving) {
      quietSince ??= t;
      if (t - quietSince > 0.25) break;
    } else quietSince = null;
    if (t > 9 || (ballInDeckAt != null && t - ballInDeckAt > 4)) break;
  }
  if (record) snap();
  const left = pins.filter((p) => p.state === 0).map((p) => p.i);
  const down = standing.filter((i) => !left.includes(i));
  return { down, standing: left, gutter: ball.gutter, frames, hits, time: r4(t) };
}
