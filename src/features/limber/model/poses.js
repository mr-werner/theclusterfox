// LimberFox's own side-on poses for its stretches and mobility moves, built
// from LiftFox's pose kit and registered into its POSES, so LiftFox's 2D
// drawing and 3D anatomy rig can show them. Same conventions as
// src/features/lift/model/bodyPoses.js: metres, f forward, u up, angles in
// radians; depth 0 is the start and depth 1 the deepest point of the move.

import { POSES, POSE_KIT as K } from "../../lift/model/bodyPoses.js";

const { LEN, REACH, deg, lerp, add, sub, mul, ease, trunkUp, trunkFront, thighDir, ankleUp, legFrom, hipFromAnkle, legTo } = K;
const { straightArm, trunkPoint, swingArm, twistArm, rowArm, liftedLeg, handsByEars, armsAtSides } = K;
const { CORE_HIP, FLAT, CORE_STANCE, KNEEL, HIP_STANCE } = K;

const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const shoulderOf = (hip, lean) => add(hip, mul(trunkUp(lean), LEN.trunk));
const leanTo = (hip, toward) => {
  const d = sub(toward, hip);
  return Math.atan2(d[0], d[1]);
};

// The far hand resting on the hip.
const handOnHip = (shoulder, lean, out = 1) => ({ wrist: trunkPoint(shoulder, lean, 0.03, -0.4), side: 0.13 * out, pole: [-0.6, -0.1, 1], poleIn: "trunk" });

// A hand pressed flat on the floor (or a wall): the wrist bends back so the
// palm lies flat whatever angle the forearm comes in at.
function flatHand(shoulder, wrist, side = 0) {
  const d = sub(wrist, shoulder);
  const fromVertical = Math.atan2(Math.abs(d[0]), -d[1]);
  return { wrist, side, pole: [-1, 0, 0.3], thumb: [0, 0, -1], open: true, wristBend: -(deg(90) - fromVertical) };
}

// A kneeling leg: the knee on the floor at f = kneeF, the shin lying flat
// behind it, the foot's top on the floor. Returns the leg for a hip at hip.
function kneelingLeg(hip, kneeF, stance = KNEEL) {
  const knee = [kneeF, 0.065];
  const d = sub(knee, hip);
  return { thigh: Math.atan2(d[0], -d[1]), shin: deg(90), foot: deg(168), ...stance };
}
const kneelHip = (kneeF, hipF) => [hipF, 0.065 + Math.sqrt(Math.max(0, LEN.thigh ** 2 - (hipF - kneeF) ** 2))];

// ---- On hands and knees ---------------------------------------------------

const QUAD_KNEE = 0;
const QUAD_WRIST_U = 0.05;

/**
 * Hands and knees, the hips sitting back toward the heels by `back` (0 to 1)
 * and the chest sinking toward the floor. wristF is where the hands rest.
 */
function quadruped({ back = 0, wristF = 0.52, stance = KNEEL, sink = 0 }) {
  const t = lerp(0, deg(70), back);
  const hip = sub([QUAD_KNEE, 0.065], mul(thighDir(t), LEN.thigh));
  // Shoulders over the hands at the start, sinking toward the floor as the
  // hips go back.
  const shoulderU = lerp(QUAD_WRIST_U + REACH * 0.97, 0.17, Math.max(back, sink));
  const rise = Math.max(-LEN.trunk, Math.min(LEN.trunk, shoulderU - hip[1]));
  const lean = deg(90) - Math.asin(rise / LEN.trunk);
  const shoulder = shoulderOf(hip, lean);
  const leg = { thigh: t, shin: deg(90), foot: deg(168), ...stance };
  const plant = flatHand(shoulder, [Math.max(wristF, shoulder[0] + 0.02), QUAD_WRIST_U]);
  return { hip, lean, shoulder, legs: [leg, leg], arms: [plant, plant] };
}

// Child's pose: from hands and knees, the hips sink back to the heels and
// the chest settles toward the floor, arms long in front.
function childsPose() {
  return d => {
    const q = quadruped({ back: ease(d), wristF: 0.6 });
    return { lean: q.lean, hip: q.hip, legs: q.legs, arms: q.arms, gear: [], props: [] };
  };
}

// Frog rocks: knees wide, rocking the hips back toward the heels.
function frogRock() {
  const wide = { width: 0.24, kneeOut: 0.95, toes: deg(30) };
  return d => {
    const q = quadruped({ back: ease(d) * 0.75, wristF: 0.52, stance: wide });
    return { lean: q.lean, hip: q.hip, legs: q.legs, arms: q.arms, gear: [], props: [] };
  };
}

