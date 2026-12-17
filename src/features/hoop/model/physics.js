// HoopFox physics: one shot, start to finish, as plain math so the server
// (which decides what went in) and every phone (which animates it) get the
// exact same flight from the same swipe.
//
// Units are metres and seconds; y is up from the floor. Shooters face +z
// and x runs left to right as they see it from the arcade lane. The hoop's
// rim centre is at (hoop.x, rim.y, hoop.z) and the backboard's face sits
// just behind it, facing the shooter.
//
// Two places to shoot:
// - The arcade lane: a cage with a close hoop, a little smaller than a real
//   one, and a youth-size ball. In the timed minute the hoop starts moving
//   (see hoopAt).
// - A real court for the three-point contest: a full-size hoop, a men's
//   ball, five spots around the arc.

const G = 9.81;
const round = (n) => Math.round(n * 10000) / 10000;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 0));

// ── The arcade lane ────────────────────────────────────────────────────────

export const BALL = { r: 0.09 };
export const RIM = { r: 0.215, tube: 0.009, y: 2.05, z: 2.55 };
// The backboard's face, just behind the rim, and its size.
export const BOARD = { z: RIM.z + RIM.r + 0.075, width: 1.05, bottom: 1.86, top: 2.62 };
// The cage: netting either side of the lane and overhead, and a wall
// behind the board, far enough back for the hoop to slide toward it.
export const CAGE = { half: 0.95, back: BOARD.z + 0.55, top: 3.7 };
// Where the ball leaves your hands.
export const RELEASE = { x: 0, y: 1.45, z: 0.1 };
export const POWER = { min: 3.7, max: 7.6 };
export const AIM_MAX = 0.16; // radians either side

// How the arcade hoop moves through the minute: still, then side to side,
// then side to side while sliding in and out. Smooth and the same every
// time, so you can learn it and lead your shot.
export const MOTION = {
  sideFrom: 15, // seconds in: starts sliding side to side
  side: { amp: 0.3, period: 4 },
  deepFrom: 35, // seconds in: starts moving in and out too
  deep: { amp: 0.32, period: 3 },
};

/** Where the arcade hoop's rim centre is, `at` seconds into the minute. */
export function hoopAt(at) {
  if (!(at > MOTION.sideFrom)) return { x: 0, z: RIM.z };
  const x = MOTION.side.amp * Math.sin((2 * Math.PI * (at - MOTION.sideFrom)) / MOTION.side.period);
  const z = at > MOTION.deepFrom ? RIM.z - MOTION.deep.amp * Math.sin((2 * Math.PI * (at - MOTION.deepFrom)) / MOTION.deep.period) : RIM.z;
  return { x, z };
}

const ARCADE = {
  ball: BALL.r,
  rim: RIM,
  boardGap: BOARD.z - RIM.z,
  board: { width: BOARD.width, bottom: BOARD.bottom, top: BOARD.top },
  cage: CAGE,
  release: RELEASE,
  yaw0: 0,
  pitch: (54 * Math.PI) / 180,
  speed: (power) => POWER.min + (POWER.max - POWER.min) * power,
  aimMax: AIM_MAX,
};

/** The arcade lane, with the hoop still or moving from `at` seconds in. */
export function arcadeSetup(at = null) {
  return { ...ARCADE, hoop: at == null ? () => ({ x: 0, z: RIM.z }) : (t) => hoopAt(at + t) };
}

// ── The three-point contest court ──────────────────────────────────────────

export const COURT = {
  ball: 0.12,
  rim: { r: 0.2286, tube: 0.01, y: 3.05, z: 0 },
  boardGap: 0.38,
  board: { width: 1.83, bottom: 2.9, top: 3.97 },
  baseline: 1.575, // the baseline's z, behind the hoop
};
// Five racks around the arc, from the left corner round to the right one,
// a step behind the line (the corners are shorter, as on a real court).
export const SPOTS = [
  { name: "Left corner", angle: -88, dist: 6.85 },
  { name: "Left wing", angle: -45, dist: 7.4 },
  { name: "Top of the key", angle: 0, dist: 7.4 },
  { name: "Right wing", angle: 45, dist: 7.4 },
  { name: "Right corner", angle: 88, dist: 6.85 },
].map((s) => {
  const a = (s.angle * Math.PI) / 180;
  return { ...s, x: round(s.dist * Math.sin(a)), z: round(-s.dist * Math.cos(a)) };
});
const COURT_PITCH = (50 * Math.PI) / 180;
const JUMP = 2.25; // release height at the top of a jump shot

