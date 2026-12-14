// LimberFox's moving demos: each move that the side-on body can show gets a
// pose (from LiftFox's POSES, or one of LimberFox's own in ./poses.js), a
// timing, and the muscles it stretches and works. LiftFox's 2D drawing and
// 3D anatomy draw them; the colours here are LimberFox's calm ones: dusty
// blue for a muscle being lengthened, sage for one doing the work.
import { MOVEMENTS, MUSCLE_CATALOGUE } from "../../lift/data/activation.js";
import { POSES } from "../../lift/model/bodyPoses.js";
import "./poses.js";

const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// The 3D body has the shin's front muscle too; the 2D drawing has no shape
// for it, so it shows in the list and the 3D view only.
const EXTRA = {
  tibialis: { id: "tibialis", name: "Shin", detail: "Tibialis anterior", group: "calves", match: /tibialis anterior/ },
  neck: { id: "neck", name: "Neck", detail: "Deep neck flexors and extensors", group: "traps", match: /longus (colli|capitis)|splenius|semispinalis capitis|sternocleidomastoid|levator scapulae|scalen/ },
};
const muscleOf = id => MUSCLE_CATALOGUE[id] ?? EXTRA[id];

const STRETCH_PHASES = ["Easing in", "Hold and breathe", "Easing out", "Relax"];

// A held stretch: ease in, stay and breathe, ease out, rest a beat. Slow on
// purpose; the clock runs at real speed.
function stretchClock(cycleMs, alternate) {
  return ms => {
    const t = ((ms % cycleMs) + cycleMs) % cycleMs;
    const x = t / cycleMs;
    const stride = alternate ? Math.floor((((ms % (2 * cycleMs)) + 2 * cycleMs) % (2 * cycleMs)) / cycleMs) : undefined;
    let rep;
    if (x < 0.25) rep = { depth: ease(x / 0.25), phase: 0, at: x };
    else if (x < 0.7) rep = { depth: 1, phase: 1, at: x };
    else if (x < 0.9) rep = { depth: 1 - ease((x - 0.7) / 0.2), phase: 2, at: x };
    else rep = { depth: 0, phase: 3, at: x };
    return { ...rep, stride, pressing: rep.phase === 1, label: STRETCH_PHASES[rep.phase] };
  };
}

// Flowing moves (rocks, rotations, reaches) and reps run LiftFox's rep
// clock with their own phase names.
const FLOW = (go, back) => [go, "Pause", back, "Reset"];

/**
 * Every animated move, by LimberFox move id. kind is "stretch" (a slow hold),
 * "flow" or "rep" (LiftFox's rep clock) or "hold" (a still pose). stretch
 * and work map muscle ids to how strongly each is involved (0 to 1).
 */
