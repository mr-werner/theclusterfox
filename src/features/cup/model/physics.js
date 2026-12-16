// CupFox physics: one throw, start to finish, as plain math so the server
// (which decides what happened) and every phone (which animates it) get the
// exact same flight from the same inputs.
//
// Units are metres and seconds. The shooter stands at z = 0 and throws
// toward +z; x runs left to right as the shooter sees it; y is up, with the
// table top at y = 0. The cups being thrown at sit at the far end.

export const TABLE = { length: 2.44, width: 0.61 };
export const CUP = { rim: 0.047, height: 0.12, base: 0.031 };
export const BALL = { r: 0.02 };
const G = 9.81;
// The far rack's back row sits this far in from the far edge.
const BACK_INSET = 0.07;
// Where the ball leaves the hand: leaning in over your own cups, like a real throw.
export const RELEASE = { x: 0, y: 0.5, z: 0.22 };
const PITCH = (47 * Math.PI) / 180;
export const POWER = { min: 3.55, max: 4.55 };
// A bounce shot is thrown down at the table so it skips up into the cups.
export const BOUNCE = { pitch: (-20 * Math.PI) / 180, min: 2.6, max: 4.2 };
// How far you can step left or right along your end of the table.
export const STAND_MAX = 0.22;
export const AIM_MAX = 0.17; // radians either side
export const CURVE_MAX = 0.9; // m/s² of sideways "spin" at full curve

// Rack layout. A cup is { id, x, d }: x across the table, d how far it sits
// in front of the back row (toward the shooter). Rerack placements must keep
// cups inside this area and not overlapping.
export const RACK_AREA = { xMax: TABLE.width / 2 - CUP.rim - 0.004, dMax: 0.5 };
export const MIN_GAP = 2 * CUP.rim - 0.003;

/** The z of a cup centre on the far end. */
export const cupZ = (d) => TABLE.length - BACK_INSET - CUP.rim - d;

/** A pyramid of `rows` rows (4 → 10 cups, 2 → 3 cups), back row widest. */
export function pyramid(rows) {
  const cups = [];
  const step = 2 * CUP.rim + 0.001;
  const rowGap = step * Math.sqrt(3) / 2;
  let id = 0;
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    for (let i = 0; i < n; i++) cups.push({ id: id++, x: round((i - (n - 1) / 2) * step), d: round(r * rowGap) });
  }
  return cups;
}
const round = (n) => Math.round(n * 10000) / 10000;

/** Whether a set of rerack spots fits: inside the area, nothing overlapping. */
export function placementProblem(spots) {
  for (const s of spots) {
    if (!Number.isFinite(s.x) || !Number.isFinite(s.d)) return "Every cup needs a spot.";
    if (Math.abs(s.x) > RACK_AREA.xMax + 1e-6 || s.d < -1e-6 || s.d > RACK_AREA.dMax + 1e-6) return "Keep every cup on the end of the table.";
  }
  for (let i = 0; i < spots.length; i++)
    for (let j = i + 1; j < spots.length; j++)
      if (Math.hypot(spots[i].x - spots[j].x, spots[i].d - spots[j].d) < MIN_GAP - 1e-6) return "Two cups are on top of each other.";
  return null;
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0));

/**
 * The throw a swipe asks for. power 0…1 (how far up the swipe went), aim
 * −1…1 (left/right), curve −1…1 (how much the swipe bent).
 */
export function cleanSwipe(swipe) {
  return {
    power: round(clamp(Number(swipe?.power), 0, 1)),
    aim: round(clamp(Number(swipe?.aim), -1, 1)),
    curve: round(clamp(Number(swipe?.curve), -1, 1)),
    stand: round(clamp(Number(swipe?.stand), -1, 1)),
    bounce: Boolean(swipe?.bounce),
  };
}

/**
 * Fly one ball. `swipe` from cleanSwipe, `wind` { x, z } in m/s² of push,
 * `shake` { power, aim } extra error the game adds under pressure, `cups`
 * the far rack. Returns the path (sampled for drawing), what it touched, and
 * which cup it landed in (or null).
 */
