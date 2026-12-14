// Poses BodyFox's standing 3D anatomy for the standing and lying exercises:
// squats, hinges and bridges. The pose itself comes from model/bodyPoses.js
// (the 2D drawing uses the same one); this file turns it into a skeleton the
// mesh can follow.
//
// The skeleton: the trunk (pelvis, spine, head) as one piece, and on each
// side an upper arm, forearm and hand, and a thigh, shin and foot. Every
// vertex follows one segment, or blends between two around the joint they
// share, so muscles bend instead of tearing.
//
// Pure maths on three.js vectors: no scene, so tests can run it in Node.

import { Matrix4, Quaternion, Vector3 } from "three";

import { POSE_SAMPLES, solveBody } from "../model/bodyPoses.js";
import { isArmPart } from "./pushupRig.js";

// Joint centres on the model's left side (BodyParts3D, metres; +x is the
// person's left, +y up, +z the front). The right side mirrors x.
const LEFT = {
  shoulder: [0.168, 1.31, 0.074],
  elbow: [0.203, 1.045, 0.083],
  wrist: [0.246, 0.802, 0.117],
  knuckle: [0.262, 0.722, 0.127],
  hip: [0.085, 0.81, 0.08],
  knee: [0.078, 0.385, 0.085],
  ankle: [0.072, -0.01, 0.075],
};
const HIP_MID = [0, 0.81, 0.08];
// Where the trunk bends (the low back, on the spine's line through the hips)
// and where the head nods and turns (the top of the neck), at rest.
const LUMBAR_REST = [0, 1.0, 0.08];
const NECK_REST = [0, 1.41, 0.06];
// Points on the head and feet, at rest, for views that draw the skeleton.
const CROWN_REST = [0, 1.645, 0.06];
const HEAD_REST = [0, 1.555, 0.08];
const NOSE_REST = [0, 1.535, 0.19];
const TOE_REST = [0.085, -0.065, 0.245];

// Segment ids. 0 is the trunk; each side has six.
export const SEG = { trunk: 0, upper: 1, fore: 2, hand: 3, thigh: 4, shin: 5, foot: 6 };
const PER_SIDE = 6;
const segId = (side, k) => (k === 0 ? 0 : side * PER_SIDE + k);
const kindOf = seg => (seg === 0 ? 0 : ((seg - 1) % PER_SIDE) + 1);
const sideOf = seg => (seg > PER_SIDE ? 1 : 0);

const v3 = a => new Vector3(...a);
const mirror = a => [-a[0], a[1], a[2]];
const sideJoints = side => Object.fromEntries(Object.entries(LEFT).map(([k, v]) => [k, v3(side ? mirror(v) : v)]));
const JOINTS = [sideJoints(0), sideJoints(1)];

// Where each segment turns from: its joint nearest the trunk.
const ROOT = { 1: "shoulder", 2: "elbow", 3: "wrist", 4: "hip", 5: "knee", 6: "ankle" };
const rootRest = seg => (seg === 0 ? v3(HIP_MID) : JOINTS[sideOf(seg)][ROOT[kindOf(seg)]]);

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Chest and back muscles that reach the upper arm: their outer ends follow it.
const REACHES_ARM = /pectoralis major|latissimus|teres major|subscapularis|infraspinatus|supraspinatus|teres minor/;
// The pelvis stays with the trunk, all of it.
const PELVIS = /hip bone|sacrum|coccyx|ilium|ischium|pubis/;

/**
 * Binds vertices to the skeleton: per-vertex segA, segB (Uint8) and blend
 * (Float32, 0 = all segA, 1 = all segB). segB is the segment further from
 * the trunk, and the vertex turns around its root joint.
 */
