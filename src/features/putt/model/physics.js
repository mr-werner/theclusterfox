// PuttFox ball physics: one putt, rolled out step by step on a hole from
// courses.js. Plain numbers and pure functions, so the server
// (api/apps/_putt.js), the tests and every phone roll exactly the same putt.
//
// The course is flat ground seen from above (x to the right, y down the
// hole) with a height map on top: hills, ramps and dips push the ball the
// way a real slope does. Walls are line segments the ball bounces off.
// Moving things (windmill blades, spinning bars, sliding doors) are segments
// that move with the clock; a putt carries the clock reading `t0` it was
// struck at, so everyone sees the blades where the putter saw them.

export const BALL_R = 0.09;
export const CUP_R = 0.21;
export const WALL_T = 0.06; // half a wall's thickness
export const WALL_H = 0.28; // a ball in the air above this clears walls
export const MAX_SPEED = 9;
export const LIMITS = { t0: 3600 };

const DT = 1 / 240;
const RECORD_EVERY = 8; // 30 points a second
const MAX_TIME = 15;
const GRAV = 9.8;
const SLOPE = 7; // 5/7 g: a rolling ball on a slope
const SURFACES = { carpet: 1.05, sand: 5.5, ice: 0.18, rough: 2.2 };

// ── Shapes ────────────────────────────────────────────────────────────────

export function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const inZone = (x, y, z) => (z.pts ? inPoly(x, y, z.pts) : Math.hypot(x - z.x, y - z.y) < z.r);

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** Ground height at (x, y). */
export function heightAt(hole, x, y) {
  let h = 0;
  for (const f of hole.terrain ?? []) {
    if (f.type === "bump") {
      const d = Math.hypot(x - f.x, y - f.y) / f.r;
      if (d < 1) h += f.h * (0.5 + 0.5 * Math.cos(Math.PI * d));
    } else if (f.type === "plane") {
      h += (f.gx ?? 0) * x + (f.gy ?? 0) * y;
    } else if (f.type === "step") {
      // A ramp up (or down) along y from y0 to y1, over x0..x1 if given.
      if (f.x0 != null && (x < f.x0 || x > f.x1)) continue;
      h += f.h * smooth((y - f.y0) / (f.y1 - f.y0));
    } else if (f.type === "stepx") {
      if (f.y0 != null && (y < f.y0 || y > f.y1)) continue;
      h += f.h * smooth((x - f.x0) / (f.x1 - f.x0));
    } else if (f.type === "cone") {
      // A volcano: rises to h at r0 from the centre, with a crater dipping inside.
      const d = Math.hypot(x - f.x, y - f.y);
      if (d < f.r) h += d < f.r0 ? f.h - f.crater * (0.5 + 0.5 * Math.cos((Math.PI * d) / f.r0)) : f.h * (0.5 + 0.5 * Math.cos((Math.PI * (d - f.r0)) / (f.r - f.r0)));
    }
  }
  return h;
}

function slopeAt(hole, x, y) {
  const e = 0.02;
  return [(heightAt(hole, x + e, y) - heightAt(hole, x - e, y)) / (2 * e), (heightAt(hole, x, y + e) - heightAt(hole, x, y - e)) / (2 * e)];
}

export function surfaceAt(hole, x, y) {
  for (const z of hole.surfaces ?? []) if (inZone(x, y, z)) return z.kind;
  return hole.surface ?? "carpet";
}

export const onFloor = (hole, x, y) => hole.floor.some((f) => inPoly(x, y, f.pts));

/** Every fixed wall as [x1, y1, x2, y2, height, bounce, kind]. */
export function staticWalls(hole) {
  if (hole._walls) return hole._walls;
  const out = [];
  for (const f of hole.floor) {
    const open = new Set(f.open ?? []);
    f.pts.forEach((p, i) => {
      if (open.has(i)) return;
      const q = f.pts[(i + 1) % f.pts.length];
      out.push([p[0], p[1], q[0], q[1], WALL_H, 0.72, "rail"]);
    });
  }
  for (const b of hole.blocks ?? []) {
    b.pts.forEach((p, i) => {
      const q = b.pts[(i + 1) % b.pts.length];
      out.push([p[0], p[1], q[0], q[1], b.h ?? 0.6, b.bounce ?? 0.72, "block"]);
    });
  }
  for (const w of hole.walls ?? []) out.push([w[0], w[1], w[2], w[3], WALL_H, 0.72, "rail"]);
  Object.defineProperty(hole, "_walls", { value: out, enumerable: false });
  return out;
}

