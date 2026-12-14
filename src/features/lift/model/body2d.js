// The 2D view for standing and lying exercises: the same muscle shapes as
// the push-up drawing, with the leg split at the knee, riding on the
// side-on pose from bodyPoses.js. Centimetres; svg y points down.

import { SHAPES as PUSHUP_SHAPES, FLOOR, HEAD_R, placeShape } from "./pushup2d.js";
import { POSE_SAMPLES, solveBody } from "./bodyPoses.js";

export { FLOOR, HEAD_R };

const NECK = 11;

// The push-up's leg runs ankle to hip as one bone with the knee at 0.49.
// Here the shin (ankle → knee) and thigh (knee → hip) are their own bones,
// so the same outlines are cut at the knee and stretched to each.
export const SHAPES = {
  ...PUSHUP_SHAPES,
  shin: [
    { muscle: null, base: true, pts: [[-0.02, -3.5], [0.4, -6.5], [0.86, -6.2], [1.05, -4.5], [1.1, 0], [1.05, 4.2], [0.86, 3.4], [0.3, 3.5], [-0.02, 3]] },
    { muscle: null, pts: [[0.1, 0.2], [0.61, 3.8], [0.96, 3.4], [0.92, 0], [0.2, -0.6]] },
    { muscle: "calves", pts: [[0.2, -2.6], [0.49, -6.8], [0.86, -6.6], [1.02, -2.8], [0.61, -0.2]] },
  ],
  thigh: [
    { muscle: null, base: true, pts: [[-0.08, -4.5], [0.41, -7.5], [0.9, -9], [1.04, -4], [1.0, 8.5], [0.57, 8.2], [0.06, 4.8], [-0.1, 0]] },
    { muscle: "hamstrings", pts: [[0.06, -3.4], [0.41, -7.4], [0.88, -8.6], [0.98, -1.4], [0.25, -0.4]] },
    { muscle: "quads", pts: [[0.04, 3.8], [0.53, 8.6], [0.94, 8.4], [0.98, 0.6], [0.53, -0.2], [0.12, -0.6]], lines: [[0.25, 2.4, 0.92, 4.8]] },
  ],
  // A foot standing on the floor: heel (0) to toes (1), +v up from the sole.
  sole: [
    { muscle: null, base: true, pts: [[0, 0.4], [-0.03, 4], [0.12, 8.5], [0.32, 8], [0.62, 4.4], [0.95, 2.4], [1.02, 0.6], [0.5, -0.1]] },
  ],
};

const m2cm = ([f, u]) => [f * 100, FLOOR - u * 100];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const norm = a => mul(a, 1 / (Math.hypot(a[0], a[1]) || 1));
// (f, u) direction to svg (y down).
const svgDir = ([f, u]) => [f, -u];
// The side of a bone its front faces: for leg and trunk bones, turned from
// the bone's direction toward where the person faces.
const frontOf = (from, to) => {
  const d = norm(sub(to, from));
  return [-d[1], d[0]];
};

function legBones(leg) {
  const [ankle, knee, hip, heel, toe] = [leg.ankle, leg.knee, leg.hip, leg.heel, leg.toe].map(m2cm);
  const along = norm(sub(toe, heel));
  return {
    sole: { from: heel, to: toe, front: [along[1], -along[0]] },
    shin: { from: ankle, to: knee, front: frontOf(ankle, knee) },
    thigh: { from: knee, to: hip, front: frontOf(knee, hip) },
  };
}