export function bindBody(positions, partIndex, parts) {
  const n = positions.length / 3;
  const segA = new Uint8Array(n);
  const segB = new Uint8Array(n);
  const blend = new Float32Array(n);
  // How far along the forearm (0 elbow, 1 wrist), for the forearm's twist.
  const twist = new Float32Array(n);
  // How much of a shrug each vertex takes: the shoulders and the top of the
  // traps rise, the neck and the chest below stay.
  const shrug = new Float32Array(n);
  // How much of a twist each trunk vertex takes: none at the pelvis, all of
  // it from the chest up.
  const spine = new Float32Array(n);
  // How much of the head's own turn each vertex takes: the head and the top
  // of the neck, not the shoulders.
  const head = new Float32Array(n);
  // 1 for the fingers and 2 for the thumb, which close round a handle.
  const digit = new Uint8Array(n);
  const kind = parts.map(p => {
    const name = p.name.toLowerCase();
    if (isArmPart(p)) return 2;
    if (REACHES_ARM.test(name)) return 1;
    if (PELVIS.test(name)) return 3;
    return 0;
  });
  const hipY = LEFT.hip[1];
  const kneeY = LEFT.knee[1];
  const ankleY = LEFT.ankle[1];
  const p = new Vector3();
  const tmp = new Vector3();
  const along = (from, to) => {
    tmp.subVectors(to, from);
    return p.clone().sub(from).dot(tmp) / tmp.lengthSq();
  };
  const set = (v, a, b, w) => {
    segA[v] = a;
    segB[v] = b;
    blend[v] = w;
  };

  for (let v = 0; v < n; v++) {
    const k = kind[partIndex[v]] ?? 0;
    p.set(positions[v * 3], positions[v * 3 + 1], positions[v * 3 + 2]);
    const side = p.x >= 0 ? 0 : 1;
    const seg = s => segId(side, s);
    shrug[v] = smooth(0.04, 0.13, Math.abs(p.x)) * smooth(1.18, 1.32, p.y);
    spine[v] = k === 3 ? 0 : smooth(0.9, 1.2, p.y);
    if (k === 0) head[v] = smooth(1.37, 1.47, p.y) * (1 - smooth(0.085, 0.12, Math.abs(p.x)));
    if (k === 3) continue;
    if (k === 1) {
      const w = smooth(0.12, 0.175, Math.abs(p.x)) * smooth(1.05, 1.18, p.y);
      if (w > 0) set(v, 0, seg(SEG.upper), w);
      continue;
    }
    if (k === 2) {
      const j = JOINTS[side];
      const tUpper = along(j.shoulder, j.elbow);
      const tFore = along(j.elbow, j.wrist);
      const tHand = along(j.wrist, j.knuckle);
      if (tFore < -0.12) set(v, 0, seg(SEG.upper), smooth(-0.08, 0.28, tUpper));
      else if (tFore < 0.12) set(v, seg(SEG.upper), seg(SEG.fore), smooth(-0.12, 0.12, tFore));
      else if (tHand < -0.3) set(v, seg(SEG.fore), seg(SEG.fore), 0);
      else if (tHand < 0.25) set(v, seg(SEG.fore), seg(SEG.hand), smooth(-0.3, 0.25, tHand));
      else set(v, seg(SEG.hand), seg(SEG.hand), 0);
      twist[v] = Math.min(1, Math.max(0, tFore));
      if (tHand > 0.25) digit[v] = digitOf(p.x >= 0 ? p.x : -p.x, p.y, p.z);
      continue;
    }
    // Trunk and legs, by height.
    if (p.y > hipY + 0.1) continue;
    if (p.y > kneeY + 0.06) set(v, 0, seg(SEG.thigh), smooth(hipY + 0.1, hipY - 0.12, p.y));
    else if (p.y > kneeY - 0.06) set(v, seg(SEG.thigh), seg(SEG.shin), smooth(kneeY + 0.06, kneeY - 0.06, p.y));
    else if (p.y > ankleY + 0.04) set(v, seg(SEG.shin), seg(SEG.shin), 0);
    else set(v, seg(SEG.shin), seg(SEG.foot), smooth(ankleY + 0.04, ankleY - 0.03, p.y));
  }
  return { segA, segB, blend, twist, digit, shrug, spine, head };
}

// ---- The grip ------------------------------------------------------------
// The model's hands hang open, palms forward. To hold a handle the fingers
// curl round it from the knuckles, and the thumb swings across to close
// over them. All of this is on the left hand at rest (the right mirrors x).

// The knuckles (finger bases), from the index to the little finger.
const KNUCKLE_INDEX = [0.292, 0.7234, 0.146];
const KNUCKLE_LITTLE = [0.229, 0.7358, 0.149];
// Along the fingers (they already bend a little toward the palm), toward
// the palm, and across the knuckles.
const FINGERS = new Vector3(0.062, -0.882, 0.468).normalize();
const PALM = new Vector3(0, 0, 1).sub(FINGERS.clone().multiplyScalar(FINGERS.z)).normalize();
const CURL_AXIS = new Vector3().crossVectors(FINGERS, PALM).normalize();
// The handle's radius plus a finger's half thickness: how tightly they wrap.
export const GRIP_RADIUS = 0.024;
// The thumb turns from its base, round the hand's long axis, over the handle.
const THUMB_BASE = new Vector3(0.272, 0.79, 0.128);
const THUMB_TURN = 1.25;

function digitOf(x, y, z) {
  if (x > 0.284 && y > 0.712 && y < 0.8 && z > 0.118) return 2;
  const k = knuckleAt(x);
  const s = (x - k[0]) * FINGERS.x + (y - k[1]) * FINGERS.y + (z - k[2]) * FINGERS.z;
  return s > -0.012 ? 1 : 0;
}

