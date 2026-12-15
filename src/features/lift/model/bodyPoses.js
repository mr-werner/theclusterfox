// Side-on poses for the standing, lying, seated and hanging exercises (squats,
// hinges, bridges, lunges, presses and pulls), shared by the 2D drawing and
// the 3D rig so both move the same way.
//
// Units are metres. f is forward (the way the person faces), u is up from the
// floor. Angles are radians in the side-on plane:
//   trunk  lean of hip→shoulder from straight up (+ is forward, −90° lying on the back)
//   thigh  hip→knee from straight down (+ is the knee forward)
//   shin   knee→ankle from straight down (+ is the knee ahead of the ankle)
//   foot   tilt of the foot (+ is the toes down)
// Each leg also says, for 3D only: width (ankle out from under the hip, m),
// kneeOut (how far the knee points out, 0–1) and toes (turned out, rad).
// Leg 0 and arm 0 are the near (left) side, 1 the far (right) side.

export const LEN = {
  shin: 0.395,
  thigh: 0.425,
  trunk: 0.5,
  upper: 0.2675,
  fore: 0.249,
  ankle: 0.06, // ankle joint above the floor, foot flat
  heel: [-0.05, -0.06], // heel and toe tips from the ankle, foot flat
  toe: [0.157, -0.06],
  backThick: 0.124, // shoulder joint to the skin of the upper back
};
const REACH = LEN.upper + LEN.fore;
// The low back's bend point, up the trunk from the hip joints.
const LUMBAR = 0.19;

const deg = d => (d * Math.PI) / 180;
const lerp = (a, b, t) => a + (b - a) * t;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = a => Math.hypot(a[0], a[1]);
const norm = a => mul(a, 1 / (len(a) || 1));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const clamp01 = x => Math.min(1, Math.max(0, x));
const ease = x => (1 - Math.cos(Math.PI * clamp01(x))) / 2;

/** Turn an (f, u) vector by angle a, the same way the 3D rig turns around x. */
export const turn = ([f, u], a) => [u * Math.sin(a) + f * Math.cos(a), u * Math.cos(a) - f * Math.sin(a)];

const trunkUp = lean => [Math.sin(lean), Math.cos(lean)];
const trunkFront = lean => [Math.cos(lean), -Math.sin(lean)];
const thighDir = a => [Math.sin(a), -Math.cos(a)];
const shinDir = a => [-Math.sin(a), -Math.cos(a)];

// Ankle height for a foot tilted by `foot`, resting on its heel or its toes,
// whichever is lower.
const ankleUp = foot => -Math.min(turn(LEN.heel, foot)[1], turn(LEN.toe, foot)[1]);

// The leg from the hip down.
function legFrom(hip, leg) {
  const knee = add(hip, mul(thighDir(leg.thigh), LEN.thigh));
  const ankle = add(knee, mul(shinDir(leg.shin), LEN.shin));
  return { ...leg, hip, knee, ankle, heel: add(ankle, turn(LEN.heel, leg.foot)), toe: add(ankle, turn(LEN.toe, leg.foot)) };
}

// The hip, from a planted ankle up.
const hipFromAnkle = (ankle, leg) => sub(sub(ankle, mul(shinDir(leg.shin), LEN.shin)), mul(thighDir(leg.thigh), LEN.thigh));

// Two-bone reach for a leg from hip to ankle, the knee bending toward the
// front of the hip→ankle line (forward when standing, up when lying).
function legTo(hip, ankle, foot = 0, stance = {}) {
  const to = sub(ankle, hip);
  const d = Math.min(len(to), LEN.thigh + LEN.shin - 1e-4);
  const dir = norm(to);
  const a = (LEN.thigh ** 2 - LEN.shin ** 2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, LEN.thigh ** 2 - a * a));
  const knee = add(add(hip, mul(dir, a)), mul([-dir[1], dir[0]], h));
  const t = sub(knee, hip);
  const s = sub(ankle, knee);
  return { thigh: Math.atan2(t[0], -t[1]), shin: Math.atan2(-s[0], -s[1]), foot, ...stance };
}

// Arms. Each gives the wrist (world f, u), how far out to the side of the
// shoulder it sits in 3D (side, metres), and which way the elbow points.
const straightArm = (shoulder, angle, side = 0) => ({ wrist: add(shoulder, mul([Math.sin(angle), -Math.cos(angle)], REACH * 0.985)), side });
// In the trunk's own frame: fwd along the chest's facing, up along the spine.
const trunkPoint = (base, lean, fwd, up) => add(add(base, mul(trunkFront(lean), fwd)), mul(trunkUp(lean), up));

// Straight arms whose hands slide down the front of the legs (a bar or
// dumbbells held against the thighs and shins).
function armsDownLegs(shoulder, leg, side) {
  const frontAt = u => {
    // The front of the leg at height u: along the shin, then the thigh.
    const pts = [leg.ankle, leg.knee, leg.hip];
    const thick = [0.055, 0.075, 0.095];
    for (let i = 0; i < 2; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      if ((u >= a[1] && u <= b[1]) || (u <= a[1] && u >= b[1])) {
        const t = (u - a[1]) / (b[1] - a[1] || 1);
        return lerp(a[0], b[0], t) + lerp(thick[i], thick[i + 1], t);
      }
    }
    return u > leg.hip[1] ? leg.hip[0] + thick[2] : leg.ankle[0] + thick[0];
  };
  const r = REACH * 0.985;
  let wrist = [shoulder[0], shoulder[1] - r];
  for (let i = 0; i < 4; i++) {
    const f = Math.max(shoulder[0] - r * 0.6, Math.min(shoulder[0] + r * 0.6, frontAt(wrist[1] - 0.03)));
    wrist = [f, shoulder[1] - Math.sqrt(Math.max(0, r * r - (f - shoulder[0]) ** 2))];
  }
  return { wrist, side };
}

// Which way the thumbs point when the hands close round a handle, in the
// trunk's frame (fwd, up, side; side + is out). Overhand on a bar across the
// body, the thumbs point in; underhand, out.
const OVERHAND = [0, 0, -1];
const UNDERHAND = [0, 0, 1];

// ---- The poses ----------------------------------------------------------

// Feet a bit wider than the hips, toes and knees turned out, for squats.
const SQUAT_STANCE = { width: 0.075, kneeOut: 0.35, toes: deg(14) };
const HIP_STANCE = { width: 0.01, kneeOut: 0.05, toes: deg(4) };
const FREE_LEG = { width: 0.0, kneeOut: 0, toes: 0 };

function squat(o) {
  return (d, rep) => {
    const air = rep?.air ?? 0;
    const leg = { thigh: lerp(0, o.thigh, d), shin: lerp(0, o.shin, d), foot: deg(28) * air, ...(o.stance ?? SQUAT_STANCE) };
    const ankle = [0, ankleUp(leg.foot) + 0.22 * air];
    const hip = hipFromAnkle(ankle, leg);
    const lean = lerp(0, o.trunk, d);
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const spec = { lean, hip, legs: [leg, leg], gear: [], props: [] };
    if (o.arms === "forward") {
      const a = straightArm(shoulder, lerp(deg(8), deg(88), Math.min(1, d * 1.4)), -0.02);
      spec.arms = [a, a];
    } else if (o.arms === "swing") {
      const swing = lerp(lerp(deg(6), deg(-38), d), deg(165), ease(air * 1.3));
      const a = straightArm(shoulder, swing, 0);
      spec.arms = [a, a];
    } else if (o.arms === "goblet") {
      const a = { wrist: trunkPoint(shoulder, lean, 0.19, -0.17), side: -0.135, pole: [0.25, -1, 0.35], poleIn: "trunk" };
      spec.arms = [a, a];
      spec.gear.push({ kind: "dumbbell", at: "hands", along: "trunk" });
    } else if (o.arms === "kbGoblet") {
      // A kettlebell held by its horns at the chest, the bell hanging below
      // the hands, palms in and thumbs up.
      const a = { wrist: trunkPoint(shoulder, lean, 0.2, -0.15), side: -0.1, pole: [0.25, -1, 0.35], poleIn: "trunk", thumb: [0, 1, 0] };
      spec.arms = [a, a];
      spec.gear.push({ kind: "kettlebell", at: "hands", drop: 0.02 });
    } else if (o.arms === "bar") {
      const bar = trunkPoint(hip, lean, -0.075, 0.455);
      const a = { wrist: bar, side: 0.2, pole: [-0.35, -1, 0.5], poleIn: "trunk", thumb: OVERHAND };
      spec.arms = [a, a];
      spec.gear.push({ kind: "barbell", at: bar });
    } else {
      // Arms hang by the sides (the wall sit).
      const a = straightArm(shoulder, deg(4), 0.04);
      spec.arms = [a, a];
    }
    if (o.wall) {
      // A wall right behind the back, where it sits at the bottom.
      const backF = hipFromAnkle([0, LEN.ankle], { thigh: o.thigh, shin: o.shin })[0] - 0.12;
      spec.props.push({ center: [backF - 0.05, 0.95], size: [0.1, 1.9], width: 1.3 });
    }
    return spec;
  };
}

function hinge(o) {
  return d => {
    const stance = { thigh: lerp(0, o.thigh, d), shin: lerp(0, o.shin, d), foot: 0, ...(o.stance ?? HIP_STANCE) };
    const ankle = [0, LEN.ankle];
    const hip = hipFromAnkle(ankle, stance);
    const lean = lerp(0, o.trunk, d);
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const legs = [stance, stance];
    if (o.singleLeg) {
      // The free leg stays in line with the trunk, lifting behind.
      const thigh = -lean * 0.95;
      legs[1] = { thigh, shin: -thigh, foot: -thigh + deg(8) * d, ...FREE_LEG };
    }
    const spec = { lean, hip, legs, gear: [], props: [] };
    const near = legFrom(hip, stance);
    if (o.arms === "swing") {
      // Hands together: between the legs at the bottom, out to chest height at the top.
      const a = { ...straightArm(shoulder, lerp(deg(88), deg(-30), d), -0.135), thumb: OVERHAND };
      spec.arms = [a, a];
      spec.gear.push({ kind: "kettlebell", at: "hands" });
    } else if (o.arms === "hang") {
      const a = straightArm(shoulder, deg(2), 0.02);
      spec.arms = [a, a];
    } else {
      const a = { ...armsDownLegs(shoulder, near, o.gear === "dumbbells" ? 0.0 : 0.05), thumb: OVERHAND };
      spec.arms = [a, a];
      spec.gear.push(o.gear === "dumbbells" ? { kind: "dumbbells", at: "hands" } : { kind: "barbell", at: "hands" });
    }
    return spec;
  };
}

function bridge(o) {
  return d => {
    const shoulder = o.shoulder;
    const t = o.walk ? 1 : d;
    const lift = lerp(o.lift[0], o.lift[1], o.walk ? lerp(1, 0.55, d) : t);
    const hip = add(shoulder, mul([Math.cos(lift), Math.sin(lift)], LEN.trunk));
    const lean = Math.atan2(-Math.cos(lift), -Math.sin(lift));
    let legs;
    if (o.walk) {
      // Heels walk away from the hips in small steps, one foot then the other.
      const steps = 3;
      legs = [0, 0.5].map(phase => {
        const x = Math.min(steps, Math.max(0, d * (steps + 0.5) - phase));
        const k = Math.min(steps - 1, Math.floor(x));
        const frac = x - k;
        const moved = (k + ease(Math.min(1, frac * 1.6))) / steps;
        const lifting = frac < 0.62 && x < steps ? Math.sin(Math.PI * Math.min(1, frac * 1.6)) : 0;
        const f = o.walk * moved;
        // Toes come up as the legs straighten; the heel stays on the floor.
        const foot = lerp(0, deg(-55), moved);
        const ankle = [f, ankleUp(foot) + 0.035 * lifting];
        return legTo(hip, ankle, foot, { width: 0.02, kneeOut: 0.05, toes: 0 });
      });
    } else {
      const ankle = [0, LEN.ankle];
      const leg = legTo(hip, ankle, 0, { width: 0.04, kneeOut: 0.12, toes: deg(6) });
      legs = [leg, leg];
      if (o.singleLeg) {
        // The free leg straight, its thigh beside the working one.
        legs[1] = { thigh: leg.thigh, shin: -leg.thigh, foot: -leg.thigh + deg(80), ...FREE_LEG };
      }
    }
    const spec = { lean, hip, legs, gear: [], props: [] };
    if (o.gear) {
      // Weight across the hips, the hands holding it there.
      const at = trunkPoint(hip, lean, o.gear === "barbell" ? 0.13 : 0.11, 0.03);
      const a = { wrist: at, side: o.gear === "barbell" ? 0.06 : -0.075, pole: [0, -1, 0.6], poleIn: "trunk", thumb: OVERHAND };
      spec.arms = [a, a];
      spec.gear.push({ kind: o.gear === "barbell" ? "barbell" : "dumbbell", at });
    } else {
      // Arms flat on the floor beside the body.
      const a = { wrist: [shoulder[0] + REACH * 0.94, 0.04], side: 0.03 };
      spec.arms = [a, a];
    }
    if (o.bench) {
      const top = shoulder[1] - LEN.backThick;
      spec.props.push({ center: [shoulder[0] - 0.1, top / 2], size: [0.36, top], width: 1.1 });
    }
    return spec;
  };
}