/** The moving segments at time t: [x1, y1, x2, y2, height, bounce]. */
export function movingWalls(hole, t) {
  const out = [];
  for (const m of hole.movers ?? []) {
    if (m.kind === "bar") {
      // Arms spinning about (x, y), from `inner` out to `len`.
      for (let k = 0; k < m.arms; k++) {
        const a = (m.phase ?? 0) + m.speed * t + (k * 2 * Math.PI) / m.arms;
        const c = Math.cos(a);
        const s = Math.sin(a);
        out.push([m.x + c * m.inner, m.y + s * m.inner, m.x + c * m.len, m.y + s * m.len, 0.5, m.bounce ?? 0.9]);
      }
    } else if (m.kind === "slide") {
      // A wall sliding back and forth along (dx, dy).
      const k = Math.sin((2 * Math.PI * t) / m.period + (m.phase ?? 0));
      const ox = m.dx * k;
      const oy = m.dy * k;
      out.push([m.a[0] + ox, m.a[1] + oy, m.b[0] + ox, m.b[1] + oy, 0.5, 0.7]);
    } else if (m.kind === "windmill") {
      // Blades turning in front of the tunnel: a blade near the bottom of its
      // turn sweeps across the way in.
      for (let k = 0; k < 4; k++) {
        const a = m.speed * t + (k * Math.PI) / 2;
        if (Math.cos(a) < 0.55) continue;
        const bx = m.x + Math.sin(a) * m.len;
        out.push([bx - 0.13, m.y, bx + 0.13, m.y, 0.5, 0.6]);
      }
    }
  }
  return out;
}

/** Where the cup is at time t (one hole has a cup that won't sit still). */
export function cupAt(hole, t) {
  const m = hole.cupMove;
  if (!m) return hole.cup;
  const k = Math.sin((2 * Math.PI * t) / m.period);
  return [hole.cup[0] + m.dx * k, hole.cup[1] + m.dy * k];
}

// ── A putt ────────────────────────────────────────────────────────────────

/** A putt from the phone, kept in range: aim (radians, 0 = up the hole), power 0–1. */
export function cleanShot(s) {
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  let angle = num(s?.angle, 0) % (2 * Math.PI);
  if (angle < 0) angle += 2 * Math.PI;
  const power = Math.min(1, Math.max(0.01, num(s?.power, 0.3)));
  const t0 = Math.min(LIMITS.t0, Math.max(0, num(s?.t0, 0)));
  const r = (v, k) => Math.round(v * k) / k;
  return { angle: r(angle, 10000), power: r(power, 1000), t0: r(t0, 1000) };
}

export const speedOf = (power) => 0.45 + (MAX_SPEED - 0.45) * Math.pow(power, 1.35);
export const aimVector = (angle) => [Math.sin(angle), Math.cos(angle)];

function hitSegment(b, w, R, sv) {
  const [x1, y1, x2, y2] = w;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const L2 = dx * dx + dy * dy || 1e-9;
  const u = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / L2));
  const px = x1 + u * dx;
  const py = y1 + u * dy;
  let nx = b.x - px;
  let ny = b.y - py;
  const d = Math.hypot(nx, ny);
  if (d >= R || d < 1e-9) return 0;
  nx /= d;
  ny /= d;
  b.x = px + nx * R;
  b.y = py + ny * R;
  const svx = sv ? sv[0] + u * (sv[2] - sv[0]) : 0;
  const svy = sv ? sv[1] + u * (sv[3] - sv[1]) : 0;
  let rvx = b.vx - svx;
  let rvy = b.vy - svy;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0.01;
  const e = w[5];
  rvx -= (1 + e) * vn * nx;
  rvy -= (1 + e) * vn * ny;
  // A little grip along the wall.
  const vt = rvx * -ny + rvy * nx;
  rvx -= 0.04 * vt * -ny;
  rvy -= 0.04 * vt * nx;
  b.vx = rvx + svx;
  b.vy = rvy + svy;
  return -vn;
}

/**
 * Roll one putt from `from` ([x, y]) on `hole`. Returns
 *   path    [x, y, lift, x, y, lift, …] 30 times a second (lift: height of
 *           the ball above the ground, negative when it drops in water or off
 *           the edge)
 *   events  [{ t, kind, s }] for sounds: wall, bumper, cup, portal, jump,
 *           splash, fall, lip
 *   end     [x, y] where the ball stops (back at `from` after a hazard)
 *   sunk    true when it dropped in the cup
 *   hazard  "water" | "lava" | "fall" | null
 *   time    seconds it rolled
 */