function knuckleAt(x) {
  const t = Math.min(1, Math.max(0, (x - KNUCKLE_LITTLE[0]) / (KNUCKLE_INDEX[0] - KNUCKLE_LITTLE[0])));
  return [0, 1, 2].map(i => KNUCKLE_LITTLE[i] + (KNUCKLE_INDEX[i] - KNUCKLE_LITTLE[i]) * t);
}

const curlQ = new Quaternion();
const thumbQ = new Quaternion().setFromAxisAngle(FINGERS, THUMB_TURN);
const tmpV = new Vector3();
/** Closes a left-hand rest point (and its normal) round the handle. */
const thumbPart = new Quaternion();
function closeHand(kind, p, nrm, amount = 1) {
  if (kind === 2) {
    const tq = amount >= 1 ? thumbQ : thumbPart.setFromAxisAngle(FINGERS, THUMB_TURN * amount);
    p.sub(THUMB_BASE).applyQuaternion(tq).add(THUMB_BASE);
    nrm.applyQuaternion(tq);
    return;
  }
  const k = knuckleAt(p.x);
  tmpV.set(p.x - k[0], p.y - k[1], p.z - k[2]);
  const s = tmpV.dot(FINGERS);
  if (s <= 0) return;
  const nOff = tmpV.dot(PALM);
  const across = tmpV.dot(CURL_AXIS);
  // Bend the finger round a circle GRIP_RADIUS out from the knuckle line
  // toward the palm, keeping its length.
  const phi = Math.min(s / GRIP_RADIUS, 3.6) * amount;
  const r = GRIP_RADIUS - nOff;
  const f = r * Math.sin(phi);
  const u = GRIP_RADIUS - r * Math.cos(phi);
  p.set(k[0], k[1], k[2])
    .addScaledVector(FINGERS, f)
    .addScaledVector(PALM, u)
    .addScaledVector(CURL_AXIS, across);
  nrm.applyQuaternion(curlQ.setFromAxisAngle(CURL_AXIS, phi));
}

/** Where the handle sits in a gripping left hand, at rest, and which way it runs. */
const MID_KNUCKLE = knuckleAt(0.268);
export const HANDLE_REST = new Vector3(...MID_KNUCKLE).addScaledVector(PALM, GRIP_RADIUS);
export const HANDLE_ALONG = new Vector3(...KNUCKLE_INDEX).sub(new Vector3(...KNUCKLE_LITTLE)).normalize();

// A rotation that turns one frame (direction + a second direction) into another.
function frameRotation(fromDir, fromSide, toDir, toSide) {
  const basis = (d, s) => {
    const x = d.clone().normalize();
    const y = s.clone().sub(x.clone().multiplyScalar(s.dot(x))).normalize();
    const z = new Vector3().crossVectors(x, y);
    return new Matrix4().makeBasis(x, y, z);
  };
  const from = basis(fromDir, fromSide);
  const to = basis(toDir, toSide);
  return new Quaternion().setFromRotationMatrix(to.multiply(from.invert()));
}

const X = new Vector3(1, 0, 0);
const Z = new Vector3(0, 0, 1);
const rotX = a => new Quaternion().setFromAxisAngle(X, a);
const rotY = a => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a);
const rotZ = a => new Quaternion().setFromAxisAngle(Z, a);
// (f, u) in the side-on plane to world, x given.
const world = ([f, u], x = 0) => new Vector3(x, u, f);

/**
 * Builds a standing or lying exercise. options.pose names one of the poses
 * in model/bodyPoses.js. Call once; then pose(depth, rep) for each frame.
 */