// Split stance: one foot forward flat, the back foot on its toes (or up on
// a bench). Both feet stay where they are; the hips drop between them.
function split(o) {
  return d => {
    const backFoot = o.backFoot ?? deg(50);
    const front = [o.front, LEN.ankle];
    const back = [o.back, o.backUp ?? ankleUp(backFoot)];
    const hip = [lerp(o.hip[0][0], o.hip[1][0], d), lerp(o.hip[0][1], o.hip[1][1], d)];
    const stance = { width: 0.06, kneeOut: 0.08, toes: deg(6) };
    const legs = [legTo(hip, front, 0, stance), legTo(hip, back, backFoot, stance)];
    const lean = lerp(o.trunk[0], o.trunk[1], d);
    const spec = { lean, hip, legs, gear: [], props: [] };
    armsAtSides(spec, o.gear);
    if (o.bench) spec.props.push(o.bench);
    return spec;
  };
}

// Arms hanging at the sides, holding dumbbells or not.
function armsAtSides(spec, gear) {
  const shoulder = add(spec.hip, mul(trunkUp(spec.lean), LEN.trunk));
  // Dumbbells hang by the sides, palms in: thumbs forward.
  const a = { ...straightArm(shoulder, deg(3), gear ? 0.06 : 0.04), ...(gear ? { thumb: [1, 0, 0] } : {}) };
  spec.arms = [a, a];
  if (gear) spec.gear.push({ kind: "dumbbells", at: "hands" });
}

// A lunge that moves: one foot steps out and back. lead: which leg steps
// (0 the near leg forward, 1 the far leg back). The other stays planted;
// a back foot rolls up onto its toes as the hips pass over it.
function lunge(o) {
  return d => {
    const step = ease(Math.min(1, d / 0.42));
    const drop = ease(Math.max(0, (d - 0.3) / 0.7));
    const lift = Math.sin(Math.PI * Math.min(1, d / 0.42)) * 0.06;
    const stance = { width: 0.06, kneeOut: 0.08, toes: deg(6) };
    let frontAnkle;
    let backAnkle;
    let backFoot;
    if (o.lead === 0) {
      // Step forward: the near foot travels; the far foot stays and peels up.
      frontAnkle = [o.reach * step, LEN.ankle + lift];
      backFoot = deg(50) * step;
      const toeAt = [LEN.toe[0], 0];
      backAnkle = sub(toeAt, turn(LEN.toe, backFoot));
      backAnkle[1] = Math.max(backAnkle[1], ankleUp(backFoot));
    } else {
      // Step back: the near foot stays; the far foot reaches back onto its toes.
      frontAnkle = [0, LEN.ankle];
      backFoot = deg(50) * step;
      backAnkle = [-o.reach * step, lerp(LEN.ankle, ankleUp(deg(50)), step) + lift];
    }
    const mid = (frontAnkle[0] + backAnkle[0]) / 2 + 0.03;
    const top = 0.86;
    const hip = [lerp(o.lead === 0 ? 0.01 : 0, mid, step), lerp(lerp(top, top - 0.06, step), o.bottom, drop)];
    const legs = [legTo(hip, frontAnkle, 0, stance), legTo(hip, backAnkle, backFoot, stance)];
    const lean = deg(4) + deg(6) * drop;
    const spec = { lean, hip, legs, gear: [], props: [] };
    armsAtSides(spec, o.gear);
    return spec;
  };
}

// A walking lunge: each rep steps forward into a lunge, then drives up and
// brings the back foot through to land beside the front one, so the next
// rep steps off the other leg from there. rep.at is where in the rep we are
// (0 to 1) and rep.stride which leg leads (0 near, 1 far). The view travels
// with the person: everything slides back by however far they've walked,
// and `travel` says how far that is, for the marks on the floor.
const WALK_REACH = 0.68;
function walkingLunge() {
  const reach = WALK_REACH;
  const bottom = 0.545;
  const top = 0.86;
  const stance = { width: 0.06, kneeOut: 0.08, toes: deg(6) };
  return (depth, rep = {}) => {
    const at = rep.at ?? depth * 0.4;
    const lead = rep.stride ?? 0;
    const d = at < 0.4 ? depth : 1;
    // Down: step out and lower, the back heel peeling up (as the lunge does).
    const step = ease(Math.min(1, d / 0.42));
    const drop = ease(Math.max(0, (d - 0.3) / 0.7));
    const lift = Math.sin(Math.PI * Math.min(1, d / 0.42)) * 0.06;
    let front = [reach * step, LEN.ankle + lift];
    let backFoot = deg(50) * step;
    let back = sub([LEN.toe[0], 0], turn(LEN.toe, backFoot));
    back[1] = Math.max(back[1], ankleUp(backFoot));
    const mid = (front[0] + back[0]) / 2 + 0.03;
    let hip = [lerp(0.01, mid, step), lerp(lerp(top, top - 0.06, step), bottom, drop)];
    let lean = deg(4) + deg(6) * drop;
    if (at >= 0.5) {
      // Up and through: the hips rise over the front foot while the back
      // foot swings forward, clear of the floor, to land beside it.
      const u = ease(Math.min(1, (at - 0.5) / 0.4));
      const rise = ease(Math.min(1, (at - 0.5) / 0.3));
      const start = back;
      front = [reach, LEN.ankle];
      hip = [lerp(mid, reach + 0.01, u), lerp(bottom, top, rise)];
      backFoot = lerp(deg(50), 0, ease(Math.min(1, u * 1.4)));
      back = [lerp(start[0], reach, u), lerp(start[1], LEN.ankle, u) + Math.sin(Math.PI * u) * 0.11];
      lean = lerp(deg(10), deg(4), rise);
    }
    // Slide back by the distance walked so far this cycle.
    const travel = reach * (lead + at);
    const shift = -reach * at;
    hip = [hip[0] + shift, hip[1]];
    front = [front[0] + shift, front[1]];
    back = [back[0] + shift, back[1]];
    const legs = [];
    legs[lead] = legTo(hip, front, 0, stance);
    legs[1 - lead] = legTo(hip, back, backFoot, stance);
    const spec = { lean, hip, legs, gear: [], props: [], travel };
    armsAtSides(spec);
    return spec;
  };
}
// Rep moments that show the whole of a walking stride, for framing.
export const WALK_SAMPLES = [0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].flatMap(at => [0, 1].map(stride => ({ at, stride, depth: at < 0.4 ? ease(at / 0.4) : at < 0.5 ? 1 : at < 0.8 ? 1 - ease((at - 0.5) / 0.3) : 0 })));
/** Extra rep moments to frame a pose by, beyond the usual depths. */
export const POSE_SAMPLES = { walkingLunge: WALK_SAMPLES };
/** How far apart the marks on the floor are when the view walks along (two strides make three). */
export const FLOOR_MARK_GAP = (2 * WALK_REACH) / 3;

// Step-up: the near foot on a box the whole time; depth 1 is standing on it.
function stepUp(o) {
  return d => {
    const box = o.box;
    const front = [o.front, box + LEN.ankle];
    const t = ease(d);
    const s = ease(Math.min(1, Math.max(0, (d - 0.25) / 0.75)));
    const hip = [lerp(o.hip[0][0], o.hip[1][0], t), lerp(o.hip[0][1], o.hip[1][1], t)];
    // The back foot pushes off, rises over the box's edge and lands beside the front one.
    const backAnkle = [lerp(o.back, o.front - 0.04, s), LEN.ankle + box * Math.min(1, s * 1.7) + 0.06 * Math.sin(Math.PI * s)];
    const backFoot = deg(25) * Math.sin(Math.PI * Math.min(1, s * 1.4));
    const stance = { width: 0.05, kneeOut: 0.08, toes: deg(6) };
    const legs = [legTo(hip, front, 0, stance), legTo(hip, backAnkle, backFoot, stance)];
    const lean = lerp(deg(22), deg(2), t);
    const spec = { lean, hip, legs, gear: [], props: [{ center: [o.front + 0.02, box / 2], size: [0.46, box], width: 0.9 }] };
    armsAtSides(spec);
    return spec;
  };
}

// Where the body sits or lies for a press or pull. Each gives the hip, the
// trunk's lean, the legs and any bench or seat.
const BASES = {
  // On a flat bench, feet on the floor.
  bench: () => {
    const shoulder = [-0.93, 0.42 + LEN.backThick];
    const hip = add(shoulder, [LEN.trunk, 0]);
    const leg = legTo(hip, [0.06, LEN.ankle], 0, { width: 0.16, kneeOut: 0.3, toes: deg(12) });
    return { hip, lean: deg(-90), legs: [leg, leg], props: [{ center: [-0.72, 0.21], size: [1.05, 0.42], width: 0.3 }] };
  },
  // On the floor, knees up.
  floor: () => {
    const shoulder = [-0.98, LEN.backThick];
    const lift = deg(5);
    const hip = add(shoulder, mul([Math.cos(lift), Math.sin(lift)], LEN.trunk));
    const leg = legTo(hip, [0, LEN.ankle], 0, { width: 0.06, kneeOut: 0.12, toes: deg(6) });
    return { hip, lean: Math.atan2(-Math.cos(lift), -Math.sin(lift)), legs: [leg, leg], props: [] };
  },
  // A bench tipped up about 30°: a seat and a sloping back pad.
  incline: () => {
    const lift = deg(-30);
    const shoulder = [-0.8, 0.83];
    const hip = add(shoulder, mul([Math.cos(lift), Math.sin(lift)], LEN.trunk));
    const lean = Math.atan2(-Math.cos(lift), -Math.sin(lift));
    const leg = legTo(hip, [0.12, LEN.ankle], 0, { width: 0.15, kneeOut: 0.3, toes: deg(12) });
    const pad = trunkPoint(hip, lean, -(LEN.backThick + 0.04), 0.3);
    return {
      hip, lean, legs: [leg, leg],
      props: [
        { center: [hip[0] - 0.02, (hip[1] - 0.11) / 2], size: [0.34, hip[1] - 0.11], width: 0.3 },
        { center: pad, size: [0.08, 0.78], width: 0.3, tilt: lean },
      ],
    };
  },
  // Standing tall.
  stand: () => {
    const leg = { thigh: 0, shin: 0, foot: 0, width: 0.04, kneeOut: 0.05, toes: deg(6) };
    return { hip: hipFromAnkle([0, LEN.ankle], leg), lean: 0, legs: [leg, leg], props: [] };
  },
  // On a machine seat with a back pad (pad: false for none, kneePad for a pulldown).
  seat: ({ lean = 0, pad = true, kneePad = false } = {}) => {
    const hip = [0, 0.5];
    const leg = legTo(hip, [0.43, LEN.ankle], 0, { width: 0.07, kneeOut: 0.1, toes: deg(6) });
    const props = [{ center: [-0.02, 0.2], size: [0.4, 0.4], width: 0.42 }];
    if (pad) props.push({ center: trunkPoint(hip, lean, -(LEN.backThick + 0.05), 0.32), size: [0.08, 0.62], width: 0.4, tilt: lean });
    if (kneePad) {
      const knee = legFrom(hip, leg).knee;
      props.push({ center: [knee[0] - 0.06, knee[1] + 0.1], size: [0.14, 0.08], width: 0.5 });
    }
    return { hip, lean, legs: [leg, leg], props };
  },
};

// Pressing and pulling: the body holds still on its base while the hands
// travel from `bottom` (depth 1) to `top` (depth 0). Hands are given in the
// trunk's own frame: fwd out of the chest, up along the spine, side out from
// the shoulder; elbow is which way the elbow points (fwd, up, out).
function press(o) {
  return d => {
    const base = BASES[o.base](o.baseOptions);
    const lean = o.leanBy ? base.lean + o.leanBy * d : base.lean;
    const shoulder = add(base.hip, mul(trunkUp(lean), LEN.trunk));
    const k = o.ease ? ease(d) : d;
    const at = i => lerp(o.top[i], o.bottom[i], k);
    const wrist = trunkPoint(shoulder, lean, at(0), at(1));
    const pole = [0, 1, 2].map(i => lerp(o.elbowTop?.[i] ?? o.elbow[i], o.elbow[i], k));
    // The hands close round a handle: thumbs in (an overhand grip) unless
    // the pose says otherwise.
    const a = { wrist, side: at(2), pole, poleIn: "trunk", thumb: o.thumb ?? [0, 0, -1] };
    const spec = { lean, hip: base.hip, legs: base.legs, arms: [a, a], gear: [], props: [...base.props] };
    if (o.gear) spec.gear.push({ kind: o.gear, at: "hands" });
    if (o.band) {
      // A band round the upper back, an end in each hand: it runs from the
      // hands back past the armpits and across the shoulder blades.
      const armpit = trunkPoint(shoulder, lean, -0.02, -0.1);
      const back = trunkPoint(shoulder, lean, -(LEN.backThick + 0.03), -0.1);
      spec.gear.push({ kind: "band", at: "hands", path: [armpit, back] });
    }
    if (o.machine) {
      // A lever on each side swings from a pivot over the seat and carries a
      // handle. The frame stands behind the back pad.
      const m = o.machine;
      spec.gear.push({ kind: "lever", at: "hands", pivot: m.pivot });
      spec.props.push(...m.frame);
    }
    return spec;
  };
}