// All-fours wrist rocks: hands planted, the shoulders rock forward past
// the wrists and back.
function wristRocks() {
  const wristF = 0.52;
  return d => {
    const k = ease(d);
    const t = lerp(0, deg(-16), k);
    const hip = sub([QUAD_KNEE, 0.065], mul(thighDir(t), LEN.thigh));
    const target = [wristF + lerp(0, 0.12, k), QUAD_WRIST_U + REACH * 0.95];
    const lean = leanTo(hip, target);
    const shoulder = shoulderOf(hip, lean);
    const leg = { thigh: t, shin: deg(90), foot: deg(168), ...KNEEL };
    const plant = flatHand(shoulder, [wristF, QUAD_WRIST_U]);
    return { lean, hip, legs: [leg, leg], arms: [plant, plant], gear: [], props: [] };
  };
}

// Thread the needle: on hands and knees, the near arm reaches up to the
// ceiling with the chest turning open (depth 0), then sweeps under the body
// toward the far side, the chest turning down (depth 1).
function threadNeedle() {
  // The hand passes straight down under the shoulder on its way through.
  const sweep = k =>
    k < 0.5
      ? { fwd: lerp(-0.45, 0.33, k * 2), up: lerp(0.05, 0.03, k * 2), x: lerp(0.08, -0.06, k * 2) }
      : { fwd: lerp(0.33, 0.1, k * 2 - 1), up: lerp(0.03, 0.02, k * 2 - 1), x: lerp(-0.06, -0.5, k * 2 - 1) };
  return d => {
    const k = ease(d);
    const q = quadruped({ back: 0.12 + 0.1 * k, sink: 0.25 * k });
    const twist = lerp(deg(-55), deg(35), k);
    // Past halfway the hand slides along the floor, palm up, so it turns flat.
    const reach = { ...twistArm(q.shoulder, q.lean, 1, sweep(k), twist, twist, [0.4, -1, 0.3]), wristBend: -deg(70) * Math.max(0, k * 2 - 1) };
    return { lean: q.lean, hip: q.hip, legs: q.legs, arms: [reach, q.arms[1]], twist, gear: [], props: [] };
  };
}

// Hand-behind-head rotation: hips halfway to the heels, the near hand
// behind the head; the elbow turns down toward the far wrist, then up to
// the ceiling (depth 1).
function quadrupedRotation() {
  return d => {
    const k = ease(d);
    const q = quadruped({ back: 0.5 });
    const twist = lerp(deg(30), deg(-60), k);
    const hand = twistArm(q.shoulder, q.lean, 1, { fwd: -0.01, up: 0.13, x: -0.075 }, twist, twist, [0.15, 0.1, 1]);
    return { lean: q.lean, hip: q.hip, legs: q.legs, arms: [hand, q.arms[1]], twist, gear: [], props: [] };
  };
}

// ---- Kneeling and lunging -------------------------------------------------

// Half-kneeling hip flexor stretch: the near knee down, the far foot
// forward. The hips tuck and shift forward (depth 1) and the kneeling
// side's arm reaches overhead.
function halfKneeling({ couch = false } = {}) {
  const backKnee = couch ? -0.5 : -0.22;
  const frontAnkle = [couch ? 0.12 : 0.36, LEN.ankle];
  const stance = { width: 0.07, kneeOut: 0.06, toes: deg(6) };
  return d => {
    const k = ease(d);
    const hipF = lerp(backKnee + 0.01, backKnee + (couch ? 0.12 : 0.16), k);
    const hip = kneelHip(backKnee, hipF);
    const back = kneelingLeg(hip, backKnee, stance);
    if (couch) {
      // The back shin runs up the couch or wall behind.
      back.shin = deg(178);
      back.foot = deg(250);
    }
    const front = legTo(hip, frontAnkle, 0, stance);
    const lean = couch ? lerp(deg(42), deg(2), k) : lerp(deg(2), deg(-5), k);
    const shoulder = shoulderOf(hip, lean);
    let arms;
    if (couch) {
      // Hands on the front knee, then on the hips as the chest comes up.
      const knee = legFrom(hip, front).knee;
      const onKnee = { wrist: add(knee, [-0.02, 0.06]), side: 0.08, pole: [-1, -0.2, 0.3] };
      const hipHand = handOnHip(shoulder, lean);
      arms = k < 0.5 ? [onKnee, onKnee] : [hipHand, hipHand];
      if (k >= 0.2 && k < 0.8) {
        const t = (k - 0.2) / 0.6;
        const w = lerp2(onKnee.wrist, hipHand.wrist, t);
        arms = [{ wrist: w, side: 0.1, pole: [-1, -0.2, 0.6] }, { wrist: w, side: 0.1, pole: [-1, -0.2, 0.6] }];
      }
    } else {
      arms = [straightArm(shoulder, lerp(deg(4), deg(172), k), lerp(0.03, 0.06, k)), handOnHip(shoulder, lean, -1)];
    }
    const props = couch ? [{ center: [backKnee - 0.1, 0.4], size: [0.06, 0.8], width: 1.2 }] : [];
    return { lean, hip, legs: [back, front], arms, gear: [], props };
  };
}