export function makeBody({ pose: poseName } = {}) {
  const upperLen = JOINTS[0].shoulder.distanceTo(JOINTS[0].elbow);
  const foreLen = JOINTS[0].elbow.distanceTo(JOINTS[0].wrist);
  const reach = upperLen + foreLen;
  const thighLen = JOINTS[0].hip.distanceTo(JOINTS[0].knee);
  const shinLen = JOINTS[0].knee.distanceTo(JOINTS[0].ankle);

  function pose(depth, rep) {
    const s2 = solveBody(poseName, depth, rep);
    const q = new Array(1 + 2 * PER_SIDE);
    const at = new Array(1 + 2 * PER_SIDE); // world position of each segment's root
    // The trunk leans side on. A twist turns the chest about the spine
    // while the pelvis stays put: q[0] is the chest, pelvis the hips (the
    // skin blends between them up the spine).
    //
    // A bending trunk (LimberFox's spine moves) turns the pelvis and the
    // chest apart about the low back, and the chest can also bend sideways
    // (+ toward the near side, the model's left).
    const pelvis = rotX(s2.pelvisLean ?? s2.lean);
    let chest = s2.chestLean != null && s2.chestLean !== s2.lean ? rotX(s2.chestLean) : pelvis;
    if (s2.twist) chest = chest.clone().multiply(rotY(s2.twist));
    if (s2.sideBend) chest = chest.clone().multiply(rotZ(-s2.sideBend));
    q[0] = chest;
    at[0] = world(s2.hip);
    const lumbar = v3(LUMBAR_REST).sub(v3(HIP_MID)).applyQuaternion(pelvis).add(at[0]);
    const onChest = rest => v3(rest).sub(v3(LUMBAR_REST)).applyQuaternion(chest).add(lumbar);
    // The head nods (+ chin down), turns (+ toward the near side) and tilts
    // (+ near ear down) about the top of the neck, and a chin tuck glides it
    // straight back.
    const hd = s2.head ?? {};
    const headQ = chest.clone().multiply(rotX(hd.nod ?? 0)).multiply(rotY(hd.turn ?? 0)).multiply(rotZ(-(hd.tilt ?? 0)));
    const neck = onChest(NECK_REST);
    const tuck = new Vector3(0, 0, -(hd.tuck ?? 0)).applyQuaternion(chest);
    const onHead = rest => v3(rest).sub(v3(NECK_REST)).applyQuaternion(headQ).add(neck).add(tuck);

    // Legs: from each hip to the ankle the side-on pose gives, set out to
    // the side by the stance width, the knee bending toward the front of the
    // leg (and out, for a squat).
    s2.legs.forEach((leg, side) => {
      const out = side === 0 ? 1 : -1;
      const j = JOINTS[side];
      const thigh = segId(side, SEG.thigh);
      const shin = segId(side, SEG.shin);
      const foot = segId(side, SEG.foot);
      const hip = j.hip.clone().sub(rootRest(0)).applyQuaternion(pelvis).add(at[0]);
      const want = world(leg.ankle, j.hip.x + out * (leg.width ?? 0));
      const toAnkle = want.clone().sub(hip);
      const d = Math.min(toAnkle.length(), thighLen + shinLen - 1e-4);
      const dir = toAnkle.normalize();
      // The knee's way: off the hip→ankle line in the side-on pose, or the
      // front of the thigh when the leg is straight.
      const h2 = leg.hip;
      const line = [leg.ankle[0] - h2[0], leg.ankle[1] - h2[1]];
      const ll = Math.hypot(...line) || 1;
      const k2 = [leg.knee[0] - h2[0], leg.knee[1] - h2[1]];
      const along2 = (k2[0] * line[0] + k2[1] * line[1]) / (ll * ll);
      let off = [k2[0] - line[0] * along2, k2[1] - line[1] * along2];
      if (Math.hypot(...off) < 0.01) off = [Math.cos(leg.thigh), Math.sin(leg.thigh)];
      const offLen = Math.hypot(...off);
      const pole = world([off[0] / offLen, off[1] / offLen], out * (leg.kneeOut ?? 0));
      pole.sub(dir.clone().multiplyScalar(pole.dot(dir)));
      if (pole.lengthSq() < 1e-8) pole.set(0, 0, 1);
      pole.normalize();
      const a = (thighLen * thighLen - shinLen * shinLen + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, thighLen * thighLen - a * a));
      const knee = hip.clone().add(dir.clone().multiplyScalar(a)).add(pole.clone().multiplyScalar(h));
      const ankle = hip.clone().add(dir.clone().multiplyScalar(d));
      const front = new Vector3(0, 0, 1);
      q[thigh] = frameRotation(j.knee.clone().sub(j.hip), front, knee.clone().sub(hip), pole);
      at[thigh] = hip;
      q[shin] = frameRotation(j.ankle.clone().sub(j.knee), front, ankle.clone().sub(knee), pole);
      at[shin] = knee;
      q[foot] = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -out * (leg.toes ?? 0)).multiply(rotX(leg.foot));
      at[foot] = ankle;
    });

    // A shrug lifts both shoulders up the trunk (see skinBody for the skin).
    // Protraction slides them forward round the ribs (− draws them back).
    const lift = new Vector3(0, s2.shrug ?? 0, s2.protract ?? 0).applyQuaternion(q[0]);

    // Arms: reach from the shoulder toward the wrist the pose asks for.
    const sides = s2.arms.map((arm, side) => {
      const j = JOINTS[side];
      const out = side === 0 ? 1 : -1;
      const shoulder = onChest(j.shoulder).add(lift);
      const offset = world([arm.wrist[0] - arm.shoulder[0], arm.wrist[1] - arm.shoulder[1]], out * arm.side);
      let wrist = shoulder.clone().add(offset);
      // Side offsets are from the shoulder as it stands; keep them in reach.
      const toWrist = wrist.clone().sub(shoulder);
      const d = Math.min(toWrist.length(), reach - 1e-4);
      const dir = toWrist.normalize();
      wrist = shoulder.clone().add(dir.clone().multiplyScalar(d));
      const pole = world([arm.pole[0], arm.pole[1]], out * (arm.pole[2] ?? 0));
      pole.sub(dir.clone().multiplyScalar(pole.dot(dir)));
      if (pole.lengthSq() < 1e-8) pole.set(out, 0, 0);
      pole.normalize();
      const a = (upperLen * upperLen - foreLen * foreLen + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, upperLen * upperLen - a * a));
      const elbow = shoulder.clone().add(dir.clone().multiplyScalar(a)).add(pole.clone().multiplyScalar(h));
      const back = new Vector3(0, 0, -1);
      const qUpper = frameRotation(j.elbow.clone().sub(j.shoulder), back, elbow.clone().sub(shoulder), pole);
      const qFore = frameRotation(j.wrist.clone().sub(j.elbow), back, wrist.clone().sub(elbow), pole);
      const upper = segId(side, SEG.upper);
      const fore = segId(side, SEG.fore);
      const hand = segId(side, SEG.hand);
      q[upper] = qUpper;
      at[upper] = shoulder;
      q[fore] = qFore;
      at[fore] = elbow;
      q[hand] = qFore;
      at[hand] = wrist;
      let grip = j.knuckle.clone().sub(j.wrist).multiplyScalar(0.55).applyQuaternion(qFore).add(wrist);
      let handle = null;
      let twistAxis = null;
      let twistAngle = 0;
      if (arm.thumb) {
        // Holding something: the hand carries on from the forearm, turned
        // so the thumb points where the grip needs it, and the forearm
        // twists along its length to meet it (like a real one turning
        // palm-forward to palm-down).
        const restThumb = new Vector3(out, 0, 0);
        const foreDir = wrist.clone().sub(elbow).normalize();
        const wantThumb = world([arm.thumb[0], arm.thumb[1]], out * arm.thumb[2]);
        const qHand = frameRotation(j.knuckle.clone().sub(j.wrist), restThumb, foreDir, wantThumb);
        const flat = v => v.clone().sub(foreDir.clone().multiplyScalar(v.dot(foreDir))).normalize();
        const ft = flat(restThumb.clone().applyQuaternion(qFore));
        const ht = flat(restThumb.clone().applyQuaternion(qHand));
        twistAxis = foreDir;
        twistAngle = Math.atan2(new Vector3().crossVectors(ft, ht).dot(foreDir), ft.dot(ht));
        // A bent wrist (wrist curls, the bench dip's hands over the edge)
        // tips the hand about the side-to-side axis at the wrist.
        if (arm.wristBend) qHand.premultiply(rotX(arm.wristBend));
        q[hand] = qHand;
        const mirrorX = v => (side ? new Vector3(-v.x, v.y, v.z) : v.clone());
        grip = mirrorX(HANDLE_REST).sub(j.wrist).applyQuaternion(qHand).add(wrist);
        handle = mirrorX(HANDLE_ALONG).applyQuaternion(qHand);
      }
      // The fingertips, for views that draw the skeleton.
      const tip = j.knuckle.clone().sub(j.wrist).multiplyScalar(1.9).applyQuaternion(q[hand]).add(wrist);
      return { shoulder, elbow, wrist, grip, tip, handle, armDir: dir, twistAxis, twistAngle, gripping: Boolean(arm.thumb) && !arm.open, curl: arm.curl ?? 0 };
    });

    // A side plank: the pose is built lying on the back, then rolled onto
    // the near side and tipped up about the near ankle until the near elbow
    // is as low as it, both resting on the floor.
    // Points the skin and the skeleton views need: the bend and the head.
    const toes = [0, 1].map(side => v3(side ? mirror(TOE_REST) : TOE_REST).sub(JOINTS[side].ankle).applyQuaternion(q[segId(side, SEG.foot)]).add(at[segId(side, SEG.foot)]));
    const points = { lumbar, neck, crown: onHead(CROWN_REST), head: onHead(HEAD_REST), nose: onHead(NOSE_REST), toes };
    const extra = { turns: [pelvis, headQ], points: [lumbar, neck, points.crown, points.head, points.nose, ...toes], vectors: [lift, tuck] };
    // Lying on the near side (LimberFox's clamshell): the pose is built
    // lying on the back and rolled a quarter turn. true is LiftFox's side
    // plank, tipped up onto the elbow.
    if (s2.roll === "side") rollFlat(q, at, sides, extra);
    else if (s2.roll) rollOntoSide(q, at, sides, extra);

    const knees = [0, 1].map(s => at[segId(s, SEG.shin)]);
    const ankles = [0, 1].map(s => at[segId(s, SEG.foot)]);
    const hips = [0, 1].map(s => at[segId(s, SEG.thigh)]);
    const bending = Boolean(s2.bend || s2.sideBend || hd.nod || hd.turn || hd.tilt || hd.tuck || s2.roll === "side");
    return { q, pelvis, at, sides, knees, ankles, hips, lift, gear: gearFor(s2, sides, q[0], ankles), flat: s2, points, spine: bending ? { lumbar, neck, headQ, tuck } : null };
  }

  // Where the camera looks: the middle of the box the body moves through.
  const lo = new Vector3(Infinity, Infinity, Infinity);
  const hi = new Vector3(-Infinity, -Infinity, -Infinity);
  const moments = [[0, {}], [0.5, {}], [1, {}], [0, { air: 1 }], ...(POSE_SAMPLES[poseName] ?? []).map(r => [r.depth, r])];
  for (const [depth, rep] of moments) {
    const p = pose(depth, rep);
    const crown = p.points.crown;
    // Past the hands too, so a weight held overhead stays in frame.
    const reach = p.sides.map(s => s.grip.clone().add(s.armDir.clone().multiplyScalar(0.1)));
    // A machine's pivot too, so its levers stay in frame.
    const pivots = p.flat.gear.filter(g => g.pivot).map(g => world(g.pivot, 0));
    for (const pt of [crown, ...p.knees, ...p.ankles, ...p.hips, ...reach, ...pivots, ...p.sides.flatMap(s => [s.shoulder, s.wrist])]) {
      lo.min(pt);
      hi.max(pt);
    }
  }
  const focus = lo.clone().add(hi).multiplyScalar(0.5);
  const height = hi.y - Math.min(0, lo.y);
  const length = hi.z - lo.z;
  const props = pose(0, {}).flat.props.map(p => ({ center: [p.x ?? 0, p.center[1], p.center[0]], size: [p.width, p.size[1], p.size[0]], tilt: p.tilt ?? 0 }));
  const gearKinds = pose(0, {}).gear.map(g => g.kind);

  const walks = pose(0, {}).flat.travel != null;
  return { pose, props, focus, height, length, upright: height > length, gearKinds, walks, bind: bindBody, skin: skinBody };
}