// Hanging from a bar: the hands stay on it and the body rises (depth 1 is
// the chin over the bar). The bar is a thin prop across the frame.
const BAR_U = 2.2;
function hang(o) {
  return d => {
    const side = o.side;
    const wrist = [0.02, BAR_U - 0.05];
    const t = ease(d);
    // Straight arms at the bottom (allowing for the hands out to the side).
    const low = Math.sqrt(REACH ** 2 * 0.97 - side * side);
    const shoulder = [lerp(0.02, -0.05, t), lerp(wrist[1] - low, BAR_U - 0.17, t)];
    const lean = lerp(0, o.leanTop ?? deg(-10), t);
    const hip = sub(shoulder, mul(trunkUp(lean), LEN.trunk));
    const leg = { thigh: deg(14) + deg(10) * t, shin: deg(30) + deg(14) * t, foot: deg(35), width: 0.02, kneeOut: 0.03, toes: deg(4) };
    const fwd = dot(sub(wrist, shoulder), trunkFront(lean));
    const up = dot(sub(wrist, shoulder), trunkUp(lean));
    const a = { wrist: trunkPoint(shoulder, lean, fwd, up), side, pole: o.elbow, poleIn: "trunk", thumb: o.thumb ?? OVERHAND };
    return {
      lean, hip, legs: [leg, leg], arms: [a, a], gear: [],
      props: [{ center: [0.02, BAR_U + 0.005], size: [0.034, 0.034], width: 1.5 }],
    };
  };
}

// ---- Rows: the hands start reaching out and pull in toward the trunk
// (depth 1 is the hands in). Each says where the body is and what the
// hands hold.

// A pulling arm in the trunk's frame (fwd, up, side), from reaching (depth 0)
// to pulled in (depth 1), the elbow driving back past the ribs.
function rowArm(shoulder, lean, o, d) {
  const k = ease(d);
  const at = i => lerp(o.reach[i], o.pulled[i], k);
  const pole = [0, 1, 2].map(i => lerp(o.elbowReach?.[i] ?? o.elbow[i], o.elbow[i], k));
  return { wrist: trunkPoint(shoulder, lean, at(0), at(1)), side: at(2), pole, poleIn: "trunk" };
}

// Bent over: a hinge held still, the arms hanging, then rowing to the ribs.
function bentRow(o) {
  return d => {
    const leg = { thigh: o.thigh, shin: o.shin, foot: 0, ...(o.stance ?? HIP_STANCE) };
    const hip = hipFromAnkle([0, LEN.ankle], leg);
    const lean = o.trunk;
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    // Hanging straight down: the same hand in the trunk's frame.
    const hang = sub(add(shoulder, [0.02, -REACH * 0.96]), shoulder);
    const reach = [dot(hang, trunkFront(lean)), dot(hang, trunkUp(lean)), o.side];
    const a = { ...rowArm(shoulder, lean, { reach, pulled: o.pulled, elbow: o.elbow, elbowReach: [-0.2, -1, 0.2] }, d), thumb: OVERHAND };
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: [{ kind: o.gear, at: "hands" }], props: [] };
  };
}

// One-arm dumbbell row: the far knee and hand on a bench, the near foot on
// the floor, the near arm rowing. The bench sits under the far side (x).
function benchRow() {
  const BENCH_TOP = 0.39;
  const hip = [0, 0.86];
  const lean = deg(80);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const near = legTo(hip, [0.1, LEN.ankle], 0, { width: 0.06, kneeOut: 0.1, toes: deg(8) });
  // Kneeling: thigh straight down, shin flat along the bench, toes back.
  const far = { thigh: deg(4), shin: deg(88), foot: deg(150), width: 0.12, kneeOut: 0, toes: 0 };
  const brace = { wrist: [shoulder[0] + 0.03, BENCH_TOP + 0.055], side: 0.05 };
  const hang = [0.03, -REACH * 0.96];
  const reach = [dot(hang, trunkFront(lean)), dot(hang, trunkUp(lean)), 0.04];
  return d => {
    const a = rowArm(shoulder, lean, { reach, pulled: [0.07, -0.33, 0.06], elbow: [-1, -0.35, 0.15], elbowReach: [-0.2, -1, 0.15] }, d);
    // Palm in, the thumb pointing the way you face.
    a.thumb = [Math.cos(lean), Math.sin(lean), 0];
    return {
      lean, hip, legs: [near, far], arms: [a, brace],
      gear: [{ kind: "dumbbell", at: "near", along: "forward" }],
      props: [{ center: [0.12, BENCH_TOP / 2], size: [1.15, BENCH_TOP], width: 0.3, x: -0.2 }],
    };
  };
}

// Inverted row: heels on the floor, the body straight like a plank facing
// up, hands on a low bar. The body turns about the heels as the chest
// rises to the bar.
function invertedRow() {
  const foot = deg(-62);
  const ankle = [0, ankleUp(foot)];
  const body = LEN.shin + LEN.thigh + LEN.trunk;
  const shoulderAt = a => add(ankle, mul([-Math.cos(a), Math.sin(a)], body));
  const frontAt = a => [Math.sin(a), Math.cos(a)];
  const side = 0.14;
  // At the bottom the arms hang straight up from the shoulders to the bar
  // (allowing for the hands out wide); at the top the bar is just over the chest.
  const BOTTOM = deg(14);
  const want = Math.sqrt((REACH * 0.97) ** 2 - side * side);
  const bar = add(shoulderAt(BOTTOM), mul(frontAt(BOTTOM), want));
  let lo = BOTTOM;
  let hi = deg(45);
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (len(sub(bar, shoulderAt(mid))) > 0.17) lo = mid;
    else hi = mid;
  }
  const TOP = (lo + hi) / 2;
  return d => {
    const a = lerp(BOTTOM, TOP, ease(d));
    const lean = Math.atan2(-Math.cos(a), Math.sin(a));
    const hip = add(ankle, mul([-Math.cos(a), Math.sin(a)], LEN.shin + LEN.thigh));
    const leg = legTo(hip, ankle, foot, { width: 0.03, kneeOut: 0.03, toes: deg(4) });
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const to = sub(bar, shoulder);
    const arm = { wrist: trunkPoint(shoulder, lean, dot(to, trunkFront(lean)), dot(to, trunkUp(lean))), side, pole: [-1, -0.5, 0.9], poleIn: "trunk", thumb: OVERHAND };
    return {
      lean, hip, legs: [leg, leg], arms: [arm, arm], gear: [],
      // The bar, and the rack's uprights out past the hands.
      props: [
        { center: [bar[0], bar[1] + 0.045], size: [0.034, 0.034], width: 1.5 },
        ...[-0.7, 0.7].map(x => ({ center: [bar[0], (bar[1] + 0.1) / 2], size: [0.05, bar[1] + 0.1], width: 0.05, x })),
      ],
    };
  };
}

// Sitting with the legs out in front: on a cable-row seat with the feet on
// its plate, or on the floor with a band around the feet. A cable (or the
// band) runs from its anchor to the hands.
function seatedRow(o) {
  const hip = o.hip;
  const leg = legTo(hip, o.ankle, o.foot, { width: 0.07, kneeOut: 0.08, toes: deg(4) });
  const soleDown = turn([0, -1], o.foot);
  const toes = turn([1, 0], o.foot);
  const props = [];
  let anchor = o.anchor;
  if (o.machine) {
    // Seat, a foot plate tipped back to meet the soles, and the cable stack.
    props.push({ center: [0.02, (hip[1] - 0.1) / 2], size: [0.5, hip[1] - 0.1], width: 0.34 });
    props.push({ center: add(add(o.ankle, mul(soleDown, 0.085)), mul(toes, 0.05)), size: [0.05, 0.36], width: 0.42, tilt: Math.PI / 2 + o.foot });
    props.push({ center: [o.anchor[0] + 0.16, 0.85], size: [0.22, 1.7], width: 0.5 });
  } else {
    // The band loops round the balls of the feet.
    anchor = add(add(o.ankle, mul(soleDown, 0.065)), mul(toes, 0.11));
  }
  return d => {
    const lean = o.lean + o.leanBy * ease(d);
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    // A V-handle (or the band's ends) held palms in, thumbs up.
    const a = { ...rowArm(shoulder, lean, o.arm, d), thumb: [0, 1, 0] };
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: [{ kind: "cable", at: "hands", from: anchor }], props };
  };
}

// ---- Arm swings: the arm turns from one direction to another, nearly
// straight (raises, flys, pull-aparts) or bent at the elbow only (curls).
// Directions are in the trunk's frame: (fwd, up, side).

const unit = v => {
  const l = Math.hypot(...v) || 1;
  return v.map(c => c / l);
};
// Turn evenly from unit a to unit b (t from 0 to 1).
function slerp3(a, b, t) {
  const [ua, ub] = [unit(a), unit(b)];
  const cos = Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2]));
  const ang = Math.acos(cos);
  if (ang < 1e-4) return ua;
  const sa = Math.sin(ang);
  const [ka, kb] = [Math.sin((1 - t) * ang) / sa, Math.sin(t * ang) / sa];
  return ua.map((c, i) => c * ka + ub[i] * kb);
}
const lerp3 = (a, b, t) => a.map((c, i) => lerp(c, b[i], t));

// One arm swinging from o.from (depth 0) to o.to (depth 1), o.reach of the
// way to straight. pole and thumb ease between their two ends too.
function swingArm(shoulder, lean, o, d) {
  const k = ease(d);
  const dir = slerp3(o.from, o.to, k);
  const L = REACH * (o.reach ?? 0.94);
  const pole = o.poleTo ? lerp3(o.pole, o.poleTo, k) : o.pole;
  const arm = { wrist: trunkPoint(shoulder, lean, dir[0] * L, dir[1] * L), side: dir[2] * L, pole, poleIn: "trunk" };
  if (o.thumb) arm.thumb = o.thumbTo ? unit(lerp3(o.thumb, o.thumbTo, k)) : o.thumb;
  return arm;
}

// Standing tall (lean forward by `lean`), both arms swinging.
function standSwing(o) {
  return d => {
    const leg = { thigh: o.knees ?? 0, shin: o.knees ?? 0, foot: 0, width: 0.06, kneeOut: 0.05, toes: deg(6) };
    const hip = hipFromAnkle([0, LEN.ankle], leg);
    const lean = o.lean ?? 0;
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const a = swingArm(shoulder, lean, o, d);
    const arms = [a, o.farArm ? o.farArm(shoulder, lean) : a];
    return { lean, hip, legs: [leg, leg], arms, gear: o.gear ? o.gear() : [], props: o.props ?? [] };
  };
}

// On a base from BASES (a bench, a seat, standing), both arms swinging.
function baseSwing(o) {
  return d => {
    const base = BASES[o.base](o.baseOptions);
    const lean = base.lean + (o.leanBy ?? 0);
    const shoulder = add(base.hip, mul(trunkUp(lean), LEN.trunk));
    const a = swingArm(shoulder, lean, o, d);
    return { lean, hip: base.hip, legs: base.legs, arms: [a, a], gear: o.gear ? o.gear() : [], props: [...base.props, ...(o.props ?? [])] };
  };
}

// The far hand resting on the hip, out of the way of a one-arm move.
const handOnHip = (shoulder, lean) => ({ wrist: trunkPoint(shoulder, lean, 0.02, -0.4), side: 0.13, pole: [-0.6, -0.1, 1], poleIn: "trunk" });

// Under each foot to each hand: a band held in both hands, stood on.
const bandsUnderFeet = () => [
  { kind: "bandline", at: "near", from: [0.05, 0.012], x: 0.1 },
  { kind: "bandline", at: "far", from: [0.05, 0.012], x: -0.1 },
];

// Bent over to `trunk` with the knees soft, both arms swinging (rear delt fly).
function bentSwing(o) {
  return d => {
    const leg = { thigh: o.thigh, shin: o.shin, foot: 0, ...HIP_STANCE };
    const hip = hipFromAnkle([0, LEN.ankle], leg);
    const lean = o.trunk;
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    // Hanging straight down, then out to the sides: both in the trunk's frame.
    const down = [Math.sin(lean), -Math.cos(lean), 0.12];
    const up = [-Math.sin(lean), Math.cos(lean), 0];
    const a = swingArm(shoulder, lean, { ...o.arm, from: down, pole: [up[0] - 0.4, up[1], 0.4] }, d);
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: [{ kind: "dumbbells", at: "hands" }], props: [] };
  };
}

// Lying face down on the floor, arms overhead in a Y (thumbs up), lifting.
function proneY() {
  const hip = [0, 0.125];
  const lean = deg(88);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const foot = deg(150);
  const leg = legTo(hip, [-0.818, 0.1], foot, { width: 0.05, kneeOut: 0, toes: deg(4) });
  return d => {
    // fwd here points at the floor; up runs past the head.
    const a = swingArm(shoulder, lean, { from: [0.15, 0.86, 0.5], to: [-0.3, 0.86, 0.5], reach: 0.97, pole: [1, -0.2, 0.6], thumb: [-1, 0, 0] }, d);
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: [], props: [] };
  };
}

// Curls: the upper arm hangs by the side and stays there; the forearm turns
// up about the elbow from nearly straight (depth 0) to the top (depth 1).
// grip: "under" (palms up, thumbs out), "hammer" (thumbs ahead of the fist)
// or "over" (thumbs in, as on a pushdown bar).
function curl(o) {
  return d => {
    const leg = { thigh: 0, shin: 0, foot: 0, width: 0.06, kneeOut: 0.05, toes: deg(6) };
    const hip = hipFromAnkle([0, LEN.ankle], leg);
    const lean = o.lean ?? deg(2);
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const th = lerp(o.from ?? deg(10), o.to ?? deg(138), ease(d));
    const elbowFwd = o.elbowFwd ?? 0.03;
    const elbowUp = -Math.sqrt(LEN.upper ** 2 - elbowFwd ** 2);
    const fwd = elbowFwd + LEN.fore * Math.sin(th);
    const up = elbowUp - LEN.fore * Math.cos(th);
    const thumb = o.grip === "hammer" ? [Math.cos(th), Math.sin(th), 0] : o.grip === "over" ? [0, 0, -1] : [0, 0, 1];
    const a = { wrist: trunkPoint(shoulder, lean, fwd, up), side: o.side ?? 0.07, pole: [-1, -1, 0.05], poleIn: "trunk", thumb };
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: o.gear(), props: o.props ?? [] };
  };
}