// World's greatest stretch: a long lunge with both hands inside the front
// foot; the inside arm turns up to the ceiling as the chest opens (depth 1).
function worldsGreatest() {
  const backKnee = -0.48;
  const frontAnkle = [0.34, LEN.ankle];
  const stance = { width: 0.08, kneeOut: 0.04, toes: deg(4) };
  return d => {
    const k = ease(d);
    const hip = kneelHip(backKnee, backKnee + 0.24);
    const back = kneelingLeg(hip, backKnee, stance);
    const front = legTo(hip, frontAnkle, 0, stance);
    const lean = deg(62);
    const shoulder = shoulderOf(hip, lean);
    const twist = lerp(0, deg(-70), k);
    const plant = flatHand(shoulder, [shoulder[0] + 0.12, QUAD_WRIST_U], -0.04);
    const up = twistArm(shoulder, lean, 1, { fwd: lerp(0.42, -0.48, k), up: lerp(-0.18, 0.02, k), x: lerp(-0.1, 0.06, k) }, twist, twist, [0.3, -1, 0.3]);
    return { lean, hip, legs: [front, back], arms: [k < 0.04 ? plant : up, plant], twist, gear: [], props: [] };
  };
}

// Standing split stance: the hips tuck and drift forward, opening the front
// of the back hip.
function standingHipFlexor() {
  const stance = { width: 0.06, kneeOut: 0.06, toes: deg(6) };
  const backFoot = deg(42);
  return d => {
    const k = ease(d);
    const hip = lerp2([-0.08, 0.86], [0.05, 0.8], k);
    const legs = [legTo(hip, [-0.5, ankleUp(backFoot)], backFoot, stance), legTo(hip, [0.3, LEN.ankle], 0, stance)];
    const lean = lerp(deg(1), deg(-4), k);
    const spec = { lean, hip, legs, gear: [], props: [] };
    const shoulder = shoulderOf(hip, lean);
    spec.arms = [handOnHip(shoulder, lean), handOnHip(shoulder, lean, -1)];
    return spec;
  };
}

// ---- Lying on the back ----------------------------------------------------

const lyingShoulder = shoulderOf(CORE_HIP, FLAT);

// Knees to chest: the knees draw in toward the chest, the hands round the shins.
function kneesToChest() {
  return d => {
    const k = ease(d);
    const leg = liftedLeg(lerp(deg(92), deg(132), k), lerp(deg(95), deg(128), k));
    const lg = legFrom(CORE_HIP, leg);
    const at = lerp2(lg.knee, lg.ankle, 0.35);
    const hug = { wrist: add(at, [0, 0.03]), side: 0.1, pole: [0, -1, 0.6] };
    return { lean: FLAT, hip: CORE_HIP, legs: [leg, leg], arms: [hug, hug], gear: [], props: [] };
  };
}

// Lying hamstring stretch: the far leg long on the floor; the near leg rises
// toward vertical with a towel round the foot.
function lyingHamstring() {
  return d => {
    const k = ease(d);
    const raised = liftedLeg(lerp(deg(55), deg(86), k), deg(4));
    raised.foot = raised.shin - deg(65);
    const flat = liftedLeg(0, 0);
    const foot = legFrom(CORE_HIP, raised);
    const loop = lerp2(foot.heel, foot.toe, 0.45);
    const dir = sub(loop, lyingShoulder);
    const hand = add(lyingShoulder, mul(dir, (REACH * 0.8) / Math.hypot(dir[0], dir[1])));
    const a = { wrist: hand, side: 0.05, pole: [0, -1, 0.5] };
    return {
      lean: FLAT, hip: CORE_HIP, legs: [raised, flat], arms: [a, a], props: [],
      gear: [{ kind: "towel", at: "near", from: loop, x: 0.1 }, { kind: "towel", at: "far", from: loop, x: 0.1 }],
    };
  };
}