// Roll a posed body (lying on its back, head toward −z) onto its near
// side, then tip it up about the near ankle until the near elbow comes down
// to the ankle's height, and set both on the floor. Everything is turned in
// place: segment turns and roots, the arms' points and directions, and the
// extra turns (the pelvis) and vectors (a shrug's lift) passed in.
const REST_ON_FLOOR = 0.05;
function rollOntoSide(q, at, sides, extra) {
  const roll = new Quaternion().setFromAxisAngle(Z, -Math.PI / 2);
  const ankle = at[segId(0, SEG.foot)].clone().applyQuaternion(roll);
  const elbow = sides[0].elbow.clone().applyQuaternion(roll);
  // Tip up about x through the ankle: solve for the elbow's height.
  const v = elbow.clone().sub(ankle);
  const heightAt = a => v.y * Math.cos(a) - v.z * Math.sin(a);
  let lo = -Math.PI / 3;
  let hi = Math.PI / 3;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (heightAt(mid) < 0) lo = mid;
    else hi = mid;
  }
  const turn = rotX((lo + hi) / 2).multiply(roll);
  const shift = new Vector3(0, REST_ON_FLOOR, 0).sub(ankle.clone().applyQuaternion(rotX((lo + hi) / 2)));
  const done = new Set();
  const point = p => {
    if (!p || done.has(p)) return;
    done.add(p);
    p.applyQuaternion(turn).add(shift);
  };
  const vector = d => {
    if (!d || done.has(d)) return;
    done.add(d);
    d.applyQuaternion(turn);
  };
  for (let i = 0; i < q.length; i++) {
    q[i] = turn.clone().multiply(q[i]);
    point(at[i]);
  }
  applyExtra(extra, turn, point, vector);
  for (const s of sides) {
    for (const p of [s.shoulder, s.elbow, s.wrist, s.grip, s.tip]) point(p);
    for (const d of [s.handle, s.armDir, s.twistAxis]) vector(d);
  }
}