// Towel curl: sitting on a chair, a towel looped under the near foot and
// an end in each hand. The hands curl up and the foot comes with them,
// pushing down against the towel all the way.
function towelCurl() {
  const base = BASES.seat();
  const lean = deg(6);
  const shoulder = add(base.hip, mul(trunkUp(lean), LEN.trunk));
  const stance = { width: 0.07, kneeOut: 0.1, toes: deg(6) };
  return d => {
    const k = ease(d);
    const th = lerp(deg(40), deg(128), k);
    const elbowFwd = 0.04;
    const elbowUp = -Math.sqrt(LEN.upper ** 2 - elbowFwd ** 2);
    const a = {
      wrist: trunkPoint(shoulder, lean, elbowFwd + LEN.fore * Math.sin(th), elbowUp - LEN.fore * Math.cos(th)),
      side: 0.02, pole: [-1, -1, 0.1], poleIn: "trunk", thumb: [Math.cos(th), Math.sin(th), 0],
    };
    // The foot rises off the floor and draws in toward the chair.
    const foot = lerp(0, deg(-12), k);
    const near = legTo(base.hip, [lerp(0.43, 0.33, k), lerp(LEN.ankle, 0.34, k)], foot, stance);
    const sole = legFrom(base.hip, near);
    // The loop sits under the middle of the foot.
    const loop = add(mul(add(sole.heel, sole.toe), 0.5), [0, -0.01]);
    const x = 0.085 + stance.width;
    return {
      lean, hip: base.hip, legs: [near, base.legs[1]], arms: [a, a], props: base.props,
      gear: [{ kind: "towel", at: "near", from: loop, x }, { kind: "towel", at: "far", from: loop, x }],
    };
  };
}

// Triceps extensions: the upper arm holds still, pointing along `upper`
// (trunk frame: fwd, up, side), while the forearm swings about the elbow
// from bent (`from`, the angle off the upper arm's line, at depth 0) to
// nearly straight (`to`, depth 1). It bends toward `bend`. `side` keeps the
// hands that far out from the shoulders (below 0 is in toward the middle).
function extension(o) {
  return d => {
    const base = BASES[o.base](o.baseOptions);
    const lean = base.lean + (o.leanBy ?? 0);
    const shoulder = add(base.hip, mul(trunkUp(lean), LEN.trunk));
    const e = unit(o.upper);
    const b0 = o.bend;
    const k = b0[0] * e[0] + b0[1] * e[1] + b0[2] * e[2];
    const b = unit(b0.map((c, i) => c - e[i] * k));
    const th = lerp(o.from, o.to, ease(d));
    const f = e.map((c, i) => c * Math.cos(th) + b[i] * Math.sin(th));
    const w = e.map((c, i) => c * LEN.upper + f[i] * LEN.fore);
    // Both hands on one weight: they stay `side` out (in) all the way.
    if (o.side != null) w[2] = o.side;
    // Point the elbow at where the upper arm puts it: its offset from the
    // shoulder→wrist line.
    const wl = unit(w);
    const along = e[0] * wl[0] + e[1] * wl[1] + e[2] * wl[2];
    const arm = { wrist: trunkPoint(shoulder, lean, w[0], w[1]), side: w[2], pole: e.map((c, i) => c - wl[i] * along), poleIn: "trunk" };
    // A gripped handle: the thumb points the way the forearm turns as it bends.
    if (o.grip) arm.thumb = b.map((c, i) => c * Math.cos(th) - e[i] * Math.sin(th));
    return { lean, hip: base.hip, legs: base.legs, arms: [arm, arm], gear: o.gear(), props: [...base.props, ...(o.props ?? [])] };
  };
}

// Shrugs: standing, arms hanging, the shoulders lifting toward the ears.
const SHRUG = 0.05;
function shrug(o) {
  return d => {
    const leg = { thigh: deg(4), shin: deg(4), foot: 0, width: 0.05, kneeOut: 0.05, toes: deg(6) };
    const hip = hipFromAnkle([0, LEN.ankle], leg);
    const lean = deg(3);
    const lift = SHRUG * ease(d);
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk + lift));
    let a;
    if (o.gear === "barbell") {
      a = { ...armsDownLegs(shoulder, legFrom(hip, leg), 0.08), pole: [-1, -0.2, 0.3], poleIn: "trunk", thumb: [0, 0, -1] };
    } else {
      a = { ...straightArm(shoulder, deg(2), 0.1), pole: [-1, -0.1, 0.3], poleIn: "trunk", thumb: [1, 0, 0] };
    }
    return { lean, hip, legs: [leg, leg], arms: [a, a], shrug: lift, gear: [{ kind: o.gear, at: "hands" }], props: [] };
  };
}

// Farmer's carry: walking tall with a weight in each hand. rep.at runs
// through one step and rep.stride says which leg swings (0 near, 1 far).
// Like the walking lunge, the view travels along and `travel` says how far.
// Two steps make two marks on the floor, so the marks never jump.
const CARRY_STEP = (2 * WALK_REACH) / 3;
function carry() {
  const stance = { width: 0.07, kneeOut: 0.04, toes: deg(6) };
  const s = CARRY_STEP / 2;
  const ROLL = deg(32);
  // A foot on its toes, the toes at f.
  const onToes = (f, roll) => {
    const ankle = sub([f + LEN.toe[0], 0], turn(LEN.toe, roll));
    return [ankle[0], Math.max(ankle[1], ankleUp(roll))];
  };
  return (depth, rep = {}) => {
    const t = rep.at ?? depth * 0.5;
    const swing = rep.stride ?? 0;
    // The planted foot rolls from under the front of the hips to behind
    // them, rising onto its toes at the end; the other swings through from
    // there to land flat in front.
    const roll = ROLL * ease(Math.max(0, (t - 0.6) / 0.4));
    const planted = onToes(lerp(s, -s, t), roll);
    const start = onToes(-s, ROLL);
    const u = ease(t);
    const swingFoot = lerp(ROLL, 0, ease(Math.min(1, t * 1.25)));
    const swung = [lerp(start[0], s, u), Math.max(lerp(start[1], LEN.ankle, u), ankleUp(swingFoot)) + 0.07 * Math.sin(Math.PI * t)];
    const hip = [0.02, 0.84 + 0.015 * Math.sin(Math.PI * t)];
    const legs = [];
    legs[1 - swing] = legTo(hip, planted, roll, stance);
    legs[swing] = legTo(hip, swung, swingFoot, stance);
    const lean = deg(2);
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const a = { ...straightArm(shoulder, deg(3), 0.11), pole: [-1, -0.1, 0.3], poleIn: "trunk", thumb: [1, 0, 0] };
    return { lean, hip, legs, arms: [a, a], gear: [{ kind: "dumbbells", at: "hands" }], props: [], travel: CARRY_STEP * (swing + t) };
  };
}
POSE_SAMPLES.farmerCarry = [0, 0.25, 0.5, 0.75, 0.95].flatMap(at => [0, 1].map(stride => ({ at, stride, depth: 0 })));

// One-arm kettlebell row: feet staggered, the far hand on the front (far)
// knee, the near arm rowing the bell to the hip.
function kbRow() {
  const hip = [0, 0.8];
  const lean = deg(58);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const stance = { width: 0.08, kneeOut: 0.08, toes: deg(8) };
  const back = legTo(hip, [-0.3, LEN.ankle], 0, stance);
  const front = legTo(hip, [0.34, LEN.ankle], 0, stance);
  const knee = legFrom(hip, front).knee;
  const brace = { wrist: [knee[0] + 0.03, knee[1] + 0.07], side: 0.04, pole: [-1, -0.2, 0.3], poleIn: "trunk" };
  const hang = [0.04, -REACH * 0.96];
  const reach = [dot(hang, trunkFront(lean)), dot(hang, trunkUp(lean)), 0.05];
  return d => {
    const a = rowArm(shoulder, lean, { reach, pulled: [0.06, -0.36, 0.08], elbow: [-1, -0.3, 0.15], elbowReach: [-0.2, -1, 0.15] }, d);
    a.thumb = [1, 0, 0];
    return { lean, hip, legs: [back, front], arms: [a, brace], gear: [{ kind: "kettlebell", at: "near" }], props: [] };
  };
}

// Chest-supported machine row: sitting tall, chest on a pad, pulling two
// levers back from out in front.
function machineRow() {
  const base = BASES.seat({ pad: false });
  const lean = deg(8);
  const shoulder = add(base.hip, mul(trunkUp(lean), LEN.trunk));
  const pad = trunkPoint(shoulder, lean, 0.17, -0.17);
  const props = [...base.props, { center: pad, size: [0.08, 0.42], width: 0.36, tilt: lean }, { center: [0.86, 0.8], size: [0.1, 1.6], width: 0.14 }];
  return d => {
    const a = rowArm(shoulder, lean, { reach: [REACH * 0.94, -0.06, 0.12], pulled: [0.04, -0.2, 0.18], elbow: [-1, -0.25, 0.45], elbowReach: [-0.2, -1, 0.4] }, d);
    a.thumb = [0, 1, 0];
    return { lean, hip: base.hip, legs: base.legs, arms: [a, a], gear: [{ kind: "lever", at: "hands", pivot: [0.86, 1.5] }], props };
  };
}

// Dips: hands fixed on parallel bars beside the hips, the body lowering
// between them and leaning forward, knees bent and feet behind.
const DIP_BAR = 1.25;
function dips() {
  const wrist = [0, DIP_BAR + 0.03];
  const side = 0.09;
  const high = Math.sqrt((REACH * 0.97) ** 2 - side * side);
  return d => {
    const t = ease(d);
    const shoulder = [lerp(-0.02, 0.07, t), lerp(wrist[1] + high, wrist[1] + 0.05, t)];
    const lean = lerp(deg(8), deg(26), t);
    const hip = sub(shoulder, mul(trunkUp(lean), LEN.trunk));
    const leg = { thigh: deg(12) + deg(8) * t, shin: deg(78), foot: deg(40), width: 0.03, kneeOut: 0.03, toes: deg(4) };
    const to = sub(wrist, shoulder);
    const a = { wrist: trunkPoint(shoulder, lean, dot(to, trunkFront(lean)), dot(to, trunkUp(lean))), side, pole: [-1, 0.1, 0.25], poleIn: "trunk", thumb: [1, 0, 0] };
    return {
      lean, hip, legs: [leg, leg], arms: [a, a], gear: [],
      // Two bars along the way you face, each on a post at either end.
      props: [-1, 1].flatMap(k => [
        { center: [0.02, DIP_BAR], size: [0.6, 0.04], width: 0.04, x: k * 0.29 },
        ...[-0.26, 0.3].map(f => ({ center: [f, DIP_BAR / 2], size: [0.04, DIP_BAR], width: 0.04, x: k * 0.29 })),
      ]),
    };
  };
}

// Bench dip: hands on the edge of a bench behind you, feet out in front
// on the floor, knees bent. The hands stay put while the body lowers, the
// elbows pointing back. Fingers curl over the edge, the wrist bent back.
const DIP_BENCH = 0.45;
function benchDip() {
  const wrist = [-0.05, DIP_BENCH + 0.035];
  const stance = { width: 0.07, kneeOut: 0.08, toes: deg(6) };
  const ankle = [0.68, LEN.ankle];
  return d => {
    const t = ease(d);
    const shoulder = add(wrist, [lerp(0.12, 0.2, t), lerp(Math.sqrt((REACH * 0.97) ** 2 - 0.12 ** 2), 0.27, t)]);
    const lean = lerp(deg(2), deg(10), t);
    const hip = sub(shoulder, mul(trunkUp(lean), LEN.trunk));
    const leg = legTo(hip, ankle, 0, stance);
    const to = sub(wrist, shoulder);
    const a = {
      wrist: trunkPoint(shoulder, lean, dot(to, trunkFront(lean)), dot(to, trunkUp(lean))), side: 0.01,
      pole: [-1, 0.1, 0.15], poleIn: "trunk", thumb: OVERHAND, wristBend: deg(-70),
    };
    return {
      lean, hip, legs: [leg, leg], arms: [a, a], gear: [],
      props: [{ center: [wrist[0] - 0.17, DIP_BENCH / 2], size: [0.4, DIP_BENCH], width: 1.0 }],
    };
  };
}