const SPECS = {
  // On hands and knees
  "childs-pose": { pose: "lbChildsPose", kind: "stretch", cycleMs: 9000, stretch: { lats: 0.8, lowerBack: 0.7, glutes: 0.4 } },
  "frog-rock": { pose: "lbFrogRock", kind: "flow", cycleMs: 4200, phases: FLOW("Rocking back", "Rocking forward"), stretch: { adductors: 0.9, glutes: 0.3 } },
  "wrist-rocks": { pose: "lbWristRocks", kind: "flow", cycleMs: 3600, phases: FLOW("Rocking forward", "Rocking back"), stretch: { forearms: 0.8 }, work: { serratus: 0.3 } },
  "thread-needle": { pose: "lbThreadNeedle", kind: "flow", cycleMs: 5200, phases: FLOW("Threading under", "Opening up"), stretch: { rearDelt: 0.7, traps: 0.6 }, work: { obliques: 0.3 } },
  "quadruped-rotation": { pose: "lbQuadRotation", kind: "flow", cycleMs: 4600, phases: FLOW("Turning open", "Turning back"), stretch: { pecMajor: 0.5, obliques: 0.5 }, work: { traps: 0.4 } },
  "bird-dog": { lift: "birdDog", kind: "rep", work: { glutes: 0.6, lowerBack: 0.5, abs: 0.4, traps: 0.3 } },
  "prone-ytw": { lift: "proneYRaise", kind: "rep", work: { traps: 0.8, rearDelt: 0.6, lowerBack: 0.3 } },
  "reverse-snow-angel": { pose: "lbReverseSnowAngel", kind: "rep", cycleMs: 4400, phases: FLOW("Sweeping up", "Sweeping down"), work: { traps: 0.7, rearDelt: 0.6, lowerBack: 0.4 } },

  // Kneeling and lunging
  "half-kneeling-hip-flexor": { pose: "lbHalfKneeling", kind: "stretch", cycleMs: 8000, stretch: { hipFlexors: 0.9 }, work: { glutes: 0.4 } },
  "couch-stretch": { pose: "lbCouchStretch", kind: "stretch", cycleMs: 8000, stretch: { quads: 0.9, hipFlexors: 0.8 }, work: { glutes: 0.3 } },
  "worlds-greatest": { pose: "lbWorldsGreatest", kind: "flow", cycleMs: 5600, phases: FLOW("Opening up", "Hand back down"), stretch: { hipFlexors: 0.7, adductors: 0.5, pecMajor: 0.4 } },
  "split-squat": { lift: "splitSquat", kind: "rep", work: { quads: 0.7, glutes: 0.7 } },

  // Standing
  "standing-hip-flexor": { pose: "lbStandingHipFlexor", kind: "stretch", cycleMs: 8000, stretch: { hipFlexors: 0.8 }, work: { glutes: 0.4 } },
  "chest-opener": { pose: "lbChestOpener", kind: "stretch", cycleMs: 7600, stretch: { pecMajor: 0.8, frontDelt: 0.7, biceps: 0.4 }, work: { traps: 0.5 } },
  "doorway-pec": { pose: "lbDoorwayPec", kind: "stretch", cycleMs: 8000, stretch: { pecMajor: 0.9, frontDelt: 0.6 } },
  "wall-angel": { pose: "lbWallAngel", kind: "rep", cycleMs: 4400, phases: FLOW("Sliding up", "Sliding down"), work: { traps: 0.6, rearDelt: 0.5, serratus: 0.4 }, stretch: { pecMajor: 0.4, lats: 0.5 } },
  "band-pull-apart": { lift: "bandPullApart", kind: "rep", work: { rearDelt: 0.8, traps: 0.7 } },
  "band-row": { pose: "lbBandRow", kind: "rep", cycleMs: 3400, phases: FLOW("Pulling in", "Letting it back"), liftFirst: true, gear: true, work: { traps: 0.7, rearDelt: 0.6, lats: 0.5, biceps: 0.3 } },
  "wall-hinge": { pose: "lbWallHinge", kind: "rep", cycleMs: 4000, phases: FLOW("Hips back to the wall", "Standing tall"), stretch: { hamstrings: 0.7 }, work: { glutes: 0.5, lowerBack: 0.3 } },
  "single-leg-rdl": { lift: "singleLegRdl", kind: "rep", work: { glutes: 0.7, hamstrings: 0.6 } },
  "step-up": { lift: "stepUp", kind: "rep", work: { glutes: 0.8, quads: 0.7 } },
  "deep-squat-hold": { pose: "lbDeepSquat", kind: "stretch", cycleMs: 9000, stretch: { adductors: 0.6, glutes: 0.5, calves: 0.5 }, work: { quads: 0.3 } },
  "knee-to-wall": { pose: "lbKneeToWall", kind: "flow", cycleMs: 3600, phases: FLOW("Knee to the wall", "Easing back"), stretch: { calves: 0.8 } },
  "calf-stretch": { pose: "lbCalfStretch", kind: "stretch", cycleMs: 8000, stretch: { calves: 0.9 } },
  "slow-calf-raise": { lift: "calfRaise", kind: "rep", work: { calves: 0.9 } },
  "tib-raise": { pose: "lbTibRaise", kind: "rep", cycleMs: 2800, phases: FLOW("Toes up", "Toes down"), liftFirst: true, work: { tibialis: 0.8 }, stretch: { calves: 0.3 } },
  "single-leg-balance": { pose: "lbSingleLegBalance", kind: "hold", hold: 1, work: { glutes: 0.5, calves: 0.4, abs: 0.3 } },
  "pallof-press": { lift: "pallofPress", kind: "rep", work: { obliques: 0.8, abs: 0.5 } },

  // Lying down
  "glute-bridge": { lift: "gluteBridge", kind: "rep", work: { glutes: 0.8, hamstrings: 0.4 }, stretch: { hipFlexors: 0.3 } },
  "single-leg-bridge": { lift: "singleLegBridge", kind: "rep", work: { glutes: 0.9, hamstrings: 0.5 } },
  "hamstring-walkout": { lift: "hamstringWalkout", kind: "rep", work: { hamstrings: 0.8, glutes: 0.5 } },
  "dead-bug": { lift: "deadBug", kind: "rep", work: { abs: 0.8, obliques: 0.5, hipFlexors: 0.3 } },
  "curl-up": { pose: "lbCurlUp", kind: "rep", cycleMs: 3800, phases: ["Lifting", "Hold", "Lowering", "Rest"], liftFirst: true, work: { abs: 0.7, obliques: 0.4 } },
  "side-plank": { lift: "sidePlank", kind: "hold", work: { obliques: 0.8, glutes: 0.5, abs: 0.4 } },
  "knees-to-chest": { pose: "lbKneesToChest", kind: "stretch", cycleMs: 8000, stretch: { lowerBack: 0.7, glutes: 0.6 } },
  "lying-hamstring": { pose: "lbLyingHamstring", kind: "stretch", cycleMs: 8000, stretch: { hamstrings: 0.9, calves: 0.4 } },

  // In a chair
  "seated-hamstring": { pose: "lbSeatedHamstring", kind: "stretch", cycleMs: 8000, stretch: { hamstrings: 0.8, calves: 0.3 } },
  "seated-twist": { pose: "lbSeatedTwist", kind: "stretch", cycleMs: 7000, alternate: true, stretch: { obliques: 0.7, lowerBack: 0.4 } },
  "chair-extension": { pose: "lbChairExtension", kind: "flow", cycleMs: 4600, phases: FLOW("Leaning back", "Sitting up"), stretch: { abs: 0.5, pecMajor: 0.4 }, work: { lowerBack: 0.4, traps: 0.3 } },

  // Wrists
  "wrist-curl": { lift: "wristCurl", kind: "rep", work: { forearms: 0.8 } },

  // The bending spine, the neck, the hands and lying on the side. view2d
  // "front" or "side" draws these as a simple figure seen from the front
  // (or side), for moves the side-on muscle drawing can't show.
  "cat-cow": { pose: "lbCatCow", kind: "flow", cycleMs: 6400, phases: FLOW("Rounding up (cat)", "Arching (cow)"), stretch: { lowerBack: 0.6, traps: 0.4 }, work: { abs: 0.3 } },
  "seated-cat-cow": { pose: "lbSeatedCatCow", kind: "flow", cycleMs: 6400, phases: FLOW("Rounding (cat)", "Lifting the chest (cow)"), stretch: { lowerBack: 0.6, traps: 0.4 }, work: { abs: 0.3 } },
  "pelvic-tilt": { pose: "lbPelvicTilt", kind: "flow", cycleMs: 4400, phases: FLOW("Flattening the back", "Letting it arch"), work: { abs: 0.5, glutes: 0.3 }, stretch: { lowerBack: 0.4 } },
  "chin-tuck": { pose: "lbChinTuck", kind: "rep", cycleMs: 3600, liftFirst: true, phases: FLOW("Gliding back", "Relaxing"), work: { neck: 0.7 }, stretch: { traps: 0.3 }, face: true },
  "chin-nod-lift": { pose: "lbChinNodLift", kind: "rep", cycleMs: 4200, liftFirst: true, phases: ["Nod and lift", "Hold", "Lowering", "Rest"], work: { neck: 0.8, abs: 0.2 }, face: true },
  "upper-trap-stretch": { pose: "lbUpperTrap", kind: "stretch", cycleMs: 8000, view2d: "front", stretch: { traps: 0.8, neck: 0.5 } },
  "levator-stretch": { pose: "lbLevator", kind: "stretch", cycleMs: 8000, stretch: { neck: 0.8, traps: 0.5 }, face: true },
  "neck-turns": { pose: "lbNeckTurns", kind: "stretch", cycleMs: 6000, alternate: true, view2d: "front", stretch: { neck: 0.5 } },
  "blade-squeeze": { pose: "lbBladeSqueeze", kind: "rep", cycleMs: 3600, liftFirst: true, phases: FLOW("Squeezing back", "Relaxing"), work: { traps: 0.8, rearDelt: 0.4 }, stretch: { pecMajor: 0.3 } },
  "glute-squeeze": { pose: "lbGluteSqueeze", kind: "rep", cycleMs: 3600, liftFirst: true, phases: FLOW("Squeezing", "Letting go"), work: { glutes: 0.9 } },
  "wall-stand": { pose: "lbWallStand", kind: "hold", hold: 1, work: { traps: 0.5, rearDelt: 0.4, neck: 0.4 }, stretch: { pecMajor: 0.3 }, face: true },
  "side-bend": { pose: "lbSideBend", kind: "stretch", cycleMs: 7600, alternate: true, view2d: "front", stretch: { obliques: 0.8, lats: 0.7 } },
  "band-walk": { pose: "lbBandWalk", kind: "rep", cycleMs: 2400, alternate: true, phases: FLOW("Stepping out", "Foot back under you"), view2d: "front", band: "knees", work: { glutes: 0.9, quads: 0.3 } },
  "scap-push-up": { pose: "lbScapPushUp", kind: "flow", cycleMs: 3600, phases: FLOW("Pushing the wall away", "Letting the chest sink"), work: { serratus: 0.8, traps: 0.3 } },
  "ankle-circles": { pose: "lbAnkleCircles", kind: "circle", cycleMs: 4000, stretch: { calves: 0.3 }, work: { tibialis: 0.5 } },
  "wrist-flexor-stretch": { pose: "lbWristFlexor", kind: "stretch", cycleMs: 8000, stretch: { forearms: 0.9 } },
  "wrist-extensor-stretch": { pose: "lbWristExtensor", kind: "stretch", cycleMs: 8000, stretch: { forearms: 0.9 } },
  "prayer-stretch": { pose: "lbPrayer", kind: "stretch", cycleMs: 8000, stretch: { forearms: 0.8 } },
  "tendon-glides": { pose: "lbTendonGlides", kind: "flow", cycleMs: 3600, phases: FLOW("Closing into a fist", "Opening out"), work: { forearms: 0.5 } },
  "finger-spread": { pose: "lbFingerSpread", kind: "rep", cycleMs: 3000, liftFirst: true, phases: FLOW("Spreading wide", "Closing"), work: { forearms: 0.7 } },
  "figure-four": { pose: "lbFigureFour", kind: "stretch", cycleMs: 8000, stretch: { glutes: 0.9 } },
  "seated-figure-four": { pose: "lbSeatedFigureFour", kind: "stretch", cycleMs: 8000, stretch: { glutes: 0.9, lowerBack: 0.3 } },
  "hip-90-90": { pose: "lbHip9090", kind: "flow", cycleMs: 6000, phases: FLOW("Knees over", "Knees back"), view2d: "front", stretch: { glutes: 0.6, adductors: 0.5 } },
  "supine-twist": { pose: "lbSupineTwist", kind: "stretch", cycleMs: 8000, alternate: true, view2d: "front", stretch: { lowerBack: 0.6, glutes: 0.5, obliques: 0.5, pecMajor: 0.3 } },
  clamshell: { pose: "lbClamshell", kind: "rep", cycleMs: 3200, liftFirst: true, phases: FLOW("Opening the knee", "Closing"), view2d: "side", work: { glutes: 0.9 } },
  "side-leg-raise": { pose: "lbSideLegRaise", kind: "rep", cycleMs: 3200, liftFirst: true, phases: FLOW("Lifting", "Lowering"), view2d: "side", work: { glutes: 0.9 } },
  "open-book": { pose: "lbOpenBook", kind: "flow", cycleMs: 6400, phases: FLOW("Opening the book", "Closing it"), view2d: "head", stretch: { pecMajor: 0.7, obliques: 0.5 } },
};