// Turns, points and vectors outside the segments that a roll turns too.
function applyExtra(extra, turn, point, vector) {
  for (const t of extra.turns) t.premultiply(turn);
  for (const p of extra.points) point(p);
  for (const v of extra.vectors) vector(v);
}

// Roll a body lying on its back a quarter turn onto its near side, its
// spine at SIDE_LYING above the floor.
const SIDE_LYING = 0.16;
function rollFlat(q, at, sides, extra) {
  const turn = rotZ(-Math.PI / 2);
  const spineAt = extra.points[0].clone().applyQuaternion(turn);
  const shift = new Vector3(0, SIDE_LYING - spineAt.y, 0);
  const done = new Set();
  const point = p => {
    if (!p || done.has(p)) return;
    done.add(p);
    p.applyQuaternion(turn).add(shift);
  };
  const vector = d => {
    if (!d || done.has(d)) return;
    done.add(d);
    d.applyQuaternion(turn);
  };
  for (let i = 0; i < q.length; i++) {
    q[i] = turn.clone().multiply(q[i]);
    point(at[i]);
  }
  applyExtra(extra, turn, point, vector);
  for (const s of sides) {
    for (const p of [s.shoulder, s.elbow, s.wrist, s.grip, s.tip]) point(p);
    for (const d of [s.handle, s.armDir, s.twistAxis]) vector(d);
  }
}