// Curl-up: lying with one knee bent, hands under the low back; the head and
// shoulders lift just off the floor.
function curlUp() {
  const bent = legTo(CORE_HIP, [0.48, LEN.ankle], 0, CORE_STANCE);
  const straight = liftedLeg(0, 0);
  return d => {
    const lean = lerp(FLAT, FLAT + deg(14), ease(d));
    const a = { wrist: [CORE_HIP[0] - 0.12, 0.05], side: 0.1, pole: [0, -1, 0.8] };
    return { lean, hip: CORE_HIP, legs: [straight, bent], arms: [a, a], gear: [], props: [] };
  };
}

// ---- In a chair -----------------------------------------------------------

const SEAT_HIP = [0, 0.5];
const chairSeat = { center: [-0.02, 0.2], size: [0.4, 0.4], width: 0.42 };
const seatedLeg = legTo(SEAT_HIP, [0.43, LEN.ankle], 0, { width: 0.07, kneeOut: 0.08, toes: deg(6) });

// Seated hamstring stretch: one leg straight, heel down; the chest hinges
// toward the knee with a long back.
function seatedHamstring() {
  const straight = legTo(SEAT_HIP, [0.7, ankleUp(deg(-35))], deg(-35), { width: 0.06, kneeOut: 0.02, toes: deg(4) });
  return d => {
    const k = ease(d);
    const lean = lerp(deg(2), deg(42), k);
    const shoulder = shoulderOf(SEAT_HIP, lean);
    const lg = legFrom(SEAT_HIP, straight);
    const on = lerp2(lg.hip, lg.knee, lerp(0.75, 1.0, k));
    const a = { wrist: add(on, [0, 0.09]), side: 0.02, pole: [-1, -0.3, 0.3] };
    void shoulder;
    return { lean, hip: SEAT_HIP, legs: [straight, seatedLeg], arms: [a, a], gear: [], props: [chairSeat] };
  };
}

// Seated twist: tall in a chair, arms crossed; the chest turns one way, then
// (on the next rep) the other.
function seatedTwist() {
  return (d, rep = {}) => {
    const lean = deg(1);
    const shoulder = shoulderOf(SEAT_HIP, lean);
    const twist = (rep.stride ? 1 : -1) * deg(50) * ease(d);
    const arms = [1, -1].map(out => twistArm(shoulder, lean, out, { fwd: 0.15, up: -0.2, x: -0.2 }, twist, twist, [0, -1, 0.6]));
    return { lean, hip: SEAT_HIP, legs: [seatedLeg, seatedLeg], arms, twist, gear: [], props: [chairSeat] };
  };
}

// Chair-back extension: hands behind the head, leaning back over the top of
// the backrest at shoulder-blade height.
function chairExtension() {
  const rest = { center: [-0.25, 0.68], size: [0.05, 0.56], width: 0.42 };
  return d => {
    const lean = lerp(deg(0), deg(-26), ease(d));
    const shoulder = shoulderOf(SEAT_HIP, lean);
    return { lean, hip: SEAT_HIP, legs: [seatedLeg, seatedLeg], arms: handsByEars(shoulder, lean), gear: [], props: [chairSeat, rest] };
  };
}

// ---- Standing -------------------------------------------------------------

const standLeg = { thigh: 0, shin: 0, foot: 0, width: 0.06, kneeOut: 0.05, toes: deg(6) };
const STAND_HIP = hipFromAnkle([0, LEN.ankle], standLeg);

// Behind-back chest opener: hands clasped behind, lifting away from the back.
function chestOpener() {
  return d => {
    const lean = 0;
    const shoulder = shoulderOf(STAND_HIP, lean);
    const a = swingArm(shoulder, lean, { from: [-0.12, -1, 0.06], to: [-0.72, -0.7, 0.02], reach: 0.97, pole: [-1, 0, 0.3], thumb: [0, 0, -1] }, d);
    return { lean, hip: STAND_HIP, legs: [standLeg, standLeg], arms: [a, a], gear: [], props: [] };
  };
}

