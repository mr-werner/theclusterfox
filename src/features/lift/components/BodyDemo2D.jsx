import { useMemo } from "react";

import { FLOOR, HEAD_R, SHAPES, gearRadius, makeBody2d } from "../model/body2d";
import { FLOOR_MARK_GAP } from "../model/bodyPoses";
import { placeLines, placeShape, smoothPath } from "../model/pushup2d";
import { effortCss } from "../data/activation";

// Far limbs sit a little up and back, drawn darker, so the near side reads first.
const FAR = [1.6, -2.2];
const shift = (pts, [dx, dy]) => pts.map(([x, y]) => [x + dx, y + dy]);

// Muscles with no outline of their own colour a neighbour's: the rear
// shoulder sits behind the side shoulder, so the back of the shoulder shows
// whichever works harder. The hip flexors show on the front of the thigh.
const ALSO = { sideDelt: "rearDelt", quads: "hipFlexors" };
const levelOf = (efforts, muscle) => Math.max(efforts[muscle] ?? 0, efforts[ALSO[muscle]] ?? 0);
const pickOf = (efforts, muscle) => ((efforts[ALSO[muscle]] ?? 0) > (efforts[muscle] ?? 0) ? ALSO[muscle] : muscle);

function Bone({ name, bone, efforts, far, onPick, colorOf }) {
  return SHAPES[name].map((shape, i) => {
    let pts = placeShape(shape, bone);
    if (far) pts = shift(pts, FAR);
    const level = shape.muscle ? levelOf(efforts, shape.muscle) : 0;
    const cls = shape.base ? "lp-base" : shape.muscle ? "lp-muscle" : "lp-plain";
    const lines = shape.lines ? placeLines(shape, bone).map(l => (far ? shift(l, FAR) : l)) : [];
    return (
      <g key={i} onClick={shape.muscle && onPick ? () => onPick(pickOf(efforts, shape.muscle)) : undefined}>
        <path className={cls} d={smoothPath(pts)} style={shape.muscle ? { fill: colorOf(pickOf(efforts, shape.muscle), level) } : undefined} />
        {lines.map(([a, b], k) => (
          <line key={k} className="lp-fibre" x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
        ))}
      </g>
    );
  });
}

// A weight, side on: a plate for the barbell, a small disc for a dumbbell,
// a bell for the kettlebell. A band runs from the hand round the back; a
// machine's lever swings down from its pivot to the handle; a cable runs
// from its anchor to the handle.
function Gear({ kind, at, path, pivot, from, tilt }) {
  const r = gearRadius(kind);
  if (kind === "sled") {
    // A leg press sled's plate under the feet, tipped up its rail.
    return <rect className="lp-gear lp-gear-sled" x={at[0] - 2.5} y={at[1] - 18} width={5} height={36} rx={1.2} transform={`rotate(${tilt} ${at[0]} ${at[1]})`} />;
  }
  if (kind === "band") {
    const pts = [at, ...path].map(p => p.join(",")).join(" ");
    return <polyline className="lp-band" points={pts} />;
  }
  if (kind === "cable" || kind === "bandline" || kind === "towel") {
    return (
      <g className={`lp-gear lp-gear-${kind}`}>
        <line x1={from[0]} y1={from[1]} x2={at[0]} y2={at[1]} />
        {r > 0 && <circle cx={at[0]} cy={at[1]} r={r} />}
      </g>
    );
  }
  if (kind === "lever" || kind === "roller") {
    return (
      <g className="lp-gear lp-gear-lever">
        <line className="lp-lever" x1={pivot[0]} y1={pivot[1]} x2={at[0]} y2={at[1]} />
        <circle cx={at[0]} cy={at[1]} r={r} />
      </g>
    );
  }
  return (
    <g className={`lp-gear lp-gear-${kind}`}>
      <circle cx={at[0]} cy={at[1]} r={r} />
      <circle className="lp-gear-hub" cx={at[0]} cy={at[1]} r={kind === "barbell" ? 2.2 : 1.4} />
    </g>
  );
}

const rigs = new Map();
function rigFor(options) {
  const key = JSON.stringify(options ?? {});
  if (!rigs.has(key)) rigs.set(key, makeBody2d(options));
  return rigs.get(key);
}

const redByEffort = (_muscle, level) => effortCss(level);

/**
 * A side-on squat, hinge or bridge drawn in muscle shapes; working muscles
 * fill red. colorOf(muscleId, level), glow and note let another app (LimberFox)
 * colour it its own way; face draws a nose so head moves show.
 */