// The weights, placed in the hands or where the pose says. A weight lies
// along x when it isn't turned; a gripped handle turns to run through the fist.
const along = dir => new Quaternion().setFromUnitVectors(X, dir.clone().normalize());
function gearFor(flat, sides, trunkQ, ankles) {
  return flat.gear.map(g => {
    const mid = sides[0].grip.clone().add(sides[1].grip).multiplyScalar(0.5);
    const gripping = sides.every(s => s.handle);
    let position;
    let quaternion = new Quaternion();
    if (g.at === "hands") position = mid;
    else if (g.at === "near") position = sides[0].grip.clone();
    // (A band between the feet runs from the far ankle to the near one.)
    else if (g.at === "ankles") position = g.between ? ankles[0].clone() : ankles[0].clone().add(ankles[1]).multiplyScalar(0.5);
    else position = world(g.at);
    if (g.kind === "kettlebell") position = (g.at === "near" ? sides[0].grip : mid).clone().add(sides[0].armDir.clone().multiplyScalar(0.12));
    // A weight that hangs straight down from the hands (held by the horns,
    // or cupped by its top end) whichever way the forearms point.
    if (g.drop) position = (g.at === "near" ? sides[0].grip : mid).clone().add(new Vector3(0, -g.drop, 0));
    // A plate under the feet (a leg press sled) tips the way a sloping pad does.
    if (g.tilt != null) quaternion = new Quaternion().setFromAxisAngle(X, g.tilt);
    if (g.along === "trunk") quaternion = trunkQ.clone().multiply(new Quaternion().setFromAxisAngle(Z, Math.PI / 2));
    // A bar held in both hands runs from fist to fist.
    if (gripping && g.at === "hands" && (g.kind === "barbell" || g.kind === "bar" || g.kind === "curlbar")) quaternion = along(sides[0].grip.clone().sub(sides[1].grip));
    // A dumbbell held palm-in lies front to back; in a gripping hand it runs
    // through the fist.
    if (g.along === "forward") quaternion = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
    if (g.at === "near" && sides[0].handle && (g.kind === "dumbbell" || g.kind === "barbell")) quaternion = along(sides[0].handle);
    const out = { kind: g.kind, position, quaternion };
    if (g.kind === "cable" || g.kind === "bandline" || g.kind === "towel") {
      // A cable, band or towel from its anchor (out to the side by x, or the far
      // hand) to the handle in one hand or both: the mesh is a unit-long
      // line along y, stretched and turned to fit.
      const end = g.at === "near" ? sides[0].grip : g.at === "far" ? sides[1].grip : g.at === "ankles" ? position : mid;
      const from = g.between ? (g.at === "ankles" ? ankles[1] : sides[1].grip).clone() : world(g.from, g.x ?? 0);
      const span = end.clone().sub(from);
      out.position = from.clone().add(span.clone().multiplyScalar(0.5));
      out.quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), span.clone().normalize());
      out.length = span.length();
      out.handle = end.clone();
    }
    if (g.kind === "dumbbells") {
      out.positions = sides.map(s => s.grip.clone());
      if (gripping) out.quaternions = sides.map(s => along(s.handle));
    }
    if (g.kind === "lever") {
      // Each lever hangs from the pivot, out at the hand's side, to its handle.
      out.levers = sides.map(s => ({ from: world(g.pivot, s.grip.x), to: s.grip.clone(), handle: s.handle?.clone() ?? new Vector3(1, 0, 0) }));
    }
    if (g.kind === "roller") {
      // A machine's padded roller across both legs, on an arm each side
      // from the pivot beside the knees.
      out.position = world(g.at, 0);
      out.arms = [1, -1].map(k => ({ from: world(g.pivot, k * g.x), to: world(g.at, k * g.x) }));
      out.width = 2 * g.x;
    }
    if (g.kind === "band") {
      // Hand, under the arm, round the back to the other side and out to
      // the other hand.
      const [armpit, back] = g.path;
      const x = sides.map(s => Math.abs(s.shoulder.x));
      out.points = [
        sides[0].grip.clone(),
        world(armpit, x[0] + 0.01),
        world(back, x[0] * 0.75),
        world(back, -x[1] * 0.75),
        world(armpit, -x[1] - 0.01),
        sides[1].grip.clone(),
      ];
    }
    return out;
  });
}