// Wrist curl: sitting on a bench, leaning forward, forearms along the
// thighs and palms up, a dumbbell in each hand. Only the wrists move, from
// hanging down past the knees (depth 0) to curled up (depth 1).
function wristCurl() {
  const hip = [0, 0.5];
  const stance = { width: 0.07, kneeOut: 0.06, toes: deg(6) };
  const leg = legTo(hip, [0.36, LEN.ankle], 0, stance);
  const { knee } = legFrom(hip, leg);
  // The forearm lies on top of the thigh, the wrist just past the knee.
  const along = norm(sub(knee, hip));
  const lift = [-along[1] * 0.075, along[0] * 0.075];
  const wrist = add(add(knee, mul(along, 0.1)), lift);
  const elbow = sub(wrist, mul(along, LEN.fore));
  // Lean until the shoulder is an upper arm's length from the elbow.
  let lo = 0;
  let hi = deg(80);
  const gap = l => len(sub(add(hip, mul(trunkUp(l), LEN.trunk)), elbow));
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (gap(mid) > LEN.upper) lo = mid;
    else hi = mid;
  }
  const lean = (lo + hi) / 2;
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const pole = sub(elbow, mul(add(shoulder, wrist), 0.5));
  return d => {
    const a = { wrist, side: -0.07, pole: [pole[0], pole[1], 0], thumb: UNDERHAND, wristBend: lerp(deg(55), deg(-45), ease(d)) };
    return {
      lean, hip, legs: [leg, leg], arms: [a, a], gear: [{ kind: "dumbbells", at: "hands" }],
      props: [{ center: [-0.08, 0.22], size: [0.5, 0.44], width: 0.3 }],
    };
  };
}

// Towel wring: standing, elbows bent at the sides, a rolled towel held
// across in front with both fists. The near fist rolls down and the far
// one up (rep.stride 1: the other way round), then back to level.
function towelWring() {
  const leg = { thigh: 0, shin: 0, foot: 0, width: 0.05, kneeOut: 0.05, toes: deg(6) };
  const hip = hipFromAnkle([0, LEN.ankle], leg);
  const lean = deg(2);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const th = deg(84);
  const elbowFwd = 0.06;
  const elbowUp = -Math.sqrt(LEN.upper ** 2 - elbowFwd ** 2);
  const wrist = trunkPoint(shoulder, lean, elbowFwd + LEN.fore * Math.sin(th), elbowUp - LEN.fore * Math.cos(th));
  return (d, rep = {}) => {
    const way = rep.stride ? -1 : 1;
    const bend = deg(60) * ease(d) * way;
    const roll = 0.7 * ease(d) * way;
    const arm = k => ({ wrist, side: -0.035, pole: [-1, -1, 0.15], poleIn: "trunk", thumb: [0, k * roll, -1], wristBend: k * bend });
    return { lean, hip, legs: [leg, leg], arms: [arm(1), arm(-1)], gear: [{ kind: "towel", at: "near", between: true }], props: [] };
  };
}

// Superman: face down, arms overhead. The arms, chest and legs lift off
// the floor together (depth 1) and lower; the hips stay down.
function superman() {
  const hip = [0, 0.125];
  const stance = { width: 0.05, kneeOut: 0, toes: deg(4) };
  return d => {
    const t = ease(d);
    const lean = lerp(deg(88), deg(72), t);
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const foot = deg(150);
    // Legs straight, lifting from the hip.
    const up = lerp(deg(-1.8), deg(11), t);
    const leg = legTo(hip, add(hip, mul([-Math.cos(up), Math.sin(up)], (LEN.thigh + LEN.shin) * 0.9995)), foot, stance);
    // Straight overhead, in line with the trunk, lifting a little higher than it.
    const a = swingArm(shoulder, lean, { from: [0.06, 1, 0.3], to: [-0.22, 1, 0.3], reach: 0.985, pole: [-1, -0.2, 0.6] }, d);
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: [], props: [] };
  };
}

// ---- Floor core: lying or sitting on the floor. The trunk is one piece
// from the hips to the head, so a crunch tips it up from the hips (a real
// one curls the upper spine) and `twist` turns it about the spine (3D only;
// + turns the chest toward the near side), for the bicycle crunch and the
// Russian twist.
const CORE_HIP = [0, 0.13];
// Lying flat: the shoulder joint a back's thickness off the floor.
const FLAT = -Math.acos((LEN.backThick - CORE_HIP[1]) / LEN.trunk);
const CORE_STANCE = { width: 0.07, kneeOut: 0.05, toes: deg(4) };
// The 3D model's shoulder joint, out from the spine (bodyRig.js).
const SHOULDER_X = 0.168;

// A leg lying along its own line: the thigh `up` above the floor (pointing
// toward the feet), the knee bent by `bend`, the toes softly pointed.
const liftedLeg = (up, bend = 0) => {
  const thigh = deg(90) + up;
  const shin = -thigh + bend;
  return { thigh, shin, foot: shin + deg(22), ...CORE_STANCE };
};

// An arm whose hand sits at (fwd, up, x) from the shoulder in the trunk's
// frame (x out from that shoulder), with the trunk turned by `twist` and the
// hand carried round the spine by `handTwist`. out: 1 near arm, −1 far.
function twistArm(shoulder, lean, out, at, twist = 0, handTwist = twist, pole = [0, -1, 0.5]) {
  const turnY = (a, x, z) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  const sx = out * SHOULDER_X;
  const [hx, hz] = turnY(handTwist, sx + out * at.x, at.fwd);
  const [qx, qz] = turnY(twist, sx, 0);
  const [px, pz] = turnY(handTwist - twist, out * pole[2], pole[0]);
  return { wrist: trunkPoint(shoulder, lean, hz - qz, at.up), side: out * (hx - qx), pole: [pz, pole[1], out * px], poleIn: "trunk" };
}

// Fingertips by the ears, elbows out to the sides.
const handsByEars = (shoulder, lean, twist = 0) =>
  [1, -1].map(out => twistArm(shoulder, lean, out, { fwd: -0.01, up: 0.13, x: -0.075 }, twist, twist, [0.15, 0.1, 1]));

// Crunch: lying, knees bent, feet flat; the shoulders curl up off the floor
// (depth 1) and lower.
function crunch() {
  const hip = CORE_HIP;
  const leg = legTo(hip, [0.48, LEN.ankle], 0, CORE_STANCE);
  return d => {
    const lean = lerp(FLAT, deg(-60), ease(d));
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    return { lean, hip, legs: [leg, leg], arms: handsByEars(shoulder, lean), gear: [], props: [] };
  };
}

// Dead bug: lying, arms up at the ceiling, knees bent over the hips. One
// arm reaches back past the head while the other side's leg straightens
// toward the floor (depth 1), then they come back; rep.stride swaps sides
// (0: near arm, far leg).
function deadBug() {
  const hip = CORE_HIP;
  const lean = FLAT;
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const tabletop = liftedLeg(deg(90), deg(90));
  const long = liftedLeg(deg(5), deg(1));
  const legAt = t => {
    const thigh = lerp(tabletop.thigh, long.thigh, t);
    const shin = lerp(tabletop.shin, long.shin, t);
    return { thigh, shin, foot: shin + deg(22), ...CORE_STANCE };
  };
  const armAt = t => swingArm(shoulder, lean, { from: [1, 0.02, 0.02], to: [0.16, 1, 0.04], reach: 0.97, pole: [0, -1, 0.3], poleTo: [-1, -0.1, 0.4] }, t);
  return (d, rep = {}) => {
    const reach = rep.stride ? 1 : 0;
    const legs = [legAt(reach === 1 ? d : 0), legAt(reach === 0 ? d : 0)];
    const arms = [armAt(reach === 0 ? d : 0), armAt(reach === 1 ? d : 0)];
    return { lean, hip, legs, arms, gear: [], props: [] };
  };
}

// Lying leg raise: hands flat under the hips, legs straight. Depth 0 is
// legs pointing at the ceiling, depth 1 lowered to just off the floor,
// where the abs work hardest to hold the back down.
function legRaise() {
  const hip = CORE_HIP;
  const lean = FLAT;
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const a = { wrist: [shoulder[0] + REACH * 0.93, 0.045], side: 0.01 };
  return d => {
    const leg = liftedLeg(lerp(deg(86), deg(6), ease(d)), deg(2));
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: [], props: [] };
  };
}

// Bicycle crunch: shoulders held off the floor, hands by the ears. One knee
// pulls in as the other leg straightens out low, and the chest turns to
// bring the opposite elbow to the bent knee (depth 1); rep.stride swaps
// sides (0: near knee in).
function bicycleCrunch() {
  const hip = CORE_HIP;
  const tuck = liftedLeg(deg(112), deg(132));
  const out = liftedLeg(deg(28), deg(4));
  const mid = { thigh: (tuck.thigh + out.thigh) / 2, shin: (tuck.shin + out.shin) / 2 };
  const legAt = (to, t) => {
    const thigh = lerp(mid.thigh, to.thigh, t);
    const shin = lerp(mid.shin, to.shin, t);
    return { thigh, shin, foot: shin + deg(22), ...CORE_STANCE };
  };
  return (d, rep = {}) => {
    const t = ease(d);
    const way = rep.stride ? -1 : 1;
    const lean = lerp(deg(-64), deg(-56), t);
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const twist = way * deg(34) * t;
    const legs = way > 0 ? [legAt(tuck, t), legAt(out, t)] : [legAt(out, t), legAt(tuck, t)];
    return { lean, hip, twist, legs, arms: handsByEars(shoulder, lean, twist), gear: [], props: [] };
  };
}

// Russian twist: sitting back with knees bent and heels down, hands together
// in front. The chest turns to one side, the hands sweeping further round to
// beside the hip (depth 1), and back; rep.stride turns the other way.
function russianTwist() {
  const hip = [0, 0.14];
  const lean = deg(-40);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const leg = legTo(hip, [0.52, LEN.ankle], deg(-8), CORE_STANCE);
  return (d, rep = {}) => {
    const t = ease(d);
    const way = rep.stride ? -1 : 1;
    const twist = way * deg(30) * t;
    const hands = way * deg(68) * t;
    const arms = [1, -1].map(o => twistArm(shoulder, lean, o, { fwd: 0.28, up: -0.34, x: -0.15 }, twist, hands, [-0.2, -1, 0.7]));
    return { lean, hip, twist, legs: [leg, leg], arms, gear: [], props: [] };
  };
}

// ---- Hanging and standing core.

// Hanging knee raise: hanging from the bar with straight arms; the knees
// pull up past the hips (depth 1) and lower. The pelvis curls up, so the
// trunk tips back a little and the hips come forward under the bar.
function hangingKneeRaise() {
  const wrist = [0.02, BAR_U - 0.05];
  const side = 0.12;
  const low = Math.sqrt(REACH ** 2 * 0.97 - side * side);
  const shoulder = [0.02, wrist[1] - low];
  const a = { wrist, side, pole: [0, -0.6, 1], poleIn: "trunk", thumb: OVERHAND };
  const stance = { width: 0.02, kneeOut: 0.03, toes: deg(4) };
  return d => {
    const t = ease(d);
    const lean = lerp(0, deg(-14), t);
    const hip = sub(shoulder, mul(trunkUp(lean), LEN.trunk));
    const thigh = lerp(deg(6), deg(104), t);
    const shin = lerp(deg(10), deg(14), t);
    const leg = { thigh, shin, foot: shin + deg(30), ...stance };
    const fwd = dot(sub(wrist, shoulder), trunkFront(lean));
    const up = dot(sub(wrist, shoulder), trunkUp(lean));
    const arm = { ...a, wrist: trunkPoint(shoulder, lean, fwd, up) };
    return {
      lean, hip, legs: [leg, leg], arms: [arm, arm], gear: [],
      props: [{ center: [0.02, BAR_U + 0.005], size: [0.034, 0.034], width: 1.5 }],
    };
  };
}

// Cable crunch: kneeling under a high pulley, a rope held by the head. The
// hips stay put while the chest curls down toward the knees (depth 1).
const KNEEL = { width: 0.07, kneeOut: 0.05, toes: deg(4) };
const kneelingLeg = thigh => ({ thigh, shin: deg(90), foot: deg(168), ...KNEEL });
function cableCrunch() {
  const knee = [0, 0.065];
  const leg = kneelingLeg(deg(14));
  const hip = sub(knee, mul(thighDir(leg.thigh), LEN.thigh));
  const pulley = [0.86, 2.0];
  return d => {
    const lean = lerp(deg(22), deg(84), ease(d));
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const arm = { wrist: trunkPoint(shoulder, lean, 0.07, 0.12), side: -0.1, pole: [1, -0.35, 0.5], poleIn: "trunk", thumb: [-1, 0, 0] };
    return {
      lean, hip, legs: [leg, leg], arms: [arm, arm],
      gear: [{ kind: "cable", at: "hands", from: pulley }],
      props: [{ center: [1.0, 1.05], size: [0.22, 2.1], width: 0.5 }],
    };
  };
}

// Side plank. The pose is built lying on the back (the near forearm out to
// the side, the far arm out the other way) and `roll` tells the 3D rig to
// roll it onto the near side and tip it up until the near elbow and the
// feet both rest on the floor; the far arm then points at the ceiling.
// Side on, the 2D drawing can't show a body turned to face it, so it draws
// sidePlank2d: the same straight line from the feet to the shoulder, the
// near forearm on the floor under the shoulder, the far arm up.
function sidePlank() {
  const hip = [0, 0.3];
  const lean = deg(-90);
  const leg = { thigh: deg(90), shin: deg(-90), foot: deg(-80), width: -0.035, kneeOut: 0, toes: 0 };
  return () => {
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const arms = [
      { wrist: trunkPoint(shoulder, lean, LEN.fore * 0.98, 0), side: LEN.upper, pole: [0, 0, 1], poleIn: "trunk" },
      { wrist: shoulder, side: REACH * 0.97, pole: [0, -1, 0], poleIn: "trunk" },
    ];
    return { lean, hip, legs: [leg, leg], arms, roll: true, gear: [], props: [] };
  };
}
function sidePlank2d() {
  // The feet on their edges, seen flat: the ankle a foot's height up.
  const ankle = [-0.78, LEN.ankle + 0.01];
  const rise = 0.32 - ankle[1];
  const long = LEN.thigh + LEN.shin + LEN.trunk;
  const tilt = Math.asin(rise / long);
  const along = [Math.cos(tilt), Math.sin(tilt)];
  const hip = add(ankle, mul(along, LEN.thigh + LEN.shin));
  const lean = deg(90) - tilt;
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const leg = legTo(hip, ankle, deg(2), { width: 0.02, kneeOut: 0, toes: 0 });
  return () => ({
    lean, hip, legs: [leg, leg],
    arms: [
      { wrist: [shoulder[0] + 0.07, shoulder[1] - LEN.upper + 0.005], side: LEN.fore * 0.96, pole: [0, -1, 0.05] },
      { wrist: [shoulder[0], shoulder[1] + REACH * 0.97], side: 0, pole: [-1, 0, 0] },
    ],
    gear: [], props: [],
  });
}