/** The court from rack `spot`: you face the hoop, power 0.5 is about right. */
export function courtSetup(spot) {
  const s = SPOTS[clamp(Math.round(spot), 0, SPOTS.length - 1)];
  const dx = -s.x;
  const dz = COURT.rim.z - s.z;
  const len = Math.hypot(dx, dz);
  const release = { x: s.x + (dx / len) * 0.3, y: JUMP, z: s.z + (dz / len) * 0.3 };
  const D = len - 0.3;
  const rise = COURT.rim.y - JUMP;
  const c = Math.cos(COURT_PITCH);
  const ideal = Math.sqrt((G * D * D) / (2 * c * c * (D * Math.tan(COURT_PITCH) - rise)));
  return {
    ball: COURT.ball,
    rim: COURT.rim,
    boardGap: COURT.boardGap,
    board: COURT.board,
    cage: null,
    release,
    yaw0: Math.atan2(dx, dz),
    pitch: COURT_PITCH,
    speed: (power) => ideal * (0.9 + 0.2 * power),
    aimMax: 0.05,
    hoop: () => ({ x: 0, z: COURT.rim.z }),
  };
}

// ── One shot ───────────────────────────────────────────────────────────────

/** The shot a swipe asks for: power 0…1 (how far up), aim −1…1 (left/right). */
export function cleanSwipe(swipe) {
  return {
    power: round(clamp(Number(swipe?.power), 0, 1)),
    aim: round(clamp(Number(swipe?.aim), -1, 1)),
  };
}

/**
 * Fly one ball from `setup` (the still arcade lane when left out). Returns
 * the path (sampled for drawing, [x, y, z, t]), what it touched, and
 * whether it went in.
 */
export function simulate(swipe, setup = arcadeSetup()) {
  const s = cleanSwipe(swipe);
  const { ball: R, rim: RM, board: BD, cage: CG, release, pitch } = setup;
  const speed = setup.speed(s.power);
  const yaw = setup.yaw0 + s.aim * setup.aimMax;
  const flat = speed * Math.cos(pitch);
  let vx = flat * Math.sin(yaw);
  let vz = flat * Math.cos(yaw);
  let vy = speed * Math.sin(pitch);
  let x = release.x;
  let y = release.y;
  let z = release.z;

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
    const hoop = setup.hoop(t);
    const boardZ = hoop.z + setup.boardGap;

    // Through the hoop: the ball's centre drops through the rim's circle.
    const dx = x - hoop.x;
    const dz = z - hoop.z;
    const rho = Math.hypot(dx, dz);
    if (!made && py >= RM.y && y < RM.y && rho < RM.r) {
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
      const ringDist = Math.hypot(rho - RM.r, y - RM.y);
      const reach = R + RM.tube;
      if (ringDist < reach) {
        const nh = (rho - RM.r) / ringDist;
        const ny = (y - RM.y) / ringDist;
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

    // The backboard, front and back.
    const onBoard = Math.abs(x - hoop.x) < BD.width / 2 + R && y > BD.bottom - R && y < BD.top + R;
    if (onBoard && vz > 0 && z + R > boardZ && z < boardZ + 0.05) {
      z = boardZ - R;
      vz = -vz * 0.55;
      vx *= 0.9;
      vy *= 0.92;
      touches++;
      events.push({ type: "board", t });
    }
    const back = boardZ + 0.04;
    if (onBoard && vz < 0 && z - R < back && z > back - 0.03) {
      z = back + R;
      vz = -vz * 0.4;
    }

    // The arcade cage: side nets, the padded back wall and the roof.
    if (CG) {
      if (Math.abs(x) > CG.half - R && x * vx > 0) {
        x = Math.sign(x) * (CG.half - R);
        vx = -vx * 0.35;
        vz *= 0.8;
      }
      if (z > CG.back - R && vz > 0) {
        // The padding soaks it up; it drops behind the board.
        z = CG.back - R;
        vz = -vz * 0.08;
      }
      if (y > CG.top - R && vy > 0) {
        y = CG.top - R;
        vy = -vy * 0.3;
      }
    }

    // The floor.
    if (y < R && vy < 0) {
      y = R;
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