export function simulate({ swipe, wind = { x: 0, z: 0 }, shake = { power: 0, aim: 0 }, cups }) {
  const s = cleanSwipe(swipe);
  const range = s.bounce ? BOUNCE : POWER;
  const pitch = s.bounce ? BOUNCE.pitch : PITCH;
  const speed = range.min + (range.max - range.min) * s.power + (shake.power || 0);
  const yaw = s.aim * AIM_MAX + (shake.aim || 0);
  const flat = speed * Math.cos(pitch);
  let vx = flat * Math.sin(yaw);
  let vz = flat * Math.cos(yaw);
  let vy = speed * Math.sin(pitch);
  let x = RELEASE.x + s.stand * STAND_MAX;
  let y = RELEASE.y;
  let z = RELEASE.z;
  const spin = s.curve * CURVE_MAX;
  const ax = (wind.x || 0) + spin;
  const az = wind.z || 0;
  const targets = cups.map((c) => ({ id: c.id, x: c.x, z: cupZ(c.d) }));

  const dt = 1 / 480;
  const path = [[round(x), round(y), round(z), 0]];
  const events = [];
  let landed = null;
  let t = 0;
  let lastSample = 0;
  let rimTouches = 0;
  let tableBounces = 0;
  let resting = false;

  const sample = (force) => {
    if (force || t - lastSample >= 1 / 60 - 1e-9) {
      path.push([round(x), round(y), round(z), round(t)]);
      lastSample = t;
    }
  };

  while (t < 3.2) {
    t += dt;
    // Spin and wind only matter while the ball is flying freely.
    const airborne = y > BALL.r + 0.002;
    vx += (airborne ? ax : 0) * dt;
    vz += (airborne ? az : 0) * dt;
    vy -= G * dt;
    const py = y;
    x += vx * dt;
    y += vy * dt;
    z += vz * dt;

    let done = false;
    for (const c of targets) {
      const dx = x - c.x;
      const dz = z - c.z;
      const dist = Math.hypot(dx, dz);
      // Dropping through the mouth of the cup: in.
      if (py >= CUP.height && y < CUP.height && dist < CUP.rim - BALL.r * 0.35) {
        landed = c.id;
        events.push({ type: "in", t, cup: c.id });
        // Let it sink a little for the animation.
        y = CUP.height - 0.03;
        x = c.x + dx * 0.4;
        z = c.z + dz * 0.4;
        sample(true);
        done = true;
        break;
      }
      // Clipping the rim: bounce off the lip.
      const ringDist = Math.hypot(dist - CUP.rim, y - CUP.height);
      if (ringDist < BALL.r && dist > 1e-6) {
        const nxh = (dist - CUP.rim) / ringDist;
        const ny = (y - CUP.height) / ringDist;
        const nx = (dx / dist) * nxh;
        const nz = (dz / dist) * nxh;
        const vn = vx * nx + vy * ny + vz * nz;
        if (vn < 0) {
          const e = 0.55;
          vx -= (1 + e) * vn * nx;
          vy -= (1 + e) * vn * ny;
          vz -= (1 + e) * vn * nz;
          vx *= 0.9;
          vz *= 0.9;
          rimTouches++;
          events.push({ type: "rim", t, cup: c.id });
        }
        // Push out of the lip.
        const push = BALL.r - ringDist + 1e-4;
        x += nx * push;
        y += ny * push;
        z += nz * push;
        continue;
      }
      // Hitting the outside wall of the cup.
      if (y < CUP.height && y > 0 && dist < CUP.rim + BALL.r && dist > CUP.rim - BALL.r * 0.2) {
        const nx = dx / dist;
        const nz = dz / dist;
        const vn = vx * nx + vz * nz;
        if (vn < 0) {
          vx -= 1.5 * vn * nx;
          vz -= 1.5 * vn * nz;
          events.push({ type: "wall", t, cup: c.id });
        }
        x = c.x + nx * (CUP.rim + BALL.r + 1e-4);
        z = c.z + nz * (CUP.rim + BALL.r + 1e-4);
      }
    }
    if (done) break;

    // The table top.
    const onTable = Math.abs(x) <= TABLE.width / 2 && z >= 0 && z <= TABLE.length;
    if (onTable && y < BALL.r && vy < 0) {
      y = BALL.r;
      if (Math.abs(vy) < 0.25) {
        vy = 0;
        resting = true;
      } else {
        vy = -vy * 0.8;
        tableBounces++;
        events.push({ type: "table", t });
      }
      vx *= 0.82;
      vz *= 0.82;
    }
    if (resting) {
      vx *= 0.98;
      vz *= 0.98;
      if (Math.hypot(vx, vz) < 0.05) break;
    }
    if (y < -0.8 || z > TABLE.length + 1.2 || Math.abs(x) > 2) break;
    sample(false);
  }
  sample(true);
  return { cup: landed, path, events, rimTouches, tableBounces, duration: round(t) };
}

/** Wind as people say it: a push of 1 m/s² reads as about 20 mph. */
export const windMph = (wind) => Math.round(Math.hypot(wind.x, wind.z) * 20);