// Pallof press: standing side on to a band tied at chest height (out past
// the near side), both hands on it at the chest. The hands press straight
// out (depth 1) and come back; the trunk stops the band turning it.
function pallofPress() {
  const leg = { thigh: deg(12), shin: deg(12), foot: 0, width: 0.1, kneeOut: 0.08, toes: deg(8) };
  const hip = hipFromAnkle([0, LEN.ankle], leg);
  const lean = deg(4);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  return d => {
    const k = ease(d);
    const a = {
      wrist: trunkPoint(shoulder, lean, lerp(0.13, REACH * 0.93, k), lerp(-0.2, -0.13, k)),
      side: lerp(-0.13, -0.155, k),
      pole: [lerp(-0.3, 0, k), -1, 0.6], poleIn: "trunk", thumb: [0, 1, 0],
    };
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: [{ kind: "bandline", at: "hands", from: [0.3, 1.3], x: 0.95 }], props: [] };
  };
}

// Kettlebell windmill: feet wide, the bell held straight up in the near
// hand. The hips push back and the trunk tips forward while the chest turns
// toward the bell (depth 1), so the near shoulder rises and the far hand
// slides down toward the floor; the bell arm stays pointing at the ceiling.
function kbWindmill() {
  const stance = { width: 0.17, kneeOut: 0.1, toes: deg(24) };
  return d => {
    const t = ease(d);
    const lean = lerp(deg(4), deg(68), t);
    const twist = lerp(0, deg(46), t);
    // The hips slide back with the legs nearly straight (the near one
    // straighter), the far knee softening.
    const back = lerp(0, -0.13, t);
    // (In 3D the feet are out wide, so the leg's reach takes that too.)
    const hip = [back, LEN.ankle + Math.sqrt((LEN.thigh + LEN.shin - 0.012) ** 2 - back ** 2 - stance.width ** 2)];
    const legs = [legTo(hip, [0, LEN.ankle], 0, stance), legTo(hip, [lerp(0, 0.06, t), LEN.ankle], 0, { ...stance, kneeOut: 0.3 })];
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    const bell = { wrist: [shoulder[0], shoulder[1] + REACH * 0.97], side: 0, pole: [-1, 0, 0.2], thumb: [0, 0, -1] };
    const free = { wrist: [shoulder[0] + 0.02, shoulder[1] - REACH * 0.95], side: 0.02, pole: [-1, 0, 0.2] };
    return { lean, hip, twist, legs, arms: [bell, free], gear: [{ kind: "kettlebell", at: "near" }], props: [] };
  };
}

// ---- Back and hamstrings.

// Bird dog: on hands and knees, hands under the shoulders and knees under
// the hips. One arm reaches forward and the other side's leg straightens
// back (depth 1), both to about the height of the back, then they come
// back down; rep.stride swaps sides (0: near arm, far leg). The hips stay
// level. Flat hands: the wrist bent back, fingers forward, palm down.
function birdDog() {
  const knee = [0, 0.065];
  const hip = sub(knee, mul(thighDir(0), LEN.thigh));
  const wristU = 0.05;
  const shoulderU = wristU + REACH * 0.97;
  const lean = deg(90) - Math.asin((shoulderU - hip[1]) / LEN.trunk);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const planted = [shoulder[0] + 0.02, wristU];
  const down = sub(planted, shoulder);
  const [a0, r0] = [Math.atan2(down[0], -down[1]), len(down)];
  const armAt = t => {
    const k = ease(t);
    const a = lerp(a0, deg(96), k);
    const r = lerp(r0, REACH * 0.97, k);
    return {
      wrist: add(shoulder, mul([Math.sin(a), -Math.cos(a)], r)), side: lerp(0, 0.02, k),
      pole: lerp3([-1, 0, 0.3], [0, -1, 0.3], k), thumb: [0, 0, -1], open: true, wristBend: lerp(deg(-88), 0, k),
    };
  };
  const legAt = t => {
    const k = ease(t);
    return { thigh: lerp(0, deg(-93), k), shin: lerp(deg(90), deg(93), k), foot: lerp(deg(168), deg(110), k), ...KNEEL };
  };
  return (d, rep = {}) => {
    const near = rep.stride ? 0 : d;
    const far = rep.stride ? d : 0;
    return { lean, hip, legs: [legAt(far), legAt(near)], arms: [armAt(near), armAt(far)], gear: [], props: [] };
  };
}

// Back extension on a 45° bench: the feet on the plate under a roller, the
// pad across the top of the thighs. The body lowers forward from a straight
// line (depth 0) by bending at the hips, about a right angle, and comes back
// up. Hands by the ears.
const BACK_EXT_LINE = deg(45);
function backExtension() {
  const ankle = [0, 0.2];
  const shin = BACK_EXT_LINE;
  const leg = { thigh: -shin, shin, foot: shin, width: 0.04, kneeOut: 0.02, toes: deg(4) };
  const hip = add(ankle, mul([Math.sin(BACK_EXT_LINE), Math.cos(BACK_EXT_LINE)], LEN.thigh + LEN.shin));
  // Along the leg (toward the hip) and out of its front (down and forward).
  const up = [Math.sin(BACK_EXT_LINE), Math.cos(BACK_EXT_LINE)];
  const front = [Math.cos(BACK_EXT_LINE), -Math.sin(BACK_EXT_LINE)];
  const pad = add(add(hip, mul(up, -0.17)), mul(front, 0.13));
  const plate = add(ankle, mul(up, -0.085));
  const roller = add(add(ankle, mul(up, 0.06)), mul(front, -0.08));
  const props = [
    { center: pad, size: [0.08, 0.34], width: 0.4, tilt: BACK_EXT_LINE },
    { center: plate, size: [0.3, 0.025], width: 0.45, tilt: BACK_EXT_LINE },
    { center: roller, size: [0.07, 0.07], width: 0.4 },
    // The frame: a beam along the floor from the plate to under the pad.
    { center: [(plate[0] + pad[0]) / 2, 0.03], size: [pad[0] - plate[0] + 0.1, 0.06], width: 0.3 },
    { center: [pad[0] + 0.05, (pad[1] - 0.1) / 2], size: [0.06, pad[1] - 0.1], width: 0.3 },
  ];
  return d => {
    const lean = lerp(BACK_EXT_LINE, BACK_EXT_LINE + deg(88), ease(d));
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    return { lean, hip, legs: [leg, leg], arms: handsByEars(shoulder, lean), gear: [], props };
  };
}

// Nordic curl: kneeling tall on a pad, the heels hooked under a roller.
// The body stays straight from the knees to the head and tips forward
// about the knees (depth 1, as far as you can hold it), the hands coming
// down ready to catch, then comes back up.
function nordicCurl() {
  const knee = [0, 0.065];
  const leg0 = kneelingLeg(0);
  const ankle = add(knee, mul(shinDir(leg0.shin), LEN.shin));
  return d => {
    const k = ease(d);
    const tip = lerp(deg(4), deg(64), k);
    const leg = kneelingLeg(-tip);
    const hip = sub(knee, mul(thighDir(leg.thigh), LEN.thigh));
    const lean = tip;
    const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
    // Hands in front of the chest, reaching down toward the floor at the bottom.
    const a = {
      wrist: trunkPoint(shoulder, lean, lerp(0.22, 0.36, k), lerp(-0.12, 0.1, k)), side: lerp(-0.07, -0.02, k),
      pole: [lerp(-0.3, -0.6, k), -1, 0.45], poleIn: "trunk",
    };
    return {
      lean, hip, legs: [leg, leg], arms: [a, a], gear: [],
      props: [
        { center: [ankle[0] + 0.01, ankle[1] + 0.085], size: [0.08, 0.08], width: 0.45 },
        { center: [-0.12, 0.012], size: [0.62, 0.024], width: 0.5 },
      ],
    };
  };
}

// Leg curls: lying face down, the thighs still, the heels curling up toward
// the glutes (depth 1) and lowering. The band curl is on the floor, the
// forearms folded under the chin and a band from a low anchor behind to the
// ankles; the machine curl is on its pad, the hands on its handles, a
// padded roller on the back of the ankles swinging from a pivot beside the
// knees.
function legCurl(o) {
  const hip = [0, o.hipU];
  const lean = deg(88);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const stance = { width: 0.05, kneeOut: 0, toes: deg(4) };
  const rest = legTo(hip, add(hip, [-(LEN.thigh + LEN.shin) * 0.9995, -0.025]), deg(150), stance);
  const knee = add(hip, mul(thighDir(rest.thigh), LEN.thigh));
  return d => {
    const k = ease(d);
    const shin = lerp(rest.shin, o.top, k);
    const leg = { ...rest, shin, foot: shin + lerp(rest.foot - rest.shin, deg(14), k) };
    const ankle = add(knee, mul(shinDir(shin), LEN.shin));
    const spec = { lean, hip, legs: [leg, leg], gear: [], props: [] };
    if (o.machine) {
      // The roller sits on the back of the shins just above the heels.
      const back = [-Math.cos(shin), Math.sin(shin)];
      const pad = add(add(ankle, mul(shinDir(shin), -0.06)), mul(back, 0.075));
      const a = { wrist: trunkPoint(shoulder, lean, 0.22, 0.12), side: 0.06, pole: [0.2, -0.3, 1], poleIn: "trunk", thumb: [0, 0, -1] };
      spec.arms = [a, a];
      spec.gear.push({ kind: "roller", at: pad, pivot: knee, x: 0.2, feet: true });
      const top = hip[1] - 0.125;
      spec.props.push(
        { center: [0.18, top - 0.03], size: [1.0, 0.06], width: 0.36 },
        { center: [0.18, (top - 0.06) / 2], size: [0.12, top - 0.06], width: 0.3 },
        { center: [knee[0], (knee[1] - 0.04) / 2], size: [0.08, knee[1] - 0.04], width: 0.5 },
        // A handle each side of the front of the pad.
        ...[-1, 1].map(x => ({ center: [a.wrist[0], a.wrist[1]], size: [0.035, 0.035], width: 0.04, x: x * 0.24 })),
      );
    } else {
      // Forearms folded under the chin, elbows out.
      const a = { wrist: trunkPoint(shoulder, lean, 0.075, 0.24), side: -0.11, pole: [0.2, 0.25, 1], poleIn: "trunk" };
      spec.arms = [a, a];
      spec.gear.push({ kind: "bandline", at: "ankles", from: [knee[0] - 0.85, 0.1], feet: true });
    }
    return spec;
  };
}

// ---- Leg machines and kickbacks.

// Leg press on a 45° sled: lying back on the seat's sloping pad, the feet
// flat on the sled's plate. The plate runs up and down its rail; the knees
// bend toward the chest (depth 1, about a right angle) and press back out
// short of locking. The hands hold the handles beside the seat.
const SLED = deg(45);
function legPress() {
  const hip = [0, 0.5];
  const lean = deg(-48);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const rail = [Math.sin(SLED), Math.cos(SLED)];
  // The soles face up the rail: the foot is tipped back until "down" for
  // the foot points along it.
  const foot = -(Math.PI - SLED);
  const soleDown = turn([0, -1], foot);
  const toes = turn([1, 0], foot);
  const stance = { width: 0.1, kneeOut: 0.22, toes: deg(10) };
  const ankleAt = s => add(add(hip, [0.06, 0.12]), mul(rail, s));
  const plateAt = s => add(add(ankleAt(s), mul(soleDown, 0.085)), mul(toes, 0.05));
  // The rail under the plate, from below the bottom to past the top.
  const [lo, hi] = [plateAt(0.25), plateAt(0.85)];
  const under = [Math.cos(SLED), -Math.sin(SLED)];
  const railMid = add(mul(add(lo, hi), 0.5), mul(under, 0.2));
  const a = { wrist: trunkPoint(shoulder, lean, 0.1, -0.42), side: 0.15, pole: [-0.2, 0.2, 1], poleIn: "trunk", thumb: [1, 0, 0] };
  const props = [
    // Seat and its sloping back pad.
    { center: [-0.04, (hip[1] - 0.1) / 2], size: [0.42, hip[1] - 0.1], width: 0.46 },
    { center: trunkPoint(hip, lean, -(LEN.backThick + 0.05), 0.3), size: [0.08, 0.68], width: 0.46, tilt: lean },
    // The sled's rail, and the frame from the floor up to it.
    { center: railMid, size: [0.07, 0.95], width: 0.5, tilt: SLED },
    { center: [railMid[0] - 0.1, (railMid[1] - 0.1) / 2], size: [0.08, railMid[1] - 0.1], width: 0.5 },
    // A handle each side of the seat.
    ...[-1, 1].map(x => ({ center: a.wrist, size: [0.035, 0.035], width: 0.04, x: x * 0.33 })),
  ];
  return d => {
    const s = lerp(0.68, 0.45, ease(d));
    const leg = legTo(hip, ankleAt(s), foot, stance);
    return {
      lean, hip, legs: [leg, leg], arms: [a, a], props,
      gear: [{ kind: "sled", at: plateAt(s), tilt: Math.PI / 2 + foot, feet: true }],
    };
  };
}