function musclesFor(spec) {
  const list = [];
  for (const [id, peak] of Object.entries(spec.stretch ?? {})) list.push({ ...muscleOf(id), role: "stretch", peak });
  for (const [id, peak] of Object.entries(spec.work ?? {})) list.push({ ...muscleOf(id), role: "work", peak });
  return list;
}

function build(id, spec) {
  const base = spec.lift ? MOVEMENTS[spec.lift] : null;
  const movement = {
    id: `limber-${id}`,
    rig: "body",
    rigOptions: base ? base.rigOptions : { pose: spec.pose },
    cycleMs: spec.cycleMs ?? base?.cycleMs ?? 4000,
    alternate: spec.alternate ?? base?.alternate,
    liftFirst: spec.liftFirst ?? base?.liftFirst,
    phases: spec.phases ?? base?.phases,
    hold: spec.kind === "hold" ? (spec.hold ?? base?.hold ?? 0) : undefined,
    kind: spec.kind,
    view2d: spec.view2d ?? null,
    face: spec.face ?? false,
    band: spec.band ?? null,
    muscles: musclesFor(spec),
  };
  if (spec.kind === "stretch") movement.repAt = stretchClock(movement.cycleMs, movement.alternate);
  // Slow, even circles: the pose reads the clock's place round the circle.
  if (spec.kind === "circle") movement.repAt = ms => ({ depth: 0.6, at: (((ms % movement.cycleMs) + movement.cycleMs) % movement.cycleMs) / movement.cycleMs, pressing: false, label: "Slow circles" });
  if (spec.kind === "hold") movement.repAt = () => ({ depth: movement.hold, hold: true, pressing: false, label: "Hold steady" });
  return movement;
}