function armBones(arm, fullGrip = 17) {
  // Curled fingers (a fist, a hook) shorten the hand.
  const gripLen = fullGrip * (1 - 0.5 * (arm.curl ?? 0));
  const [shoulder, elbow, wrist] = [arm.shoulder, arm.elbow, arm.wrist].map(m2cm);
  // The biceps side faces away from where the elbow points.
  const pole = norm(svgDir(arm.pole));
  const front = (from, to) => {
    const d = norm(sub(to, from));
    const p = sub(mul(pole, -1), mul(d, -pole[0] * d[0] - pole[1] * d[1]));
    const n = Math.hypot(p[0], p[1]);
    return n > 1e-6 ? mul(p, 1 / n) : [d[1], -d[0]];
  };
  const foreDir = norm(sub(wrist, elbow));
  // A bent wrist tips the hand off the forearm's line, the way the 3D rig
  // turns it (+ tips the fingers down when they point forward).
  const b = arm.wristBend ?? 0;
  const handDir = [foreDir[0] * Math.cos(b) - foreDir[1] * Math.sin(b), foreDir[0] * Math.sin(b) + foreDir[1] * Math.cos(b)];
  const hand = add(wrist, mul(handDir, gripLen));
  return {
    upper: { from: shoulder, to: elbow, front: front(shoulder, elbow) },
    fore: { from: elbow, to: wrist, front: front(elbow, wrist) },
    hand: { from: wrist, to: hand, front: front(wrist, hand) },
    grip: add(wrist, mul(handDir, gripLen * 0.5)),
    dir: handDir,
  };
}

/**
 * The 2D body for a pose from bodyPoses.js. pose(depth, rep) gives the near
 * and far bones, the head, weights and the neck; view is the drawing's frame.
 */