// Leg extension: sitting tall on the machine, the back on its pad and the
// knees at the seat's edge. A padded roller on the front of the shins,
// just above the ankles, swings up from the pivot beside the knees as the
// legs straighten (depth 1) and comes back down. Hands on the handles.
function legExtension() {
  const hip = [0, 0.56];
  const lean = deg(-8);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const thigh = deg(86);
  const knee = add(hip, mul(thighDir(thigh), LEN.thigh));
  const stance = { width: 0.06, kneeOut: 0.06, toes: deg(4) };
  const a = { wrist: trunkPoint(shoulder, lean, 0.12, -0.42), side: 0.13, pole: [-0.2, 0.2, 1], poleIn: "trunk", thumb: [1, 0, 0] };
  const props = [
    { center: [0.17, hip[1] - 0.125 - 0.03], size: [0.5, 0.06], width: 0.42 },
    { center: [0.17, (hip[1] - 0.185) / 2], size: [0.12, hip[1] - 0.185], width: 0.3 },
    { center: trunkPoint(hip, lean, -(LEN.backThick + 0.05), 0.32), size: [0.08, 0.62], width: 0.42, tilt: lean },
    ...[-1, 1].map(x => ({ center: a.wrist, size: [0.035, 0.035], width: 0.04, x: x * 0.3 })),
  ];
  return d => {
    const shin = lerp(deg(8), deg(-82), ease(d));
    const leg = { thigh, shin, foot: shin + deg(-6), ...stance };
    const ankle = add(knee, mul(shinDir(shin), LEN.shin));
    // The front of the shin, a little above the ankle.
    const front = [Math.cos(shin), -Math.sin(shin)];
    const pad = add(add(ankle, mul(shinDir(shin), -0.07)), mul(front, 0.08));
    return {
      lean, hip, legs: [leg, leg], arms: [a, a], props,
      gear: [{ kind: "roller", at: pad, pivot: knee, x: 0.22, feet: true }],
    };
  };
}

// Band glute kickback: on hands and knees (the bird dog's start), a band
// round both feet. The near leg kicks back and up, nearly straight, until
// the thigh is a little above the hips (depth 1), against the band from
// the other foot, then comes back under the hips.
function bandKickback() {
  const knee = [0, 0.065];
  const hip = sub(knee, mul(thighDir(0), LEN.thigh));
  const wristU = 0.05;
  const shoulderU = wristU + REACH * 0.97;
  const lean = deg(90) - Math.asin((shoulderU - hip[1]) / LEN.trunk);
  const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
  const planted = [shoulder[0] + 0.02, wristU];
  const hand = { wrist: planted, side: 0, pole: [-1, 0, 0.3], thumb: [0, 0, -1], open: true, wristBend: deg(-88) };
  const still = kneelingLeg(0);
  return d => {
    const k = ease(d);
    const kick = { thigh: lerp(0, deg(-104), k), shin: lerp(deg(90), deg(110), k), foot: lerp(deg(168), deg(118), k), ...KNEEL };
    return {
      lean, hip, legs: [kick, still], arms: [hand, hand], props: [],
      gear: [{ kind: "bandline", at: "ankles", between: true, feet: true }],
    };
  };
}

// Standing calf raise on the edge of a step: the balls of the feet on the
// edge, heels hanging off. The heels drop below the step, then the body
// rises onto the toes (depth 1), pivoting about the balls of the feet.
// gear "dumbbells": a dumbbell hangs in each hand at the sides. gear
// "machine": the shoulders sit under the machine's padded yoke (where a
// back squat's bar rests), the hands on it, and the yoke rides up and down
// on struts from a column behind.
const STEP_U = 0.15;
const BALL = [0.12, -0.06];
function calfRaise(o = {}) {
  const stance = { width: 0.05, kneeOut: 0.04, toes: deg(6) };
  const lean = deg(2);
  const body = d => {
    const foot = lerp(deg(-20), deg(34), ease(d));
    const ankle = sub([0, STEP_U], turn(BALL, foot));
    const leg = { thigh: 0, shin: deg(1), foot, ...stance };
    return { leg, hip: hipFromAnkle(ankle, leg) };
  };
  const yokeAt = hip => trunkPoint(hip, lean, -0.075, 0.455);
  const column = yokeAt(body(0).hip)[0] - 0.32;
  return d => {
    const { leg, hip } = body(d);
    const spec = { lean, hip, legs: [leg, leg], gear: [], props: [{ center: [0.17, STEP_U / 2], size: [0.34, STEP_U], width: 0.8 }] };
    if (o.gear === "machine") {
      const yoke = yokeAt(hip);
      const a = { wrist: trunkPoint(hip, lean, -0.03, 0.47), side: 0.12, pole: [-0.35, -1, 0.5], poleIn: "trunk", thumb: OVERHAND };
      spec.arms = [a, a];
      spec.gear.push({ kind: "roller", at: yoke, pivot: [column, yoke[1]], x: 0.3 });
      spec.props.push({ center: [column - 0.04, 1.05], size: [0.08, 2.1], width: 0.5 });
    } else {
      armsAtSides(spec, o.gear === "dumbbells");
    }
    return spec;
  };
}

// Heights for the lying poses: the shoulder joint sits about a back's
// thickness above whatever the upper back rests on.
const FLOOR_SHOULDER = [-0.98, LEN.backThick];
const BENCH_SHOULDER = [-0.93, 0.42 + LEN.backThick];