// Doorway chest stretch: the near forearm on the door frame, elbow at
// shoulder height; the chest turns away from it (depth 1).
function doorwayPec() {
  return d => {
    const k = ease(d);
    const lean = deg(3);
    const shoulder = shoulderOf(STAND_HIP, lean);
    const twist = lerp(0, deg(-30), k);
    const arm = rowArm(shoulder, lean, { reach: [0.04, 0.24, 0.27], pulled: [-0.18, 0.24, 0.24], elbow: [-0.3, -1, 1.2] }, k);
    const legs = [standLeg, { ...standLeg, thigh: deg(-8), shin: deg(-8) }];
    return {
      lean, hip: STAND_HIP, legs, arms: [arm, handOnHip(shoulder, lean, -1)], twist, gear: [],
      props: [{ center: [shoulder[0] - 0.02, 1.0], size: [0.07, 2.0], width: 0.08, x: 0.5 }],
    };
  };
}

// Wall angels: back to a wall, arms in a goal post sliding up overhead.
function wallAngel() {
  const lean = deg(-2);
  const shoulder = shoulderOf(STAND_HIP, lean);
  const wall = { center: [shoulder[0] - LEN.backThick - 0.04, 1.0], size: [0.06, 2.0], width: 1.4 };
  return d => {
    const a = rowArm(shoulder, lean, { reach: [-0.04, 0.2, 0.3], pulled: [-0.04, 0.47, 0.17], elbow: [-0.3, -0.6, 1.2] }, d);
    return { lean, hip: STAND_HIP, legs: [standLeg, standLeg], arms: [a, a], gear: [], props: [wall] };
  };
}

// Reverse snow angels: lying face down, the arms sweep from the sides out
// wide and up overhead, just off the floor.
function reverseSnowAngel() {
  const hip = [0, 0.125];
  const lean = deg(88);
  const shoulder = shoulderOf(hip, lean);
  const foot = deg(150);
  const leg = legTo(hip, [-0.818, 0.1], foot, { width: 0.05, kneeOut: 0, toes: deg(4) });
  return d => {
    const a = swingArm(shoulder, lean, { from: [-0.03, -0.97, 0.24], to: [-0.07, 0.86, 0.5], reach: 0.97, pole: [1, -0.2, 0.6], thumb: [0, 0, 1], thumbTo: [-1, 0, 0] }, d);
    return { lean, hip, legs: [leg, leg], arms: [a, a], gear: [], props: [] };
  };
}

// Wall-tap hip hinge: back to a wall a foot away, the hips push back to
// tap it.
function wallHinge() {
  const pose = K.hinge({ thigh: deg(26), shin: deg(9), trunk: deg(58), arms: "hang" });
  return d => {
    const spec = pose(d);
    // Reach just past where the glutes end up.
    return { ...spec, props: [{ center: [-0.25, 1.0], size: [0.06, 2.0], width: 1.4 }] };
  };
}

// Deep squat hold: a full squat with the heels down, hands together in front.
const deepSquat = () => K.squat({ thigh: deg(122), shin: deg(40), trunk: deg(28), arms: "forward" });

// Knee-to-wall rocks: facing a wall in a short split stance, the front knee
// drives forward over the toes toward the wall with the heel down.
function kneeToWall() {
  const front = [0.18, LEN.ankle];
  const back = [-0.32, ankleUp(deg(40))];
  const stance = { width: 0.06, kneeOut: 0.04, toes: deg(4) };
  return d => {
    const k = ease(d);
    const leg = { thigh: lerp(deg(14), deg(52), k), shin: lerp(deg(6), deg(36), k), foot: 0, ...stance };
    const hip = hipFromAnkle(front, leg);
    const legs = [leg, legTo(hip, back, deg(40), stance)];
    const lean = deg(2);
    const shoulder = shoulderOf(hip, lean);
    const wallF = front[0] + LEN.toe[0] + 0.1;
    const hand = { wrist: [wallF - 0.03, shoulder[1] - 0.04], side: 0.1, pole: [-0.2, -1, 0.6], open: true, wristBend: deg(-80) };
    return { lean, hip, legs, arms: [hand, hand], gear: [], props: [{ center: [wallF + 0.03, 1.0], size: [0.06, 2.0], width: 1.4 }] };
  };
}

