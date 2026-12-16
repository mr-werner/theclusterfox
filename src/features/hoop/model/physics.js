// HoopFox physics: one shot, start to finish, as plain math so the server
// (which decides what went in) and every phone (which animates it) get the
// exact same flight from the same swipe.
//
// Units are metres and seconds. The shooter stands at z = 0 and shoots
// toward +z; x runs left to right as the shooter sees it; y is up from the
// floor of the lane. It's an arcade cage, so the hoop is close, a little
// smaller than a real one, and the ball is a youth-size ball.

export const BALL = { r: 0.09 };
export const RIM = { r: 0.215, tube: 0.009, y: 2.05, z: 2.55 };
// The backboard's face, just behind the rim, and its size.
export const BOARD = { z: RIM.z + RIM.r + 0.075, width: 1.05, bottom: 1.86, top: 2.62 };
// The cage: netting either side of the lane and overhead, and a wall
// behind the board.
export const CAGE = { half: 0.72, back: BOARD.z + 0.32, top: 3.7 };
// Where the ball leaves your hands.
export const RELEASE = { x: 0, y: 1.45, z: 0.1 };
const G = 9.81;
const PITCH = (54 * Math.PI) / 180;
export const POWER = { min: 3.7, max: 7.6 };
export const AIM_MAX = 0.16; // radians either side

const round = (n) => Math.round(n * 10000) / 10000;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0));

/** The shot a swipe asks for: power 0…1 (how far up), aim −1…1 (left/right). */
export function cleanSwipe(swipe) {
  return {
    power: round(clamp(Number(swipe?.power), 0, 1)),
    aim: round(clamp(Number(swipe?.aim), -1, 1)),
  };
}

/**
 * Fly one ball. Returns the path (sampled for drawing), what it touched,
 * and whether it went in.
 */
export function simulate(swipe) {
  const s = cleanSwipe(swipe);
  const speed = POWER.min + (POWER.max - POWER.min) * s.power;
  const yaw = s.aim * AIM_MAX;
  const flat = speed * Math.cos(PITCH);
  let vx = flat * Math.sin(yaw);
  let vz = flat * Math.cos(yaw);
  let vy = speed * Math.sin(PITCH);
  let x = RELEASE.x;
  let y = RELEASE.y;
  let z = RELEASE.z;

  const dt = 1 / 480;
  const path = [[round(x), round(y), round(z), 0]];
  const events = [];
  let made = false;
  let madeAt = null;
  let t = 0;
  let lastSample = 0;
  let floorBounces = 0;
  let touches = 0;

  const sample = (force) => {
    if (force || t - lastSample >= 1 / 60 - 1e-9) {
      path.push([round(x), round(y), round(z), round(t)]);
      lastSample = t;
    }
  };

  while (t < 3) {
    t += dt;
    vy -= G * dt;
    const py = y;
    x += vx * dt;
    y += vy * dt;
    z += vz * dt;

    // Through the hoop: the ball's centre drops through the rim's circle.
    const dx = x;
    const dz = z - RIM.z;
    const rho = Math.hypot(dx, dz);
    if (!made && py >= RIM.y && y < RIM.y && rho < RIM.r) {
      made = true;
      madeAt = t;
      events.push({ type: "in", t, clean: touches === 0 });
      // The net slows it down as it drops through.
      vx *= 0.3;
      vz *= 0.3;
      vy *= 0.55;
    }

    // The rim: a ring of tube, the ball bounces off the nearest point on it.
    if (rho > 1e-6) {
      const ringDist = Math.hypot(rho - RIM.r, y - RIM.y);
      const reach = BALL.r + RIM.tube;
      if (ringDist < reach) {
        const nh = (rho - RIM.r) / ringDist;
        const ny = (y - RIM.y) / ringDist;
        const nx = (dx / rho) * nh;
        const nz = (dz / rho) * nh;
        const vn = vx * nx + vy * ny + vz * nz;
        if (vn < 0) {
          const e = 0.6;
          vx -= (1 + e) * vn * nx;
          vy -= (1 + e) * vn * ny;
          vz -= (1 + e) * vn * nz;
          vx *= 0.92;
          vz *= 0.92;
          touches++;
          events.push({ type: "rim", t });
        }
        const push = reach - ringDist + 1e-4;
        x += nx * push;
        y += ny * push;
        z += nz * push;
      }
    }

    // The backboard.
    if (vz > 0 && z + BALL.r > BOARD.z && z < BOARD.z + 0.05 && Math.abs(x) < BOARD.width / 2 + BALL.r && y > BOARD.bottom - BALL.r && y < BOARD.top + BALL.r) {
      z = BOARD.z - BALL.r;
      vz = -vz * 0.55;
      vx *= 0.9;
      vy *= 0.92;
      touches++;
      events.push({ type: "board", t });
    }

    // Coming back off the wall into the back of the board.
    const BACK = BOARD.z + 0.04;
    if (vz < 0 && z - BALL.r < BACK && z > BACK - 0.03 && Math.abs(x) < BOARD.width / 2 + BALL.r && y > BOARD.bottom - BALL.r && y < BOARD.top + BALL.r) {
      z = BACK + BALL.r;
      vz = -vz * 0.4;
    }

    // The side nets and the back wall.
    if (Math.abs(x) > CAGE.half - BALL.r && x * vx > 0) {
      x = Math.sign(x) * (CAGE.half - BALL.r);
      vx = -vx * 0.35;
      vz *= 0.8;
    }
    if (z > CAGE.back - BALL.r && vz > 0) {
      // The padded back wall soaks it up; it drops behind the board.
      z = CAGE.back - BALL.r;
      vz = -vz * 0.08;
    }
    if (y > CAGE.top - BALL.r && vy > 0) {
      y = CAGE.top - BALL.r;
      vy = -vy * 0.3;
    }

    // The floor of the lane.
    if (y < BALL.r && vy < 0) {
      y = BALL.r;
      vy = -vy * 0.55;
      vx *= 0.8;
      vz *= 0.8;
      floorBounces++;
      events.push({ type: "floor", t });
      if (floorBounces >= 2 || Math.abs(vy) < 0.5) {
        sample(true);
        break;
      }
    }
    sample(false);
  }
  sample(true);
  return { made, madeAt: madeAt == null ? null : round(madeAt), path, events, duration: round(t) };
}