/** Every animated move, by LimberFox move id. */
export const MOTIONS = Object.fromEntries(Object.entries(SPECS).map(([id, spec]) => [id, build(id, spec)]));

/** The moving demo for a move, or null when the side-on body can't show it. */
export const motionFor = moveId => MOTIONS[moveId] ?? null;

/** How much each muscle is involved at this point of the move, 0 to 1. */
export function limberEfforts(movement, rep) {
  const out = {};
  for (const m of movement.muscles) {
    let v;
    if (rep.hold) v = m.peak;
    else if (m.role === "stretch") v = m.peak * rep.depth;
    else v = m.peak * (movement.kind === "stretch" ? 0.4 + 0.6 * rep.depth : 0.25 + 0.75 * rep.depth);
    out[m.id] = Math.max(out[m.id] ?? 0, Math.min(1, v));
  }
  return out;
}

// The 3D shader gets one number a muscle: work is 0 to 1, a stretch is sent
// as 2 + its level, so one ramp can tell the two apart.
const slotValue = (m, level) => (m.role === "stretch" ? 2 + (level ?? 0) : (level ?? 0));

// Rest is a soft stone; a stretch deepens to dusty blue, work to sage.
const REST = [204, 200, 190];
const BLUE = [[0.08, REST], [0.35, [164, 190, 208]], [0.8, [88, 130, 166]]];
const SAGE = [[0.08, REST], [0.35, [170, 198, 158]], [0.8, [96, 142, 102]]];