export function makeBody2d({ pose: name, pose2d } = {}) {
  // A pose side on can't show (a side plank faces the viewer) has a 2D
  // stand-in of its own.
  const poseName = pose2d ?? name;
  function pose(depth, rep) {
    const b = solveBody(poseName, depth, rep);
    const hip = m2cm(b.hip);
    const up = norm(svgDir(b.up));
    const front = norm(svgDir(b.front));
    // A shrug or protraction moves the arms; the trunk and the head stay
    // where they are.
    const shoulder = sub(sub(m2cm(b.shoulder), mul(up, (b.shrug ?? 0) * 100)), mul(front, (b.protract ?? 0) * 100));
    // A bent trunk is drawn as an arc from hip to shoulder; its outlines
    // face away from the chord.
    const bend = b.bend ?? 0;
    const chord = norm(sub(shoulder, hip));
    let torsoFront = front;
    if (bend) {
      const c = [-chord[1], chord[0]];
      torsoFront = c[0] * front[0] + c[1] * front[1] >= 0 ? c : mul(c, -1);
    }
    // The head: up the neck from the shoulders, nodding (+ chin down) about
    // the neck's base and gliding back with a chin tuck.
    const hd = b.head ?? {};
    const nod = hd.nod ?? 0;
    const neckUp = norm(add(mul(up, Math.cos(nod)), mul(front, Math.sin(nod))));
    const faceDir = norm(sub(mul(front, Math.cos(nod)), mul(up, Math.sin(nod))));
    const neckBase = add(shoulder, mul(front, -(hd.tuck ?? 0) * 100));
    const head = add(add(neckBase, mul(neckUp, NECK + HEAD_R * 0.6)), mul(faceDir, 1.5));
    // The nose, for apps that draw a face: it swings toward the viewer as
    // the head turns.
    const face = { nose: add(head, mul(faceDir, HEAD_R * 0.95 * Math.cos(hd.turn ?? 0))), dir: faceDir, turn: hd.turn ?? 0, neck: neckBase };
    const near = { ...legBones(b.legs[0]), ...armBones(b.arms[0]), torso: { from: hip, to: shoulder, front: torsoFront, bend } };
    const far = { ...legBones(b.legs[1]), ...armBones(b.arms[1]) };
    const gear = b.gear.map(g => {
      // Hanging straight down from the hands, or out past the fist.
      if (g.drop) return { kind: g.kind, at: add(near.grip, [0, g.drop * 100 + (g.kind === "kettlebell" ? 6 : 0)]) };
      if (g.kind === "kettlebell") return { kind: g.kind, at: add(near.grip, mul(near.dir, 11)) };
      // On the legs: a band to the ankles, a machine's roller on the shins.
      if (g.at === "ankles") return { kind: g.kind, at: near.shin.from, from: g.between ? far.shin.from : m2cm(g.from), fromFar: g.between };
      // A leg press sled's plate, tipped like a sloping pad.
      if (g.kind === "sled") return { kind: g.kind, at: m2cm(g.at), tilt: (g.tilt * 180) / Math.PI };
      if (g.kind === "roller") return { kind: g.kind, at: m2cm(g.at), pivot: m2cm(g.pivot) };
      if (g.kind === "cable" || g.kind === "bandline" || g.kind === "towel") {
        // To one hand or both; from an anchor, or (a band held between the
        // hands) from the far hand. A far-hand cable is drawn with the far side.
        if (g.at === "far") return { kind: g.kind, far: far.grip, fromFar: m2cm(g.from) };
        return { kind: g.kind, at: near.grip, from: g.between ? far.grip : m2cm(g.from), fromFar: g.between };
      }
      if (g.kind === "band") return { kind: g.kind, at: near.grip, far: far.grip, path: g.path.map(m2cm) };
      if (g.kind === "lever") return { kind: g.kind, at: near.grip, far: far.grip, pivot: m2cm(g.pivot) };
      if (g.at === "near") return { kind: g.kind, at: near.grip };
      if (g.at === "hands") return { kind: g.kind, at: near.grip, far: far.grip };
      return { kind: g.kind, at: m2cm(g.at) };
    });
    return { near, far, head, up: neckUp, face, gear, travel: b.travel };
  }

  // Benches and walls, as svg rectangles.
  // A sloping pad (tilt) turns about its centre, the way the trunk leans.
  const props = solveBody(poseName, 0, {}).props.map(p => ({
    x: (p.center[0] - p.size[0] / 2) * 100,
    y: FLOOR - (p.center[1] + p.size[1] / 2) * 100,
    w: p.size[0] * 100,
    h: p.size[1] * 100,
    cx: p.center[0] * 100,
    cy: FLOOR - p.center[1] * 100,
    tilt: ((p.tilt ?? 0) * 180) / Math.PI,
  }));

  // The frame: every outline over the rep (and in the air, for a jump).
  const xs = [];
  const ys = [FLOOR];
  const moments = [[0, {}], [0.25, {}], [0.5, {}], [0.75, {}], [1, {}], [0, { air: 1 }], ...(POSE_SAMPLES[poseName] ?? []).map(r => [r.depth, r])];
  for (const [depth, rep] of moments) {
    const { near, far, head, gear } = pose(depth, rep);
    for (const bones of [near, far]) {
      for (const [name, bone] of Object.entries(bones)) {
        if (!SHAPES[name]) continue;
        for (const shape of SHAPES[name]) {
          for (const p of placeShape(shape, bone)) {
            xs.push(p[0]);
            ys.push(p[1]);
          }
        }
      }
    }
    xs.push(head[0] + HEAD_R, head[0] - HEAD_R);
    ys.push(head[1] - HEAD_R);
    for (const g of gear) {
      const r = gearRadius(g.kind);
      const at = g.at ?? g.far;
      xs.push(at[0] - r, at[0] + r);
      ys.push(at[1] - r);
      for (const end of [g.from, g.fromFar]) {
        if (!Array.isArray(end)) continue;
        xs.push(end[0]);
        ys.push(end[1]);
      }
    }
  }
  for (const p of props) {
    const t = (p.tilt * Math.PI) / 180;
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const x = (dx * p.w) / 2;
      const y = (dy * p.h) / 2;
      xs.push(p.cx + x * Math.cos(t) - y * Math.sin(t));
      ys.push(p.cy + x * Math.sin(t) + y * Math.cos(t));
    }
  }
  const minX = Math.min(...xs) - 4;
  const maxX = Math.max(...xs) + 4;
  const minY = Math.min(...ys) - 3;
  const width = Math.max(210, maxX - minX);
  const view = [(minX + maxX - width) / 2, minY, width, FLOOR + 6 - minY];
  return { pose, props, view };
}

/** How big each weight is drawn, side on (cm). */
export function gearRadius(kind) {
  return kind === "barbell" ? 22.5 : kind === "kettlebell" ? 9 : kind === "bar" || kind === "cable" || kind === "curlbar" ? 1.8 : kind === "bandline" || kind === "towel" ? 0 : kind === "band" || kind === "lever" ? 2.2 : kind === "roller" ? 4.5 : kind === "sled" ? 22 : 5.5;
}
