import { useMemo } from "react";

import { makeBody, trunkBoxes } from "../../lift/anatomy3d/bodyRig";

// A simple figure drawn from the 3D rig's skeleton, seen from the front or
// the side, for moves the side-on muscle drawing can't show: side bends,
// neck tilts and turns, knees dropping sideways, lying on the side. Each
// body part takes the colour of the muscle in it that's working or
// stretching hardest. Centimetres; svg y points down.

const RADIUS = { thigh: 7.2, shin: 5.2, foot: 3, upper: 4.6, fore: 3.8, hand: 2.6, neck: 4.6 };
const HEAD_R = 10.5;
const MUSCLES = {
  chest: ["pecMajor", "lats", "serratus"],
  pelvis: ["abs", "obliques", "lowerBack", "glutes"],
  upper: ["frontDelt", "sideDelt", "rearDelt", "biceps", "triceps"],
  fore: ["forearms"],
  hand: ["forearms"],
  thigh: ["quads", "hamstrings", "adductors", "hipFlexors"],
  shin: ["calves", "tibialis"],
  foot: [],
  neck: ["neck", "traps"],
};
const REST = "#dcd8ce";

const rigs = new Map();
function rigFor(options) {
  const key = JSON.stringify(options ?? {});
  if (!rigs.has(key)) rigs.set(key, makeBody(options));
  return rigs.get(key);
}

// World (metres) to the drawing: [x, y, depth toward the viewer].
// "head" looks along the body from beyond the head (for lying moves).
const projector = view =>
  view === "side" ? v => [v.z * 100, -v.y * 100, v.x * 100] : view === "head" ? v => [-v.x * 100, -v.y * 100, -v.z * 100] : v => [v.x * 100, -v.y * 100, v.z * 100];

function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = list => {
    const out = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}

// Every part of the figure at one moment, ready to sort and draw.
function partsAt(rig, view, depth, rep) {
  const P = projector(view);
  const posed = rig.pose(depth, rep);
  const parts = [];
  const limb = (kind, a, b) => {
    const [pa, pb] = [P(a), P(b)];
    parts.push({ kind, type: "limb", a: pa, b: pb, r: RADIUS[kind], depth: (pa[2] + pb[2]) / 2 });
  };
  posed.sides.forEach((s, side) => {
    limb("upper", s.shoulder, s.elbow);
    limb("fore", s.elbow, s.wrist);
    limb("hand", s.wrist, s.tip);
    limb("thigh", posed.hips[side], posed.knees[side]);
    limb("shin", posed.knees[side], posed.ankles[side]);
    limb("foot", posed.ankles[side], posed.points.toes[side]);
  });
  limb("neck", posed.points.neck, posed.points.head);
  const boxes = trunkBoxes(posed);
  for (const kind of ["chest", "pelvis"]) {
    const pts = boxes[kind].map(P);
    parts.push({ kind, type: "box", pts: hull(pts), depth: pts.reduce((t, q) => t + q[2], 0) / pts.length });
  }
  const head = P(posed.points.head);
  const nose = P(posed.points.nose);
  parts.push({ kind: "head", type: "head", at: head, nose, depth: head[2] });
  return { parts, knees: posed.knees.map(P), trunk: P(posed.points.lumbar) };
}

const frames = new Map();
// The drawing's frame: everything the figure reaches over the move.
function frameFor(rig, view, options) {
  const key = `${JSON.stringify(options)}|${view}`;
  if (frames.has(key)) return frames.get(key);
  const xs = [];
  const ys = [0];
  for (const d of [0, 0.25, 0.5, 0.75, 1]) {
    for (const stride of [0, 1]) {
      for (const at of [0, 0.25, 0.5, 0.75]) {
        for (const p of partsAt(rig, view, d, { stride, at }).parts) {
          const pts = p.type === "limb" ? [p.a, p.b] : p.type === "box" ? p.pts : [p.at];
          const r = p.type === "limb" ? p.r : p.type === "head" ? HEAD_R : 0;
          for (const q of pts) {
            xs.push(q[0] - r, q[0] + r);
            ys.push(q[1] - r, q[1] + r);
          }
        }
      }
    }
  }
  const P = projector(view);
  for (const pr of rig.props) {
    const [cx, cy, cz] = pr.center;
    const [w, h, d] = pr.size;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      const q = P({ x: cx + (sx * w) / 2, y: cy + (sy * h) / 2, z: cz + (sz * d) / 2 });
      xs.push(q[0]);
      ys.push(q[1]);
    }
  }
  const minX = Math.min(...xs) - 6;
  const maxX = Math.max(...xs) + 6;
  const minY = Math.min(...ys) - 4;
  const width = Math.max(150, maxX - minX);
  const view4 = [(minX + maxX - width) / 2, minY, width, 6 - minY];
  frames.set(key, view4);
  return view4;
}