function ramp(stops, level) {
  const v = Math.max(0, Math.min(1, level));
  if (v <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [b, cb] = stops[i];
    const [a, ca] = stops[i - 1];
    if (v <= b) return ca.map((c, k) => Math.round(c + (cb[k] - c) * ((v - a) / (b - a))));
  }
  return stops[stops.length - 1][1];
}

/** The colour of a muscle at a level, as CSS: blue for stretch, sage for work. */
export const tone = (role, level) => `rgb(${ramp(role === "stretch" ? BLUE : SAGE, level).join(" ")})`;

const colorers = new WeakMap();
/** A colorOf(muscleId, level) for LiftFox's 2D drawing, steady per movement. */
export function colorFor(movement) {
  if (!colorers.has(movement)) {
    const role = Object.fromEntries(movement.muscles.map(m => [m.id, m.role]));
    colorers.set(movement, (id, level) => tone(role[id], level));
  }
  return colorers.get(movement);
}

const glsl = c => `vec3(${c.map(x => (x / 255).toFixed(3)).join(", ")})`;
const RAMP = `
vec3 effortRamp(float v) {
  vec3 rest = ${glsl(REST)};
  bool stretch = v >= 2.0;
  float s = clamp(stretch ? v - 2.0 : v, 0.0, 1.0);
  vec3 mid = stretch ? ${glsl(BLUE[1][1])} : ${glsl(SAGE[1][1])};
  vec3 top = stretch ? ${glsl(BLUE[2][1])} : ${glsl(SAGE[2][1])};
  if (s <= ${BLUE[0][0]}) return rest;
  if (s <= ${BLUE[1][0]}) return mix(rest, mid, (s - ${BLUE[0][0]}) / ${(BLUE[1][0] - BLUE[0][0]).toFixed(2)});
  return mix(mid, top, min(1.0, (s - ${BLUE[1][0]}) / ${(BLUE[2][0] - BLUE[1][0]).toFixed(2)}));
}`;

/** The 3D stage's look for LimberFox: soft daylight, no red glow. */
export const CALM_THEME = {
  hemi: [0xf7f8f2, 0x26302c, 1.35],
  rim: [0xa9c6d6, 1.0],
  floor: ["rgba(150,186,168,0.3)", "rgba(90,130,118,0.12)", "rgba(255,255,255,0.05)"],
  mark: 0x9cbfa8,
  prop: 0xc3ccc5,
  material: { ramp: RAMP, glow: null, key: "limber-muscle" },
  efforts: limberEfforts,
  slotValue,
};

/** Poses this module needs, for the tests. */
export const posesUsed = () => Object.values(MOTIONS).map(m => [m.rigOptions.pose, m.rigOptions.pose2d].filter(Boolean)).flat();
export const hasPose = name => typeof POSES[name] === "function";