export function simulate(hole, from, shotIn, { record = true } = {}) {
  const shot = cleanShot(shotIn);
  const [ax, ay] = aimVector(shot.angle);
  const v0 = speedOf(shot.power);
  const b = { x: from[0], y: from[1], vx: ax * v0, vy: ay * v0, z: 0, vz: 0 };
  const walls = staticWalls(hole);
  const R = BALL_R + WALL_T;
  const path = [];
  const events = [];
  let cooldown = 0;
  let lastHit = -1;
  let sunk = false;
  let hazard = null;
  let lipped = 0;
  let steps = 0;
  let mark = [b.x, b.y];
  const maxSteps = Math.round(MAX_TIME / DT);
  const rec = () => {
    if (record) path.push(Math.round(b.x * 1000) / 1000, Math.round(b.y * 1000) / 1000, Math.round(b.z * 1000) / 1000);
  };
  const event = (kind, s = 1) => {
    if (record) events.push({ t: Math.round(steps * DT * 1000) / 1000, kind, s: Math.round(s * 100) / 100 });
  };
  rec();

  for (; steps < maxSteps; steps++) {
    const t = shot.t0 + steps * DT;
    const airborne = b.z > 0 || b.vz > 0;
    const speed = Math.hypot(b.vx, b.vy);
    const [gx, gy] = slopeAt(hole, b.x, b.y);

    if (airborne) {
      b.vz -= GRAV * DT;
      b.z += b.vz * DT;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = 0;
        b.vx *= 0.82;
        b.vy *= 0.82;
        event("land", Math.min(1, speed / 6));
      }
    } else {
      const surf = surfaceAt(hole, b.x, b.y);
      const mu = SURFACES[surf] ?? SURFACES.carpet;
      b.vx -= SLOPE * gx * DT;
      b.vy -= SLOPE * gy * DT;
      for (const z of hole.belts ?? []) {
        if (inZone(b.x, b.y, z)) {
          b.vx += z.ax * DT;
          b.vy += z.ay * DT;
        }
      }
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 0) {
        const drop = (mu + 0.1 * sp) * DT;
        const k = Math.max(0, sp - drop) / sp;
        b.vx *= k;
        b.vy *= k;
      }
    }

    b.x += b.vx * DT;
    b.y += b.vy * DT;

    // Walls, posts and moving parts.
    let hit = 0;
    let hitKind = "wall";
    for (const w of walls) {
      if (b.z > w[4]) continue;
      const s = hitSegment(b, w, R);
      if (s > hit) {
        hit = s;
        hitKind = "wall";
      }
    }
    const moving = hole.movers ? movingWalls(hole, t) : null;
    if (moving?.length) {
      const later = movingWalls(hole, t + DT);
      moving.forEach((w, i) => {
        if (b.z > w[4]) return;
        const w2 = later[i] ?? w;
        const sv = [(w2[0] - w[0]) / DT, (w2[1] - w[1]) / DT, (w2[2] - w[2]) / DT, (w2[3] - w[3]) / DT];
        const s = hitSegment(b, w, R, sv);
        if (s > hit) {
          hit = s;
          hitKind = "wall";
        }
      });
    }
    for (const p of hole.bumpers ?? []) {
      if (b.z > 0.5) continue;
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const d = Math.hypot(dx, dy);
      const rr = p.r + BALL_R;
      if (d < rr && d > 1e-9) {
        const nx = dx / d;
        const ny = dy / d;
        b.x = p.x + nx * rr;
        b.y = p.y + ny * rr;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          const e = p.e ?? 0.75;
          b.vx -= (1 + e) * vn * nx;
          b.vy -= (1 + e) * vn * ny;
          // Super bumpers kick a slow ball too.
          if ((p.kick ?? 0) > 0) {
            b.vx += nx * p.kick;
            b.vy += ny * p.kick;
          }
          if (-vn > hit) {
            hit = -vn;
            hitKind = p.kick ? "bumper" : "post";
          }
        }
      }
    }
    // A speed cap keeps the wild stuff from going ballistic.
    const capped = Math.hypot(b.vx, b.vy);
    if (capped > MAX_SPEED * 1.4) {
      b.vx *= (MAX_SPEED * 1.4) / capped;
      b.vy *= (MAX_SPEED * 1.4) / capped;
    }
    if (hit > 0.25 && steps - lastHit > 6) {
      event(hitKind, Math.min(1, hit / 6));
      lastHit = steps;
    }

    if (cooldown > 0) cooldown -= DT;
    if (b.z === 0 && cooldown <= 0) {
      for (const p of hole.portals ?? []) {
        if (Math.hypot(b.x - p.from[0], b.y - p.from[1]) < p.r) {
          const sp = Math.hypot(b.vx, b.vy) || 1;
          // Out the other side, a little way along so it doesn't come straight back.
          b.x = p.to[0] + (b.vx / sp) * (p.r + 0.05);
          b.y = p.to[1] + (b.vy / sp) * (p.r + 0.05);
          if (p.boost) {
            b.vx *= p.boost;
            b.vy *= p.boost;
          }
          cooldown = 0.6;
          event("portal");
          break;
        }
      }
      for (const j of hole.jumps ?? []) {
        if (cooldown <= 0 && Math.hypot(b.x - j.x, b.y - j.y) < j.r) {
          const sp = Math.hypot(b.vx, b.vy);
          b.vz = j.lift + sp * (j.k ?? 0.35);
          b.z = 0.001;
          cooldown = 0.6;
          event("jump", Math.min(1, sp / 6));
        }
      }
    }

    // The cup.
    if (b.z === 0) {
      const [cx, cy] = cupAt(hole, t);
      const d = Math.hypot(b.x - cx, b.y - cy);
      const sp = Math.hypot(b.vx, b.vy);
      if (d < CUP_R) {
        if (sp < 2.3 || (sp < 3.6 && d < CUP_R * 0.45)) {
          sunk = true;
          b.x = cx;
          b.y = cy;
          b.z = -0.12;
          event("cup", Math.min(1, sp / 2.5));
          rec();
          break;
        }
        // Too fast: it skims the lip and loses some pace.
        b.vx *= 0.985;
        b.vy *= 0.985;
        if (!lipped) event("lip");
        lipped = 1;
      } else if (d < CUP_R + BALL_R && sp < 0.7) {
        // Right on the edge and dying: it topples in.
        b.vx += ((cx - b.x) / d) * 3 * DT;
        b.vy += ((cy - b.y) / d) * 3 * DT;
      } else lipped = 0;
    }

    // Water, lava and the edge of the world.
    if (b.z === 0) {
      let wet = null;
      for (const z of hole.hazards ?? []) if (inZone(b.x, b.y, z)) wet = z.kind ?? "water";
      if (!wet && !onFloor(hole, b.x, b.y)) wet = "fall";
      if (wet) {
        hazard = wet === "fall" ? "fall" : wet;
        event(wet === "fall" ? "fall" : "splash");
        // Let it drop out of sight before it's put back.
        for (let k = 1; k <= 18; k++) {
          b.x += b.vx * DT * 4 * 0.5;
          b.y += b.vy * DT * 4 * 0.5;
          b.z = -0.03 * k * (wet === "fall" ? 3 : 1);
          if (record && k % 2 === 0) rec();
        }
        steps += 72;
        break;
      }
    }

    // Has it stopped?
    if (b.z === 0 && b.vz === 0) {
      const sp = Math.hypot(b.vx, b.vy);
      const surf = surfaceAt(hole, b.x, b.y);
      const mu = SURFACES[surf] ?? SURFACES.carpet;
      const pull = SLOPE * Math.hypot(gx, gy);
      let belted = false;
      for (const z of hole.belts ?? []) if (inZone(b.x, b.y, z)) belted = true;
      if (sp < 0.05 && pull < Math.max(0.35, mu * 1.25) && !belted) {
        b.vx = 0;
        b.vy = 0;
        break;
      }
    }
    // Pinned against a wall by a slope or a belt: call it stopped.
    if (steps % 120 === 119) {
      if (b.z === 0 && Math.hypot(b.x - mark[0], b.y - mark[1]) < 0.03) {
        b.vx = 0;
        b.vy = 0;
        break;
      }
      mark = [b.x, b.y];
    }
    if (steps % RECORD_EVERY === 0) rec();
  }
  rec();
  const time = steps * DT;
  const end = hazard ? [from[0], from[1]] : [Math.round(b.x * 1000) / 1000, Math.round(b.y * 1000) / 1000];
  return { path, events, end, sunk, hazard, time };
}

export const PATH_HZ = 240 / RECORD_EVERY;