// Wall calf stretch: hands on a wall, the back leg long with its heel down;
// the hips lean in toward the wall.
function calfStretch() {
  const stance = { width: 0.06, kneeOut: 0.04, toes: deg(2) };
  const front = [0.22, LEN.ankle];
  const back = [-0.32, LEN.ankle];
  return d => {
    const k = ease(d);
    const hip = lerp2([-0.05, 0.8], [0.06, 0.76], k);
    const legs = [legTo(hip, back, 0, stance), legTo(hip, front, 0, stance)];
    const lean = lerp(deg(14), deg(22), k);
    const shoulder = shoulderOf(hip, lean);
    const wallF = 0.64;
    const hand = { wrist: [wallF - 0.03, shoulder[1] + 0.04], side: 0.12, pole: [-0.3, -1, 0.5], open: true, wristBend: deg(-80) };
    return { lean, hip, legs, arms: [hand, hand], gear: [], props: [{ center: [wallF + 0.03, 1.0], size: [0.06, 2.0], width: 1.4 }] };
  };
}

// Wall toe raise: leaning back against a wall, feet out in front; the toes
// lift toward the shins.
function tibRaise() {
  const tilt = deg(12);
  return d => {
    const foot = lerp(0, deg(-28), ease(d));
    const leg = { thigh: tilt, shin: -tilt, foot, width: 0.06, kneeOut: 0.04, toes: deg(6) };
    const hip = hipFromAnkle([0, ankleUp(foot)], leg);
    const lean = -tilt;
    const shoulder = shoulderOf(hip, lean);
    const spec = { lean, hip, legs: [leg, leg], gear: [], props: [{ center: [shoulder[0] - LEN.backThick - 0.04, 1.0], size: [0.06, 2.0], width: 1.4 }] };
    armsAtSides(spec);
    return spec;
  };
}

// Single-leg balance: the far knee lifts a little and the body stays still.
function singleLegBalance() {
  return d => {
    const k = ease(d);
    const lift = { thigh: lerp(0, deg(55), k), shin: lerp(0, deg(-8), k), foot: lerp(0, deg(20), k), width: 0.06, kneeOut: 0.04, toes: deg(6) };
    const lean = 0;
    const shoulder = shoulderOf(STAND_HIP, lean);
    return { lean, hip: STAND_HIP, legs: [standLeg, lift], arms: [handOnHip(shoulder, lean), handOnHip(shoulder, lean, -1)], gear: [], props: [] };
  };
}

// Band row standing: a band anchored at chest height, pulled to the ribs.
function standingBandRow() {
  const leg = { thigh: deg(10), shin: deg(10), foot: 0, ...HIP_STANCE, width: 0.08 };
  const hip = hipFromAnkle([0, LEN.ankle], leg);
  const lean = deg(4);
  const shoulder = shoulderOf(hip, lean);
  return d => {
    const a = rowArm(shoulder, lean, { reach: [REACH * 0.94, -0.12, 0.06], pulled: [0.12, -0.28, 0.09], elbow: [-1, -0.5, 0.2], elbowReach: [-0.2, -1, 0.3] }, d);
    a.thumb = [0, 1, 0];
    return {
      lean, hip, legs: [leg, leg], arms: [a, a],
      gear: [{ kind: "bandline", at: "hands", from: [0.98, 1.2] }],
      props: [{ center: [1.02, 1.0], size: [0.08, 2.0], width: 0.12 }],
    };
  };
}

export const LIMBER_POSES = {
  lbChildsPose: childsPose(),
  lbFrogRock: frogRock(),
  lbWristRocks: wristRocks(),
  lbThreadNeedle: threadNeedle(),
  lbQuadRotation: quadrupedRotation(),
  lbHalfKneeling: halfKneeling(),
  lbCouchStretch: halfKneeling({ couch: true }),
  lbWorldsGreatest: worldsGreatest(),
  lbStandingHipFlexor: standingHipFlexor(),
  lbKneesToChest: kneesToChest(),
  lbLyingHamstring: lyingHamstring(),
  lbCurlUp: curlUp(),
  lbSeatedHamstring: seatedHamstring(),
  lbSeatedTwist: seatedTwist(),
  lbChairExtension: chairExtension(),
  lbChestOpener: chestOpener(),
  lbDoorwayPec: doorwayPec(),
  lbWallAngel: wallAngel(),
  lbReverseSnowAngel: reverseSnowAngel(),
  lbWallHinge: wallHinge(),
  lbDeepSquat: deepSquat(),
  lbKneeToWall: kneeToWall(),
  lbCalfStretch: calfStretch(),
  lbTibRaise: tibRaise(),
  lbSingleLegBalance: singleLegBalance(),
  lbBandRow: standingBandRow(),
};

Object.assign(POSES, LIMBER_POSES);
void trunkFront;