export default function BodyDemo2D({ depth, rep, efforts, onPick, options, label = "an exercise", colorOf = redByEffort, glow = "#ff2a1a", note = "Working muscles turn red.", face = false }) {
  const rig = rigFor(options);
  const air = rep?.air ?? 0;
  const at = rep?.at;
  const stride = rep?.stride;
  const pose = useMemo(() => rig.pose(depth, { air, at, stride }), [rig, depth, air, at, stride]);
  const [vx, vy, vw, vh] = rig.view;
  const { near, far, head, up, gear, travel, face: facing } = pose;
  // When the view walks along with the person, marks on the floor slide
  // back under them so the walking shows.
  const marks = [];
  if (travel != null) {
    const gap = FLOOR_MARK_GAP * 100;
    for (let x = vx - (((travel * 100 + vx) % gap) + gap) % gap; x < vx + vw; x += gap) marks.push(x);
  }
  const neckEnd = [head[0] - up[0] * HEAD_R * 0.7, head[1] - up[1] * HEAD_R * 0.7];
  const limbs = ["sole", "shin", "thigh"];
  const arm = ["hand", "fore", "upper"];
  // A one-arm move: the far arm only holds you up, so it stays grey. A
  // one-leg move (the towel curl's foot) greys the far leg the same way.
  const farArm = options?.oneArm ? {} : efforts;
  const farLeg = options?.oneLeg ? {} : efforts;

  return (
    <svg
      className="lp-2d"
      viewBox={`${vx} ${vy} ${vw} ${vh}`}
      style={{ aspectRatio: `${vw} / ${vh}`, maxHeight: "min(64vh, 460px)" }}
      role="img"
      aria-label={`Side view of ${label}. ${note}`}
    >
      <defs>
        <radialGradient id="lp-floor-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={glow} stopOpacity="0.35" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={vx + vw / 2} cy={FLOOR + 1} rx={vw / 2 - 10} ry="5" fill="url(#lp-floor-glow)" />
      <line className="lp-floor" x1={vx - 2} y1={FLOOR} x2={vx + vw + 2} y2={FLOOR} />
      {marks.map(x => <line key={x} className="lp-floor-mark" x1={x} y1={FLOOR} x2={x + 14} y2={FLOOR} />)}
      {rig.props.map((p, i) => (
        <rect key={i} className="lp-prop" x={p.x} y={p.y} width={p.w} height={p.h} rx="1.5" transform={p.tilt ? `rotate(${p.tilt} ${p.cx} ${p.cy})` : undefined} />
      ))}

      <g className="lp-far">
        {limbs.map(n => <Bone key={n} name={n} bone={far[n]} efforts={farLeg} far colorOf={colorOf} />)}
        {arm.map(n => <Bone key={n} name={n} bone={far[n]} efforts={farArm} far colorOf={colorOf} />)}
      </g>
      {gear.filter(g => g.far && g.kind !== "barbell").map((g, i) => (
        <g key={`f${i}`} className={g.kind === "band" || g.kind === "lever" ? "lp-far" : undefined}>
          <Gear kind={g.kind} at={shift([g.far], FAR)[0]} path={g.path && shift(g.path, FAR)} pivot={g.pivot && shift([g.pivot], FAR)[0]} from={Array.isArray(g.fromFar) ? shift([g.fromFar], FAR)[0] : undefined} />
        </g>
      ))}

      {gear.filter(g => g.kind === "barbell").map((g, i) => <Gear key={`b${i}`} kind={g.kind} at={g.at} />)}
      {limbs.map(n => <Bone key={n} name={n} bone={near[n]} efforts={efforts} colorOf={colorOf} onPick={n === "sole" ? undefined : onPick} />)}
      <line className="lp-neck" x1={facing.neck[0]} y1={facing.neck[1]} x2={neckEnd[0]} y2={neckEnd[1]} style={efforts.neck != null ? { stroke: colorOf("neck", efforts.neck) } : undefined} />
      <Bone name="torso" bone={near.torso} efforts={efforts} colorOf={colorOf} onPick={onPick} />
      <circle className="lp-base" cx={head[0]} cy={head[1]} r={HEAD_R * 0.82} />
      {/* A nose, so a nod or a turn of the head shows. */}
      {face && <circle className="lp-nose" cx={facing.nose[0]} cy={facing.nose[1]} r={HEAD_R * 0.26} />}
      {/* The band passes under the near arm, so it goes on before it. */}
      {gear.filter(g => g.kind === "band").map((g, i) => <Gear key={`band${i}`} {...g} />)}
      {arm.map(n => <Bone key={n} name={n} bone={near[n]} efforts={efforts} colorOf={colorOf} onPick={n === "hand" ? undefined : onPick} />)}
      {gear.filter(g => g.at && g.kind !== "barbell" && g.kind !== "band").map((g, i) => (
        <Gear key={`n${i}`} {...g} from={g.fromFar === true ? shift([g.from], FAR)[0] : g.from} />
      ))}
    </svg>
  );
}