export const POSES = {
  bodyweightSquat: squat({ thigh: deg(98), shin: deg(34), trunk: deg(42), arms: "forward" }),
  gobletSquat: squat({ thigh: deg(100), shin: deg(36), trunk: deg(26), arms: "goblet", stance: { width: 0.09, kneeOut: 0.45, toes: deg(16) } }),
  backSquat: squat({ thigh: deg(100), shin: deg(34), trunk: deg(46), arms: "bar" }),
  jumpSquat: squat({ thigh: deg(78), shin: deg(30), trunk: deg(38), arms: "swing" }),
  wallSit: squat({ thigh: deg(90), shin: deg(2), trunk: 0, arms: "sides", wall: true }),

  romanianDeadlift: hinge({ thigh: deg(38), shin: deg(6), trunk: deg(66) }),
  deadlift: hinge({ thigh: deg(76), shin: deg(21), trunk: deg(56), stance: { width: 0.02, kneeOut: 0.12, toes: deg(6) } }),
  dbRdl: hinge({ thigh: deg(36), shin: deg(6), trunk: deg(70), gear: "dumbbells" }),
  kbSwing: hinge({ thigh: deg(44), shin: deg(10), trunk: deg(60), arms: "swing", stance: { width: 0.08, kneeOut: 0.2, toes: deg(10) } }),
  singleLegRdl: hinge({ thigh: deg(22), shin: deg(7), trunk: deg(80), arms: "hang", singleLeg: true }),

  gluteBridge: bridge({ shoulder: FLOOR_SHOULDER, lift: [deg(6), deg(30)] }),
  singleLegBridge: bridge({ shoulder: FLOOR_SHOULDER, lift: [deg(6), deg(29)], singleLeg: true }),
  hipThrust: bridge({ shoulder: BENCH_SHOULDER, lift: [deg(-38), deg(2)], bench: true, gear: "barbell" }),
  dbHipThrust: bridge({ shoulder: BENCH_SHOULDER, lift: [deg(-38), deg(2)], bench: true, gear: "dumbbell" }),
  hamstringWalkout: bridge({ shoulder: FLOOR_SHOULDER, lift: [deg(12), deg(28)], walk: 0.3 }),

  splitSquat: split({ front: 0.36, back: -0.5, hip: [[-0.03, 0.75], [-0.05, 0.53]], trunk: [deg(4), deg(8)] }),
  bulgarianSplitSquat: split({
    front: 0.3, back: -0.62, backUp: 0.45 + 0.07, backFoot: deg(118), hip: [[-0.03, 0.78], [-0.06, 0.52]], trunk: [deg(6), deg(16)],
    bench: { center: [-0.66, 0.225], size: [0.36, 0.45], width: 0.5 },
  }),
  walkingLunge: walkingLunge(),
  dbLunge: lunge({ lead: 1, reach: 0.66, bottom: 0.55, gear: true }),
  stepUp: stepUp({ box: 0.42, front: 0.34, back: -0.14, hip: [[0.04, 0.84], [0.3, 0.42 + 0.86]] }),

  dbBenchPress: press({ base: "bench", gear: "dumbbells", top: [REACH * 0.96, -0.03, 0.04], bottom: [0.15, -0.09, 0.1], elbow: [-0.6, -0.35, 0.8] }),
  barbellBenchPress: press({ base: "bench", gear: "barbell", top: [REACH * 0.95, -0.06, 0.1], bottom: [0.16, -0.13, 0.12], elbow: [-0.7, -0.35, 0.8] }),
  inclineDbPress: press({ base: "incline", gear: "dumbbells", top: [REACH * 0.96, 0.03, 0.04], bottom: [0.14, -0.05, 0.11], elbow: [-0.6, -0.3, 0.85] }),
  dbFloorPress: press({ base: "floor", gear: "dumbbells", top: [REACH * 0.96, -0.04, 0.05], bottom: [0.14, -0.14, 0.17], elbow: [-1, -0.2, 0.7] }),
  closeGripBench: press({ base: "bench", gear: "barbell", top: [REACH * 0.96, -0.08, -0.02], bottom: [0.15, -0.2, -0.02], elbow: [-0.8, -0.5, 0.25] }),

  dbShoulderPress: press({ base: "stand", gear: "dumbbells", top: [0.02, REACH * 0.96, 0.06], bottom: [0.03, 0.09, 0.19], elbow: [0.1, -1, 1.2] }),
  barbellOhp: press({ base: "stand", gear: "barbell", top: [0.02, REACH * 0.95, 0.09], bottom: [0.13, 0.04, 0.09], elbow: [1, -1, 0.35] }),
  machineShoulderPress: press({ base: "seat", top: [0.03, REACH * 0.95, 0.07], bottom: [0.04, 0.1, 0.19], elbow: [0.15, -1, 1.2] }),
  machineChestPress: press({
    base: "seat", top: [REACH * 0.95, -0.06, 0.07], bottom: [0.12, -0.07, 0.15], elbow: [-0.5, -0.7, 0.9],
    machine: {
      pivot: [0.32, 1.62],
      frame: [
        { center: [-0.26, 0.85], size: [0.08, 1.7], width: 0.12 }, // upright behind the pad
        { center: [0.04, 1.66], size: [0.64, 0.07], width: 0.12 }, // beam over the head
        { center: [0.32, 1.62], size: [0.06, 0.06], width: 1.0 }, // the pivot, across both levers
      ],
    },
  }),
  bandChestPress: press({ base: "stand", top: [REACH * 0.95, -0.05, 0.05], bottom: [0.12, -0.07, 0.14], elbow: [-0.5, -0.7, 0.9], band: true }),

  pullUp: hang({ side: 0.17, elbow: [0.1, -0.6, 1] }),
  chinUp: hang({ side: 0.0, elbow: [1, -0.6, 0.25], leanTop: deg(-5), thumb: UNDERHAND }),
  negativePullUp: hang({ side: 0.14, elbow: [0.2, -0.6, 1] }),
  latPulldown: press({
    base: "seat", baseOptions: { pad: false, kneePad: true }, gear: "bar", leanBy: deg(-14),
    top: [0.06, REACH * 0.94, 0.17], bottom: [0.17, 0.03, 0.2], elbow: [-0.3, -1, 1],
  }),
  deadHang: hang({ side: 0.12, elbow: [0, -0.6, 1] }),

  dbRow: benchRow(),
  barbellRow: bentRow({ thigh: deg(30), shin: deg(12), trunk: deg(48), side: 0.12, gear: "barbell", pulled: [0.13, -0.27, 0.13], elbow: [-1, -0.45, 0.45] }),
  invertedRow: invertedRow(),
  seatedCableRow: seatedRow({
    machine: true, hip: [0, 0.5], ankle: [0.72, 0.3], foot: deg(-62), anchor: [1.0, 0.7], lean: deg(10), leanBy: deg(-14),
    arm: { reach: [REACH * 0.95, -0.1, -0.04], pulled: [0.18, -0.29, -0.07], elbow: [-1, -0.5, 0.15], elbowReach: [-0.2, -1, 0.3] },
  }),
  bandRow: seatedRow({
    hip: [0, 0.12], ankle: [0.8, ankleUp(deg(-70))], foot: deg(-70), lean: deg(6), leanBy: deg(-10),
    arm: { reach: [REACH * 0.94, -0.17, 0.05], pulled: [0.18, -0.3, 0.07], elbow: [-1, -0.5, 0.2], elbowReach: [-0.2, -1, 0.3] },
  }),

  kbRow: kbRow(),
  machineRow: machineRow(),
  dbShrug: shrug({ gear: "dumbbells" }),
  barbellShrug: shrug({ gear: "barbell" }),
  farmerCarry: carry(),

  // Raises: from the sides out to shoulder height, a little ahead of the
  // body (the line the shoulder blade sits on), elbows soft.
  lateralRaise: standSwing({
    from: [0.12, -1, 0.14], to: [0.3, -0.02, 1], pole: [-1, 0.5, 0.2], thumb: [1, 0, 0],
    gear: () => [{ kind: "dumbbells", at: "hands" }],
  }),
  bandLateralRaise: standSwing({
    from: [0.12, -1, 0.14], to: [0.3, -0.06, 1], pole: [-1, 0.5, 0.2], thumb: [1, 0, 0],
    gear: bandsUnderFeet,
  }),
  // One arm: the pulley low on the far side, the cable crossing in front.
  cableLateralRaise: standSwing({
    from: [0.25, -1, -0.12], to: [0.3, -0.04, 1], pole: [-1, 0.5, 0.2], thumb: [1, 0, 0],
    farArm: handOnHip,
    gear: () => [{ kind: "cable", at: "near", from: [0.06, 0.12], x: -0.55 }],
    props: [{ center: [0.06, 0.85], size: [0.24, 1.7], width: 0.2, x: -0.68 }],
  }),
  rearDeltFly: bentSwing({ thigh: deg(28), shin: deg(10), trunk: deg(72), arm: { to: [0.12, 0, 1], reach: 0.93, thumb: [0, 1, 0] } }),
  proneYRaise: proneY(),

  // Straight arms out in front, pulled apart to the sides; the band runs
  // from hand to hand.
  bandPullApart: standSwing({
    from: [1, -0.06, 0.1], to: [0.1, -0.06, 1], reach: 0.97, pole: [-0.2, -1, 0.3], thumb: [0, 0, -1], thumbTo: [1, 0, 0],
    gear: () => [{ kind: "bandline", at: "near", between: true }],
  }),
  // A rope from a high pulley pulled to the forehead, elbows high and wide.
  facePull: (() => {
    const pull = d => {
      const leg = { thigh: deg(6), shin: deg(6), foot: 0, width: 0.07, kneeOut: 0.06, toes: deg(6) };
      const hip = hipFromAnkle([0, LEN.ankle], leg);
      const lean = deg(-4);
      const shoulder = add(hip, mul(trunkUp(lean), LEN.trunk));
      const a = rowArm(shoulder, lean, { reach: [REACH * 0.9, 0.13, 0.05], pulled: [0.04, 0.18, 0.25], elbow: [-0.5, 0.35, 1], elbowReach: [-0.2, -1, 0.5] }, d);
      a.thumb = unit(lerp3([0, 1, 0.1], [-1, 0.2, 0], ease(d)));
      return {
        lean, hip, legs: [leg, leg], arms: [a, a],
        gear: [{ kind: "cable", at: "hands", from: [0.95, 1.62] }],
        props: [{ center: [1.07, 1.0], size: [0.2, 2.0], width: 0.5 }],
      };
    };
    return pull;
  })(),
  // Lying on the bench, arms from straight up over the chest opening wide.
  dbFly: baseSwing({
    base: "bench", from: [1, -0.04, 0.12], to: [-0.12, -0.04, 1], reach: 0.9,
    pole: [0.05, -0.3, 1], poleTo: [-1, -0.2, 0.25], thumb: [0, 1, 0],
    gear: () => [{ kind: "dumbbells", at: "hands" }],
  }),
  // Standing between two pulleys at shoulder height, hands coming together
  // in front (depth 1).
  cableFly: standSwing({
    lean: deg(10), from: [0.05, -0.05, 1], to: [1, -0.22, 0.06], reach: 0.9, pole: [-1, -0.2, 0.25], poleTo: [-0.1, -0.4, 1], thumb: [0, 1, 0],
    gear: () => [
      { kind: "cable", at: "near", from: [-0.4, 1.45], x: 0.95 },
      { kind: "cable", at: "far", from: [-0.4, 1.45], x: -0.95 },
    ],
    // The two stacks stand out to the sides, a step behind.
    props: [-1, 1].map(k => ({ center: [-0.48, 1.0], size: [0.16, 2.0], width: 0.12, x: k * 1.02 })),
  }),
  dips: dips(),

  dbCurl: curl({ gear: () => [{ kind: "dumbbells", at: "hands" }] }),
  hammerCurl: curl({ grip: "hammer", gear: () => [{ kind: "dumbbells", at: "hands" }] }),
  barbellCurl: curl({ side: 0.04, from: deg(16), to: deg(132), elbowFwd: 0.05, gear: () => [{ kind: "barbell", at: "hands" }] }),
  bandCurl: curl({ gear: bandsUnderFeet }),
  cableCurl: curl({ side: 0.04, from: deg(14), to: deg(132), elbowFwd: 0.05, gear: () => [{ kind: "cable", at: "hands", from: [0.42, 0.14] }, { kind: "curlbar", at: "hands" }] }),

  // Both hands round the horns, the bell hanging below them.
  kbCurl: curl({ side: -0.1, from: deg(14), to: deg(128), elbowFwd: 0.06, grip: "hammer", gear: () => [{ kind: "kettlebell", at: "hands", drop: 0.03 }] }),
  towelCurl: towelCurl(),
  // One dumbbell overhead, both hands cupping its top end; it lowers
  // behind the head with the elbows pointing up.
  overheadDbExtension: extension({
    base: "stand", upper: [0.12, 1, -0.22], bend: [-1, 0, 0], side: -0.115, from: deg(132), to: deg(6),
    gear: () => [{ kind: "dumbbell", at: "hands", along: "trunk", drop: 0.08 }],
  }),
  // Lying on the bench, dumbbells from over the shoulders down beside the head.
  skullCrusher: extension({
    base: "bench", upper: [1, 0.22, 0.03], bend: [0, 1, 0], from: deg(112), to: deg(6), grip: true,
    gear: () => [{ kind: "dumbbells", at: "hands" }],
  }),
  // A bar on a high pulley pushed down, elbows at the sides; the forearms
  // start about level.
  cablePushdown: curl({
    side: 0.02, from: deg(98), to: deg(6), elbowFwd: 0.04, grip: "over", lean: deg(10),
    gear: () => [{ kind: "cable", at: "hands", from: [0.64, 2.05] }, { kind: "curlbar", at: "hands" }],
    props: [{ center: [0.8, 1.05], size: [0.22, 2.1], width: 0.5 }],
  }),

  // The same push down, the band tied high on a door: an end in each hand.
  bandPushdown: curl({
    side: 0.02, from: deg(98), to: deg(6), elbowFwd: 0.04, grip: "over", lean: deg(10),
    gear: () => [
      { kind: "bandline", at: "near", from: [0.6, 1.95], x: 0.02 },
      { kind: "bandline", at: "far", from: [0.6, 1.95], x: -0.02 },
    ],
    props: [{ center: [0.645, 1.0], size: [0.05, 2.0], width: 0.85 }],
  }),
  benchDip: benchDip(),
  wristCurl: wristCurl(),
  towelWring: towelWring(),
  superman: superman(),

  crunch: crunch(),
  deadBug: deadBug(),
  legRaise: legRaise(),
  bicycleCrunch: bicycleCrunch(),
  russianTwist: russianTwist(),

  hangingKneeRaise: hangingKneeRaise(),
  cableCrunch: cableCrunch(),
  sidePlank: sidePlank(),
  sidePlank2d: sidePlank2d(),
  pallofPress: pallofPress(),
  kbWindmill: kbWindmill(),

  birdDog: birdDog(),
  backExtension: backExtension(),
  nordicCurl: nordicCurl(),
  bandLegCurl: legCurl({ hipU: 0.13, top: deg(198) }),
  machineLegCurl: legCurl({ hipU: 0.56, top: deg(204), machine: true }),

  legPress: legPress(),
  legExtension: legExtension(),
  bandKickback: bandKickback(),
  kbGobletSquat: squat({ thigh: deg(100), shin: deg(36), trunk: deg(24), arms: "kbGoblet", stance: { width: 0.09, kneeOut: 0.45, toes: deg(16) } }),
  calfRaise: calfRaise(),

  dbCalfRaise: calfRaise({ gear: "dumbbells" }),
  machineCalfRaise: calfRaise({ gear: "machine" }),
};

/**
 * The whole pose for one moment: joint positions in (f, u) and the angles the
 * 3D rig needs. rep is the rep state (for the jump's air time).
 */
export function solveBody(name, depth, rep) {
  const spec = POSES[name](depth, rep);
  // The trunk bends at the low back (bend: + rounds forward, − arches): the
  // pelvis turns one way and the chest the other about the lumbar point,
  // so the hip→shoulder line keeps roughly its lean. With no bend the
  // trunk is one rigid piece, as it always was.
  const bend = spec.bend ?? 0;
  const pelvisLean = spec.lean - bend * (1 - LUMBAR / LEN.trunk);
  const chestLean = spec.lean + bend * (LUMBAR / LEN.trunk);
  const lumbar = add(spec.hip, mul(trunkUp(pelvisLean), LUMBAR));
  // A shrug lifts the shoulders up the trunk; protract slides them forward
  // round the ribs (− draws the shoulder blades back).
  const shoulder = add(add(lumbar, mul(trunkUp(chestLean), LEN.trunk - LUMBAR + (spec.shrug ?? 0))), mul(trunkFront(chestLean), spec.protract ?? 0));
  const legs = spec.legs.map(l => legFrom(spec.hip, l));
  const back = mul(trunkFront(chestLean), -1);
  const arms = spec.arms.map(a => {
    let pole;
    if (a.pole && a.poleIn === "trunk") {
      const p = add(mul(trunkFront(chestLean), a.pole[0]), mul(trunkUp(chestLean), a.pole[1]));
      pole = [p[0], p[1], a.pole[2]];
    } else if (a.pole) {
      pole = a.pole;
    } else {
      // A straight arm turned only forward or back: the elbow keeps facing
      // the way it does with the arm by the side, so the arm doesn't twist.
      const dir = norm(sub(a.wrist, shoulder));
      pole = [dir[1], -dir[0], 0.15];
      if (Math.abs(dot(dir, back)) > 0.98) pole = [0, -1, 0.15];
    }
    // The arm is solved in 3D (the hand sits out to the side by `side`) and
    // seen side on, so the 2D elbow is the 3D one's shadow: it can't swing
    // through the arm's line when the elbow really points out.
    const { wrist, elbow, out } = reach3d(shoulder, a.wrist, a.side ?? 0, pole);
    let thumb = null;
    if (a.thumb) {
      const t = add(mul(trunkFront(chestLean), a.thumb[0]), mul(trunkUp(chestLean), a.thumb[1]));
      thumb = [t[0], t[1], a.thumb[2]];
    }
    return { shoulder, wrist, side: a.side, pole, elbow, elbowOut: out, thumb, open: a.open ?? false, wristBend: a.wristBend ?? 0, curl: a.curl ?? 0 };
  });
  return {
    lean: spec.lean,
    twist: spec.twist ?? 0,
    roll: spec.roll ?? false,
    hip: spec.hip,
    shoulder,
    shrug: spec.shrug ?? 0,
    protract: spec.protract ?? 0,
    legs,
    arms,
    gear: spec.gear,
    props: spec.props,
    travel: spec.travel,
    front: trunkFront(chestLean),
    up: trunkUp(chestLean),
    // The bending trunk (LimberFox's spine moves): both halves' leans, the
    // low-back point they turn about, a side bend (+ toward the near side)
    // and the head's own turns.
    bend,
    pelvisLean,
    chestLean,
    lumbar,
    sideBend: spec.sideBend ?? 0,
    head: { nod: 0, turn: 0, tilt: 0, tuck: 0, ...spec.head },
  };
}

// Two-bone reach in 3D: (f, u, out) with the shoulder at out = 0. Returns
// the wrist and elbow side on, and how far out the elbow sits.
function reach3d(shoulder, wrist2, side, pole) {
  const w = [wrist2[0] - shoulder[0], wrist2[1] - shoulder[1], side];
  const full = Math.hypot(...w) || 1;
  const dir = w.map(c => c / full);
  const d = Math.min(full, REACH * 0.99);
  let p = [pole[0], pole[1], pole[2] ?? 0];
  const along = p[0] * dir[0] + p[1] * dir[1] + p[2] * dir[2];
  p = p.map((c, i) => c - dir[i] * along);
  let pl = Math.hypot(...p);
  if (pl < 1e-6) {
    p = [0, 0, 1];
    pl = 1;
  }
  p = p.map(c => c / pl);
  const a = (LEN.upper ** 2 - LEN.fore ** 2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, LEN.upper ** 2 - a * a));
  const e = dir.map((c, i) => c * a + p[i] * h);
  return {
    wrist: [shoulder[0] + dir[0] * d, shoulder[1] + dir[1] * d],
    elbow: [shoulder[0] + e[0], shoulder[1] + e[1]],
    out: e[2],
  };
}

// The building blocks above, for apps that add poses of their own
// (LimberFox's stretches): they register into POSES, so both the 2D view
// and the 3D rig pick them up by name.
export const POSE_KIT = {
  LEN, REACH, LUMBAR, deg, lerp, add, sub, mul, len, norm, ease, clamp01, lerp3, slerp3, unit,
  trunkUp, trunkFront, thighDir, shinDir, ankleUp, legFrom, hipFromAnkle, legTo,
  straightArm, trunkPoint, swingArm, twistArm, rowArm, liftedLeg, handsByEars, armsAtSides,
  squat, hinge, bridge, split, press, standSwing, baseSwing, BASES,
  SQUAT_STANCE, HIP_STANCE, FREE_LEG, CORE_HIP, FLAT, CORE_STANCE, KNEEL, FLOOR_SHOULDER, OVERHAND, UNDERHAND,
};