/**
 * The move as a simple figure from the front (view "front") or the side.
 * colorOf(muscleId, level) colours each part by its busiest muscle.
 */
export default function FigureDemo2D({ movement, rep, efforts, colorOf, view = "front", label = "a move", note = "" }) {
  const rig = rigFor(movement.rigOptions);
  const frame = frameFor(rig, view, movement.rigOptions);
  const depth = rep.depth;
  const { stride, at } = rep;
  const { parts, knees, trunk } = useMemo(() => partsAt(rig, view, depth, { stride, at }), [rig, view, depth, stride, at]);
  const P = projector(view);

  const fillOf = kind => {
    let best = null;
    for (const id of MUSCLES[kind] ?? []) if (efforts[id] != null && (best == null || efforts[id] > efforts[best])) best = id;
    return best == null ? REST : colorOf(best, efforts[best]);
  };
  const sorted = [...parts].sort((a, b) => a.depth - b.depth);
  const [vx, vy, vw, vh] = frame;
  // Parts well behind the trunk are the far side: drawn lighter.
  const farAt = trunk[2] - 6;

  return (
    <svg className="lp-2d lb-figure2d" viewBox={`${vx} ${vy} ${vw} ${vh}`} style={{ aspectRatio: `${vw} / ${vh}`, maxHeight: "min(64vh, 440px)" }} role="img" aria-label={`${view === "side" ? "Side" : view === "head" ? "Head-end" : "Front"} view of ${label}. ${note}`}>
      <defs>
        <radialGradient id="lb-fig-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8fb8a4" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#8fb8a4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={vx + vw / 2} cy={1} rx={vw / 2 - 8} ry="5" fill="url(#lb-fig-glow)" />
      {rig.props.map((pr, i) => {
        const [cx, cy, cz] = pr.center;
        const [w, h, d] = pr.size;
        const a = P({ x: cx - w / 2, y: cy + h / 2, z: cz - d / 2 });
        const b = P({ x: cx + w / 2, y: cy - h / 2, z: cz + d / 2 });
        return <rect key={i} className="lp-prop" x={Math.min(a[0], b[0])} y={Math.min(a[1], b[1])} width={Math.abs(b[0] - a[0])} height={Math.abs(b[1] - a[1])} rx="1.5" />;
      })}
      <line className="lp-floor" x1={vx - 2} y1={0} x2={vx + vw + 2} y2={0} />
      {sorted.map((p, i) => {
        const far = p.depth < farAt;
        if (p.type === "limb") {
          return (
            <g key={i} className={far ? "lp-far" : undefined}>
              <line className="lb-fig-edge" x1={p.a[0]} y1={p.a[1]} x2={p.b[0]} y2={p.b[1]} strokeWidth={2 * p.r + 0.9} />
              <line x1={p.a[0]} y1={p.a[1]} x2={p.b[0]} y2={p.b[1]} strokeWidth={2 * p.r} stroke={fillOf(p.kind)} strokeLinecap="round" />
            </g>
          );
        }
        if (p.type === "box") return <polygon key={i} className="lb-fig-box" points={p.pts.map(q => `${q[0]},${q[1]}`).join(" ")} fill={fillOf(p.kind)} />;
        return (
          <g key={i}>
            <circle className="lp-base" cx={p.at[0]} cy={p.at[1]} r={HEAD_R * 0.82} />
            {p.nose[2] > p.at[2] - 2 && <circle className="lp-nose" cx={p.nose[0]} cy={p.nose[1]} r={HEAD_R * 0.26} />}
          </g>
        );
      })}
      {movement.band === "knees" && <line className="lp-band" x1={knees[0][0]} y1={knees[0][1]} x2={knees[1][0]} y2={knees[1][1]} />}
    </svg>
  );
}