/** Moves every vertex (and normal) into the pose. Writes into outPos/outNorm. */
export function skinBody(rest, restNormals, binding, posed, outPos, outNorm) {
  const { segA, segB, blend, twist, digit, shrug, spine, head } = binding;
  const { q: quats, at, sides, lift, pelvis } = posed;
  // A bending trunk or a moving head: trunk vertices turn about the low
  // back, blending from the pelvis's turn to the chest's up the spine, and
  // the head's about the top of the neck.
  const bent = posed.spine && spine && head ? posed.spine : null;
  const lumbarRest = v3(LUMBAR_REST);
  const neckRest = v3(NECK_REST);
  const ph = new Vector3();
  const qh = new Quaternion();
  const twisting = pelvis && spine && !pelvis.equals(quats[0]);
  const shrugging = lift && shrug && lift.lengthSq() > 1e-8;
  const n = rest.length / 3;
  const roots = quats.map((_, seg) => rootRest(seg));
  const q = new Quaternion();
  const qa = new Quaternion();
  const qb = new Quaternion();
  const p = new Vector3();
  const nrm = new Vector3();
  // A forearm part-way along turns part of the way to the hand.
  let spineAt = 1;
  const segQuat = (seg, t, out) => {
    // A twisted trunk: the pelvis's turn, blending to the chest's up the spine.
    if (seg === 0 && twisting) return out.copy(pelvis).slerp(quats[0], spineAt);
    if (seg !== 0 && kindOf(seg) === SEG.fore) {
      const s = sides[sideOf(seg)];
      if (s.twistAxis && t > 0) return out.setFromAxisAngle(s.twistAxis, s.twistAngle * t).multiply(quats[seg]);
    }
    return out.copy(quats[seg]);
  };
  for (let v = 0; v < n; v++) {
    const i = v * 3;
    p.set(rest[i], rest[i + 1], rest[i + 2]);
    nrm.set(restNormals[i], restNormals[i + 1], restNormals[i + 2]);
    const a = segA[v];
    const b = segB[v];
    const w = blend[v];
    const t = twist ? twist[v] : 0;
    if (twisting) spineAt = spine[v];
    const hand = digit && digit[v] ? sides[p.x >= 0 ? 0 : 1] : null;
    const closing = hand ? (hand.gripping ? 1 : hand.curl) : 0;
    if (closing > 0) {
      // Close the hand, on the left hand's numbers.
      const flip = p.x < 0;
      if (flip) {
        p.x = -p.x;
        nrm.x = -nrm.x;
      }
      closeHand(digit[v], p, nrm, closing);
      if (flip) {
        p.x = -p.x;
        nrm.x = -nrm.x;
      }
    }
    if (a === b || w <= 0) segQuat(a, t, q);
    else if (w >= 1) segQuat(b, t, q);
    else q.copy(segQuat(a, t, qa)).slerp(segQuat(b, t, qb), w);
    // Turn around the root of the outer segment, which both sides share.
    const pivot = a === b ? a : b;
    if (bent && a === 0 && b === 0) {
      const h = head[v];
      if (h > 0) ph.copy(p).sub(neckRest).applyQuaternion(bent.headQ).add(bent.neck).add(bent.tuck);
      p.sub(lumbarRest).applyQuaternion(q).add(bent.lumbar);
      if (h > 0) {
        p.lerp(ph, h);
        q.slerp(qh.copy(bent.headQ), h);
      }
    } else {
      p.sub(roots[pivot]).applyQuaternion(q).add(at[pivot]);
    }
    nrm.applyQuaternion(q);
    if (shrugging) {
      // The arm's root is already lifted: a vertex blending from the trunk
      // into the upper arm takes its blend of that lift, and the rest of
      // the trunk takes its own share, so the skin stays joined.
      if (a === 0 && b === 0) p.addScaledVector(lift, shrug[v]);
      else if (a === 0 && kindOf(b) === SEG.upper) p.addScaledVector(lift, (1 - Math.min(1, Math.max(0, w))) * (shrug[v] - 1));
    }
    outPos[i] = p.x;
    outPos[i + 1] = p.y;
    outPos[i + 2] = p.z;
    outNorm[i] = nrm.x;
    outNorm[i + 1] = nrm.y;
    outNorm[i + 2] = nrm.z;
  }
}

/**
 * The trunk as two boxes, chest and pelvis, posed: eight world corners
 * each. For views that draw a simple figure from the skeleton (LimberFox's
 * front-on view).
 */
export function trunkBoxes(posed) {
  const corners = (lo, hi) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]);
  const place = (pts, q, from, to) => pts.map(c => v3(c).sub(v3(from)).applyQuaternion(q).add(to));
  return {
    chest: place(corners([-0.15, 1.0, -0.01], [0.15, 1.36, 0.19]), posed.q[0], LUMBAR_REST, posed.points.lumbar),
    pelvis: place(corners([-0.155, 0.76, 0.0], [0.155, 1.02, 0.18]), posed.pelvis, HIP_MID, posed.at[0]),
  };
}
