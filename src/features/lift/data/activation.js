// How hard each muscle works during a movement, for the red muscle demos.
//
// Each entry names a muscle the way the demo shows it, the LiftFox group it
// belongs to, a regex that finds its parts in the BodyFox 3D model, and how
// hard it works at the hardest point of the rep (0 to 1). The numbers are
// rounded from surface EMG studies of the push-up (as a share of each
// muscle's max effort), so they show which muscles lead, not exact values.
//
// "mover" muscles change with the rep: they work hardest at the bottom and
// while pressing up. "brace" muscles hold the body straight the whole time.

// The push-up's muscles. Its variants below start from these and change how
// hard each one works.
const PUSHUP_MUSCLES = [
  { id: "pecMajor", name: "Chest", detail: "Pectoralis major", group: "chest", role: "mover", peak: 0.95, match: /pectoralis major/ },
  { id: "triceps", name: "Triceps", detail: "Triceps brachii", group: "triceps", role: "mover", peak: 0.85, match: /triceps brachii|anconeus/ },
  { id: "frontDelt", name: "Front shoulder", detail: "Anterior deltoid", group: "shoulders", role: "mover", peak: 0.8, match: /clavicular part of (left|right) deltoid/ },
  { id: "serratus", name: "Serratus", detail: "Serratus anterior", group: "chest", role: "mover", peak: 0.6, match: /serratus anterior/ },
  { id: "pecMinor", name: "Pec minor", detail: "Pectoralis minor", group: "chest", role: "mover", peak: 0.45, match: /pectoralis minor/ },
  { id: "abs", name: "Abs", detail: "Rectus abdominis", group: "abs", role: "brace", peak: 0.45, match: /rectus abdominis|transversus abdominis|pyramidalis/ },
  { id: "obliques", name: "Obliques", detail: "External and internal obliques", group: "obliques", role: "brace", peak: 0.35, match: /(external|internal) oblique/ },
  { id: "sideDelt", name: "Side shoulder", detail: "Lateral deltoid", group: "shoulders", role: "mover", peak: 0.3, match: /acromial part of (left|right) deltoid/ },
  { id: "quads", name: "Quads", detail: "Quadriceps", group: "quads", role: "brace", peak: 0.3, match: /rectus femoris|vastus/ },
  { id: "forearms", name: "Forearms", detail: "Wrist and finger muscles", group: "forearms", role: "brace", peak: 0.25, match: /carpi|digitorum superficialis|digitorum profundus|brachioradialis|pronator|palmaris/ },
  { id: "glutes", name: "Glutes", detail: "Gluteus maximus and medius", group: "glutes", role: "brace", peak: 0.22, match: /gluteus (maximus|medius)/ },
  { id: "traps", name: "Traps", detail: "Trapezius and rhomboids", group: "traps", role: "brace", peak: 0.2, match: /trapezius|rhomboid/ },
  { id: "biceps", name: "Biceps", detail: "Biceps brachii", group: "biceps", role: "brace", peak: 0.12, match: /biceps brachii|brachialis/ },
  { id: "calves", name: "Calves", detail: "Gastrocnemius and soleus", group: "calves", role: "brace", peak: 0.15, match: /gastrocnemius|soleus/ },
  { id: "hamstrings", name: "Hamstrings", detail: "Back of the thigh", group: "hamstrings", role: "brace", peak: 0.1, match: /biceps femoris|semitendinosus|semimembranosus/ },
  { id: "lowerBack", name: "Lower back", detail: "Erector spinae", group: "lowerBack", role: "brace", peak: 0.1, match: /iliocostalis|longissimus|spinalis|multifidus/ },
  { id: "lats", name: "Lats", detail: "Latissimus dorsi", group: "lats", role: "brace", peak: 0.12, match: /latissimus|teres major/ },
];

// A push-up variant: the same muscles with some peaks changed. A muscle set
// to 0 drops out of the list.
function variantOf(muscles, peaks, roles = {}) {
  return muscles
    .map(m => ({ ...m, peak: peaks[m.id] ?? m.peak, role: roles[m.id] ?? m.role }))
    .filter(m => m.peak > 0);
}

// Every muscle the demos show, so the leg and hip moves below can list
// theirs by id and peak. Adductors have no LiftFox group of their own; they
// sit with the glutes as hip muscles.
const CATALOGUE = Object.fromEntries([
  ...PUSHUP_MUSCLES,
  { id: "adductors", name: "Inner thigh", detail: "Adductors", group: "glutes", role: "mover", peak: 0.3, match: /adductor (longus|brevis|magnus|minimus)|gracilis|pectineus/ },
  // The back of the shoulder and the rotator cuff behind it, for pulls.
  { id: "rearDelt", name: "Rear shoulder", detail: "Posterior deltoid", group: "shoulders", role: "mover", peak: 0.3, match: /spinal part of (left|right) deltoid|infraspinatus|teres minor/ },
  // The muscles that lift the thigh: deep in the hip, with the front of the
  // quads (rectus femoris). LiftFox has no group for them; they sit with the
  // quads, whose outline the 2D view shares with them.
  { id: "hipFlexors", name: "Hip flexors", detail: "Iliopsoas and rectus femoris", group: "quads", role: "mover", peak: 0.3, match: /psoas major|iliacus|rectus femoris/ },
].map(m => [m.id, m]));

/** Every muscle the demos know, by id (LimberFox builds its lists from these). */
export const MUSCLE_CATALOGUE = CATALOGUE;

// A muscle list from { id: peak } (movers) and { id: peak } (braces).
function musclesOf(movers, braces = {}) {
  const pick = (peaks, role) => Object.entries(peaks).map(([id, peak]) => ({ ...CATALOGUE[id], role, peak }));
  return [...pick(movers, "mover"), ...pick(braces, "brace")];
}

// Only the near (left) side of these muscles, for a one-arm move: the 3D
// body reddens the rowing side, and its twin on the other side stays grey.
function oneSide(muscles, ids) {
  return muscles.map(m => (ids.includes(m.id) ? { ...m, match: new RegExp(`^(?=.*\\bleft\\b).*(?:${m.match.source})`) } : m));
}

const ROW_PHASES = ["Pulling", "Squeeze", "Lowering", "Arms straight"];

// Labels for the four parts of the rep, in repAt's order: going down, the
// bottom, coming up, the top.
const SQUAT_PHASES = ["Lowering", "Bottom", "Standing up", "Top"];
const HINGE_PHASES = ["Hinging", "Bottom", "Standing up", "Top"];
// Bridges start with the hips down and work on the way up, so depth 1 is
// hips up and the lift is the "pressing" part.
const BRIDGE_PHASES = ["Lifting", "Squeeze", "Lowering", "Hips down"];

export const MOVEMENTS = {
  pushup: {
    name: "Push-up",
    // Which body rig poses it: see anatomy3d/rigs.js (3D) and
    // components/MotionDemo.jsx (2D). Variants can share a rig and pass
    // rigOptions (hand height, hand width, ...).
    rig: "pushup",
    // One rep: lower for 40%, hold the bottom 10%, press for 30%, rest at the top 20%.
    cycleMs: 3400,
    muscles: PUSHUP_MUSCLES,
  },

  // Hands on a bench about 45 cm high. Less of your weight is on your hands
  // (about 40% of body weight against 65% on the floor, Suprak 2011), so every
  // pressing muscle works less; surface EMG drops by roughly a quarter to a third.
  inclinePushup: {
    name: "Incline push-up",
    rig: "pushup",
    rigOptions: { handHeight: 0.45 },
    cycleMs: 3400,
    muscles: variantOf(PUSHUP_MUSCLES, {
      pecMajor: 0.7, triceps: 0.6, frontDelt: 0.55, serratus: 0.45, pecMinor: 0.32,
      abs: 0.3, obliques: 0.25, sideDelt: 0.22, quads: 0.2, forearms: 0.18, glutes: 0.15,
    }),
  },

  // Feet on a bench about 45 cm high. More weight on the hands (about 70% of
  // body weight) and the press tips toward overhead, so the front shoulder and
  // the upper chest pick up work. Peaks are estimates scaled from the push-up.
  declinePushup: {
    name: "Decline push-up",
    rig: "pushup",
    rigOptions: { footHeight: 0.45 },
    cycleMs: 3400,
    muscles: variantOf(PUSHUP_MUSCLES, {
      pecMajor: 0.92, triceps: 0.88, frontDelt: 0.92, serratus: 0.7, pecMinor: 0.5,
      abs: 0.5, obliques: 0.4, sideDelt: 0.4, traps: 0.28, glutes: 0.25, quads: 0.25, calves: 0.1,
    }),
  },

  // Hands together under the chest. A narrow base raises triceps and chest
  // activity over the normal hand width (Cogley et al. 2005); the elbows stay
  // tucked, so the side shoulder does less.
  diamondPushup: {
    name: "Diamond push-up",
    rig: "pushup",
    rigOptions: { handWidth: -0.105, handForward: -0.1, flare: 0.2, handTurn: -1.1 },
    cycleMs: 3400,
    muscles: variantOf(PUSHUP_MUSCLES, {
      triceps: 0.95, pecMajor: 0.92, frontDelt: 0.78, serratus: 0.62, pecMinor: 0.48,
      sideDelt: 0.2, forearms: 0.3,
    }),
  },

  // Hips high, head down between the hands: an upside-down shoulder press.
  // Little published EMG, so these are conservative estimates: the shoulders
  // and triceps lead, the upper traps and serratus turn the shoulder blades
  // up, and the chest does less than in a push-up.
  pikePushup: {
    name: "Pike push-up",
    rig: "pushup",
    rigOptions: { pike: true },
    cycleMs: 3400,
    muscles: variantOf(PUSHUP_MUSCLES, {
      frontDelt: 0.88, triceps: 0.82, sideDelt: 0.55, serratus: 0.62, traps: 0.5,
      pecMajor: 0.42, pecMinor: 0.25, abs: 0.3, obliques: 0.2, forearms: 0.3,
      quads: 0.2, glutes: 0.1, hamstrings: 0.15, calves: 0.2, lats: 0.1, lowerBack: 0.12, biceps: 0.1,
    }, { traps: "mover" }),
  },

  // A forearm plank: a hold, so every muscle braces. Surface EMG puts the abs
  // and obliques at about 30–50% of their max (Escamilla et al. 2006;
  // Calatayud et al. 2017); squeezing the glutes, as the tip says, adds to them.
  plank: {
    name: "Plank",
    rig: "pushup",
    rigOptions: { forearms: true, handWidth: -0.05, handTurn: -0.35 },
    hold: 0,
    cycleMs: 4000,
    muscles: [
      { id: "abs", name: "Abs", detail: "Rectus abdominis and transversus", group: "abs", role: "brace", peak: 0.5, match: /rectus abdominis|transversus abdominis|pyramidalis/ },
      { id: "obliques", name: "Obliques", detail: "External and internal obliques", group: "obliques", role: "brace", peak: 0.45, match: /(external|internal) oblique/ },
      { id: "frontDelt", name: "Front shoulder", detail: "Anterior deltoid", group: "shoulders", role: "brace", peak: 0.35, match: /clavicular part of (left|right) deltoid/ },
      { id: "quads", name: "Quads", detail: "Quadriceps", group: "quads", role: "brace", peak: 0.3, match: /rectus femoris|vastus/ },
      { id: "glutes", name: "Glutes", detail: "Gluteus maximus and medius", group: "glutes", role: "brace", peak: 0.3, match: /gluteus (maximus|medius)/ },
      { id: "serratus", name: "Serratus", detail: "Serratus anterior", group: "chest", role: "brace", peak: 0.3, match: /serratus anterior/ },
      { id: "pecMajor", name: "Chest", detail: "Pectoralis major", group: "chest", role: "brace", peak: 0.2, match: /pectoralis major/ },
      { id: "traps", name: "Traps", detail: "Trapezius and rhomboids", group: "traps", role: "brace", peak: 0.2, match: /trapezius|rhomboid/ },
      { id: "lats", name: "Lats", detail: "Latissimus dorsi", group: "lats", role: "brace", peak: 0.15, match: /latissimus|teres major/ },
      { id: "calves", name: "Calves", detail: "Gastrocnemius and soleus", group: "calves", role: "brace", peak: 0.15, match: /gastrocnemius|soleus/ },
      { id: "forearms", name: "Forearms", detail: "Wrist and finger muscles", group: "forearms", role: "brace", peak: 0.12, match: /carpi|digitorum superficialis|digitorum profundus|brachioradialis|pronator|palmaris/ },
      { id: "lowerBack", name: "Lower back", detail: "Erector spinae", group: "lowerBack", role: "brace", peak: 0.1, match: /iliocostalis|longissimus|spinalis|multifidus/ },
    ],
  },

  // ---- Squats: one standing leg rig ("body"), hips, knees and ankles bend.
  // Surface EMG for the squat puts the quads first, then the glutes and
  // adductors; the hamstrings stay low (Isear et al. 1997 for the bodyweight
  // squat; Escamilla 2001 and Contreras et al. 2016 for loaded squats).

  // Arms reach forward as you sit down, for balance. Without a load the
  // quads reach about half their max at the bottom.
  bodyweightSquat: {
    name: "Bodyweight squat",
    rig: "body",
    rigOptions: { pose: "bodyweightSquat" },
    cycleMs: 3200,
    phases: SQUAT_PHASES,
    muscles: musclesOf(
      { quads: 0.5, glutes: 0.32, adductors: 0.25, hamstrings: 0.15 },
      { lowerBack: 0.22, abs: 0.15, calves: 0.15, obliques: 0.12, frontDelt: 0.15 },
    ),
  },

  // A dumbbell at the chest keeps the trunk upright, so the quads and the
  // abs do more and the lower back a little less than with a bar on the back.
  // Peaks are estimates scaled between the bodyweight and back squat.
  gobletSquat: {
    name: "Goblet squat",
    rig: "body",
    rigOptions: { pose: "gobletSquat" },
    cycleMs: 3400,
    phases: SQUAT_PHASES,
    muscles: musclesOf(
      { quads: 0.68, glutes: 0.45, adductors: 0.35, hamstrings: 0.18 },
      { abs: 0.32, lowerBack: 0.3, obliques: 0.24, biceps: 0.25, forearms: 0.25, frontDelt: 0.22, traps: 0.2, calves: 0.18 },
    ),
  },

  // The bar on the upper back: the heaviest squat here. Quads lead, the
  // glutes and adductors climb as you go deeper, and the lower back works
  // hard to keep the trunk from folding.
  backSquat: {
    name: "Barbell back squat",
    rig: "body",
    rigOptions: { pose: "backSquat" },
    cycleMs: 3600,
    phases: SQUAT_PHASES,
    muscles: musclesOf(
      { quads: 0.85, glutes: 0.58, adductors: 0.5, hamstrings: 0.3 },
      { lowerBack: 0.6, abs: 0.32, obliques: 0.3, traps: 0.3, calves: 0.25, lats: 0.2, forearms: 0.15 },
    ),
  },

  // Squat down, then jump: the push-off adds the calves, and the arm swing
  // the front shoulders. Jumps reach near-max quad and glute activity.
  jumpSquat: {
    name: "Jump squat",
    rig: "body",
    rigOptions: { pose: "jumpSquat" },
    cycleMs: 2600,
    jump: true,
    phases: ["Lowering", "Bottom", "Jumping", "In the air"],
    muscles: musclesOf(
      { quads: 0.9, glutes: 0.68, calves: 0.75, adductors: 0.4, hamstrings: 0.35, frontDelt: 0.25 },
      { lowerBack: 0.35, abs: 0.25, obliques: 0.2 },
    ),
  },

  // Back on a wall, thighs level: a hold. The quads sit around half their
  // max at 90° of knee bend; everything else does little.
  wallSit: {
    name: "Wall sit",
    rig: "body",
    rigOptions: { pose: "wallSit" },
    hold: 1,
    cycleMs: 4000,
    muscles: musclesOf({}, { quads: 0.55, adductors: 0.2, glutes: 0.18, abs: 0.15, hamstrings: 0.12, calves: 0.12, lowerBack: 0.1 }),
  },

  // ---- Hinges: hips go back, knees stay soft, the back stays long. The
  // hamstrings, glutes and the muscles along the spine do the work
  // (McAllister et al. 2014 for the Romanian deadlift; Escamilla et al. 2002
  // for the deadlift; McGill & Marshall 2012 for the kettlebell swing).

  romanianDeadlift: {
    name: "Romanian deadlift",
    rig: "body",
    rigOptions: { pose: "romanianDeadlift" },
    cycleMs: 3800,
    phases: HINGE_PHASES,
    muscles: musclesOf(
      { hamstrings: 0.75, glutes: 0.55, adductors: 0.35 },
      { lowerBack: 0.7, forearms: 0.4, traps: 0.35, lats: 0.3, abs: 0.25, obliques: 0.2, quads: 0.15, calves: 0.15 },
    ),
  },

  // From the floor: the knees bend more than in the Romanian, so the quads
  // join in, and the whole back holds the bar.
  deadlift: {
    name: "Deadlift",
    rig: "body",
    rigOptions: { pose: "deadlift" },
    cycleMs: 3800,
    phases: ["Lowering", "Bar on the floor", "Lifting", "Standing tall"],
    muscles: musclesOf(
      { glutes: 0.65, hamstrings: 0.6, quads: 0.6, adductors: 0.45 },
      { lowerBack: 0.8, traps: 0.5, forearms: 0.5, lats: 0.35, abs: 0.3, obliques: 0.3, calves: 0.25 },
    ),
  },

  // Dumbbells are usually lighter than the bar, so every peak is a little
  // lower than the barbell Romanian deadlift (an estimate).
  dbRdl: {
    name: "Dumbbell Romanian deadlift",
    rig: "body",
    rigOptions: { pose: "dbRdl" },
    cycleMs: 3800,
    phases: HINGE_PHASES,
    muscles: musclesOf(
      { hamstrings: 0.62, glutes: 0.47, adductors: 0.3 },
      { lowerBack: 0.55, forearms: 0.35, traps: 0.3, lats: 0.22, abs: 0.2, obliques: 0.16, quads: 0.12, calves: 0.12 },
    ),
  },

  // A fast hinge: the glutes snap the hips forward and the bell floats up.
  // The glutes and the back muscles reach well over half their max.
  kbSwing: {
    name: "Kettlebell swing",
    rig: "body",
    rigOptions: { pose: "kbSwing" },
    cycleMs: 1800,
    phases: ["Hiking back", "Between the legs", "Hips snap forward", "Chest height"],
    muscles: musclesOf(
      { glutes: 0.75, hamstrings: 0.55, quads: 0.3 },
      { lowerBack: 0.6, forearms: 0.35, abs: 0.3, frontDelt: 0.3, obliques: 0.25, lats: 0.25, traps: 0.25 },
    ),
  },

  // On one leg: the standing side's glutes (the medius too, for balance) and
  // hamstrings lead, and the obliques and calf keep you steady. Estimates.
  singleLegRdl: {
    name: "Single-leg Romanian deadlift",
    rig: "body",
    rigOptions: { pose: "singleLegRdl" },
    cycleMs: 4000,
    phases: HINGE_PHASES,
    muscles: musclesOf(
      { hamstrings: 0.6, glutes: 0.6, adductors: 0.3 },
      { lowerBack: 0.5, obliques: 0.3, calves: 0.3, abs: 0.2, quads: 0.2 },
    ),
  },

  // ---- Lying hip extension: shoulders on the floor or a bench, hips lift.
  // The glutes lead, hardest with the hips all the way up (Contreras et al.
  // 2015 measured the barbell hip thrust above the back squat for the glutes).

  gluteBridge: {
    name: "Glute bridge",
    rig: "body",
    rigOptions: { pose: "gluteBridge" },
    cycleMs: 3200,
    liftFirst: true,
    phases: BRIDGE_PHASES,
    muscles: musclesOf(
      { glutes: 0.5, hamstrings: 0.35, adductors: 0.2 },
      { lowerBack: 0.35, quads: 0.2, abs: 0.15, obliques: 0.12 },
    ),
  },

  // All the weight on one leg, and the hips have to stay level.
  singleLegBridge: {
    name: "Single-leg glute bridge",
    rig: "body",
    rigOptions: { pose: "singleLegBridge" },
    cycleMs: 3400,
    liftFirst: true,
    phases: BRIDGE_PHASES,
    muscles: musclesOf(
      { glutes: 0.7, hamstrings: 0.55, adductors: 0.25 },
      { lowerBack: 0.4, obliques: 0.3, quads: 0.3, abs: 0.2 },
    ),
  },

  hipThrust: {
    name: "Hip thrust",
    rig: "body",
    rigOptions: { pose: "hipThrust" },
    cycleMs: 3400,
    liftFirst: true,
    phases: BRIDGE_PHASES,
    muscles: musclesOf(
      { glutes: 0.9, quads: 0.45, hamstrings: 0.4, adductors: 0.35 },
      { lowerBack: 0.4, abs: 0.25, forearms: 0.15, calves: 0.1 },
    ),
  },

  // A dumbbell is lighter than the bar: the same pattern a step lower (an estimate).
  dbHipThrust: {
    name: "Dumbbell hip thrust",
    rig: "body",
    rigOptions: { pose: "dbHipThrust" },
    cycleMs: 3400,
    liftFirst: true,
    phases: BRIDGE_PHASES,
    muscles: musclesOf(
      { glutes: 0.72, quads: 0.35, hamstrings: 0.35, adductors: 0.28 },
      { lowerBack: 0.35, abs: 0.2, forearms: 0.15 },
    ),
  },

  // Hips up the whole time while the heels walk out: the further out, the
  // longer and harder-working the hamstrings. Estimates.
  hamstringWalkout: {
    name: "Hamstring walkout",
    rig: "body",
    rigOptions: { pose: "hamstringWalkout" },
    cycleMs: 5200,
    phases: ["Walking out", "Furthest out", "Walking back in", "Bridge"],
    muscles: musclesOf(
      { hamstrings: 0.7, glutes: 0.55, calves: 0.3 },
      { lowerBack: 0.4, adductors: 0.2, abs: 0.2 },
    ),
  },

  // ---- Split stance: one leg forward, one back. The front leg's quads and
  // glutes do most of the work; the hips and trunk keep you from tipping
  // sideways. Peaks follow surface EMG of the split squat and lunge
  // (Jönhagen et al. 2009; DeFreitas et al. 2016 for the Bulgarian) and are
  // rounded, so they show which muscles lead.

  splitSquat: {
    name: "Split squat",
    rig: "body",
    rigOptions: { pose: "splitSquat" },
    cycleMs: 3200,
    phases: SQUAT_PHASES,
    muscles: musclesOf(
      { quads: 0.68, glutes: 0.52, adductors: 0.35, hamstrings: 0.22 },
      { obliques: 0.25, calves: 0.25, lowerBack: 0.22, abs: 0.15 },
    ),
  },

  // The back foot up on a bench: nearly all your weight on the front leg.
  bulgarianSplitSquat: {
    name: "Bulgarian split squat",
    rig: "body",
    rigOptions: { pose: "bulgarianSplitSquat" },
    cycleMs: 3400,
    phases: SQUAT_PHASES,
    muscles: musclesOf(
      { quads: 0.8, glutes: 0.66, adductors: 0.4, hamstrings: 0.3 },
      { obliques: 0.3, lowerBack: 0.3, calves: 0.28, abs: 0.2 },
    ),
  },

  // Stepping into each rep adds the brakes: the glutes and hamstrings work
  // harder than in a split squat as the front foot lands.
  walkingLunge: {
    name: "Walking lunge",
    rig: "body",
    rigOptions: { pose: "walkingLunge" },
    cycleMs: 3000,
    alternate: true,
    phases: ["Stepping forward", "Bottom", "Driving up", "Bringing the back foot through"],
    muscles: musclesOf(
      { quads: 0.72, glutes: 0.6, adductors: 0.35, hamstrings: 0.32, calves: 0.3 },
      { lowerBack: 0.25, obliques: 0.25, abs: 0.15 },
    ),
  },

  // Stepping back keeps the front shin upright, so the glutes do a little
  // more than in the forward lunge; the dumbbells add grip and the traps.
  dbLunge: {
    name: "Dumbbell reverse lunge",
    rig: "body",
    rigOptions: { pose: "dbLunge" },
    cycleMs: 3200,
    phases: ["Stepping back", "Bottom", "Driving up", "Standing"],
    muscles: musclesOf(
      { quads: 0.7, glutes: 0.64, adductors: 0.35, hamstrings: 0.32 },
      { forearms: 0.35, traps: 0.3, lowerBack: 0.3, obliques: 0.25, calves: 0.22, abs: 0.15 },
    ),
  },

  // Standing up onto a box from one leg: quads and glutes close together,
  // the glutes highest as the hip straightens at the top (Simenz et al. 2012).
  stepUp: {
    name: "Step-up",
    rig: "body",
    rigOptions: { pose: "stepUp" },
    cycleMs: 3400,
    liftFirst: true,
    phases: ["Stepping up", "On the box", "Stepping down", "Back foot down"],
    muscles: musclesOf(
      { quads: 0.72, glutes: 0.68, hamstrings: 0.3, calves: 0.3, adductors: 0.25 },
      { obliques: 0.25, lowerBack: 0.2, abs: 0.15 },
    ),
  },

  // ---- Bench pressing: lying on a bench (or the floor), pressing up. The
  // chest leads, with the triceps and front shoulders (Saeterbakken et al.
  // 2011 for dumbbells against the bar; Lehman 2005 for grip width; Rodríguez-
  // Ridao et al. 2020 for the incline).

  dbBenchPress: {
    name: "Dumbbell bench press",
    rig: "body",
    rigOptions: { pose: "dbBenchPress" },
    cycleMs: 3400,
    muscles: musclesOf(
      { pecMajor: 0.85, triceps: 0.6, frontDelt: 0.58, serratus: 0.3, pecMinor: 0.3 },
      { forearms: 0.3, biceps: 0.22, sideDelt: 0.16, lats: 0.15, abs: 0.1 },
    ),
  },

  barbellBenchPress: {
    name: "Barbell bench press",
    rig: "body",
    rigOptions: { pose: "barbellBenchPress" },
    cycleMs: 3400,
    muscles: musclesOf(
      { pecMajor: 0.92, triceps: 0.75, frontDelt: 0.6, pecMinor: 0.35, serratus: 0.3 },
      { forearms: 0.3, lats: 0.2, biceps: 0.15, abs: 0.12 },
    ),
  },

  // About 30° up: the upper chest and front shoulder do more, the lower chest less.
  inclineDbPress: {
    name: "Incline dumbbell press",
    rig: "body",
    rigOptions: { pose: "inclineDbPress" },
    cycleMs: 3400,
    muscles: musclesOf(
      { pecMajor: 0.8, frontDelt: 0.74, triceps: 0.6, serratus: 0.35 },
      { forearms: 0.3, sideDelt: 0.22, biceps: 0.2, traps: 0.15 },
    ),
  },

  // The floor stops the elbows early, so the chest's stretch is shorter and
  // the triceps finish more of the press. Estimates scaled from the bench.
  dbFloorPress: {
    name: "Dumbbell floor press",
    rig: "body",
    rigOptions: { pose: "dbFloorPress" },
    cycleMs: 3400,
    muscles: musclesOf(
      { pecMajor: 0.78, triceps: 0.7, frontDelt: 0.45, serratus: 0.22 },
      { forearms: 0.3, abs: 0.15, biceps: 0.15 },
    ),
  },

  // Hands at shoulder width, elbows tucked: the triceps lead.
  closeGripBench: {
    name: "Close-grip bench press",
    rig: "body",
    rigOptions: { pose: "closeGripBench" },
    cycleMs: 3400,
    muscles: musclesOf(
      { triceps: 0.9, pecMajor: 0.8, frontDelt: 0.55, serratus: 0.25 },
      { forearms: 0.3, lats: 0.15, biceps: 0.12 },
    ),
  },

  // ---- Overhead and forward pressing, standing or seated. The front
  // shoulder leads overhead, with the side shoulder, triceps and the upper
  // traps turning the shoulder blades up (Saeterbakken & Fimland 2013 for
  // standing against seated). Standing adds the trunk to hold you still.

  dbShoulderPress: {
    name: "Dumbbell shoulder press",
    rig: "body",
    rigOptions: { pose: "dbShoulderPress" },
    cycleMs: 3400,
    muscles: musclesOf(
      { frontDelt: 0.85, triceps: 0.65, sideDelt: 0.6, traps: 0.45, serratus: 0.4 },
      { abs: 0.3, obliques: 0.3, lowerBack: 0.3, forearms: 0.3, glutes: 0.15 },
    ),
  },

  barbellOhp: {
    name: "Overhead press",
    rig: "body",
    rigOptions: { pose: "barbellOhp" },
    cycleMs: 3400,
    muscles: musclesOf(
      { frontDelt: 0.9, triceps: 0.75, sideDelt: 0.55, traps: 0.5, serratus: 0.45 },
      { abs: 0.4, lowerBack: 0.4, obliques: 0.35, glutes: 0.3, forearms: 0.3, quads: 0.15 },
    ),
  },

  // The seat and pad hold you, so the trunk does little.
  machineShoulderPress: {
    name: "Machine shoulder press",
    rig: "body",
    rigOptions: { pose: "machineShoulderPress" },
    cycleMs: 3400,
    muscles: musclesOf(
      { frontDelt: 0.8, triceps: 0.65, sideDelt: 0.5, traps: 0.35, serratus: 0.3 },
      { forearms: 0.25, abs: 0.1 },
    ),
  },

  // Seated, pressing straight forward: a bench press sitting up. Estimates.
  machineChestPress: {
    name: "Machine chest press",
    rig: "body",
    rigOptions: { pose: "machineChestPress" },
    cycleMs: 3400,
    muscles: musclesOf(
      { pecMajor: 0.8, triceps: 0.6, frontDelt: 0.5, serratus: 0.3 },
      { forearms: 0.25, abs: 0.1 },
    ),
  },

  // A band pulls hardest with the arms straight, and standing makes the
  // trunk and serratus hold you still (Calatayud et al. 2015 matched band and
  // bench at the same effort; a home band is usually lighter).
  bandChestPress: {
    name: "Band chest press",
    rig: "body",
    rigOptions: { pose: "bandChestPress" },
    cycleMs: 3200,
    muscles: musclesOf(
      { pecMajor: 0.6, triceps: 0.5, frontDelt: 0.45, serratus: 0.4 },
      { abs: 0.3, obliques: 0.25, forearms: 0.25 },
    ),
  },

  // ---- Vertical pulling: hands overhead, elbows driving down. The lats
  // lead, with the biceps, the lower traps and the rear shoulder; the grip
  // holds the whole time (Youdas et al. 2010 for pull-up against chin-up;
  // Lusk et al. 2010 for the pulldown). Depth 1 is the chin over the bar.

  pullUp: {
    name: "Pull-up",
    rig: "body",
    rigOptions: { pose: "pullUp" },
    cycleMs: 3600,
    liftFirst: true,
    phases: ["Pulling up", "Chin over the bar", "Lowering", "Hanging"],
    muscles: musclesOf(
      { lats: 0.88, biceps: 0.62, traps: 0.55, rearDelt: 0.45, pecMajor: 0.3 },
      { forearms: 0.6, abs: 0.35, obliques: 0.25 },
    ),
  },

  // Palms toward you: the biceps work nearly as hard as the lats.
  chinUp: {
    name: "Chin-up",
    rig: "body",
    rigOptions: { pose: "chinUp" },
    cycleMs: 3600,
    liftFirst: true,
    phases: ["Pulling up", "Chin over the bar", "Lowering", "Hanging"],
    muscles: musclesOf(
      { lats: 0.82, biceps: 0.78, pecMajor: 0.38, traps: 0.45, rearDelt: 0.35 },
      { forearms: 0.55, abs: 0.35, obliques: 0.2 },
    ),
  },

  // Start with the chin over the bar and lower as slowly as you can: the
  // lowering is the work, so it takes most of the rep.
  negativePullUp: {
    name: "Slow pull-up lowers",
    rig: "body",
    rigOptions: { pose: "negativePullUp" },
    cycleMs: 6000,
    lowerFirst: true,
    phases: ["Lowering slowly", "Hanging", "Stepping back up", "Chin over the bar"],
    muscles: musclesOf(
      { lats: 0.8, biceps: 0.6, traps: 0.5, rearDelt: 0.4 },
      { forearms: 0.6, abs: 0.3, obliques: 0.2 },
    ),
  },

  // Seated, thighs under the pad, the bar pulled to the upper chest.
  latPulldown: {
    name: "Lat pulldown",
    rig: "body",
    rigOptions: { pose: "latPulldown" },
    cycleMs: 3400,
    liftFirst: true,
    phases: ["Pulling down", "Bar at the chest", "Letting it rise", "Arms straight"],
    muscles: musclesOf(
      { lats: 0.75, biceps: 0.55, traps: 0.45, rearDelt: 0.4, pecMajor: 0.2 },
      { forearms: 0.45, abs: 0.15, lowerBack: 0.15 },
    ),
  },

  // Just hanging: the grip does the most; the lats and lower traps keep the
  // shoulders from creeping up to the ears. A hold.
  deadHang: {
    name: "Dead hang",
    rig: "body",
    rigOptions: { pose: "deadHang" },
    hold: 0,
    cycleMs: 4000,
    muscles: musclesOf({}, { forearms: 0.65, lats: 0.35, traps: 0.3, biceps: 0.2, abs: 0.2, rearDelt: 0.15 }),
  },

  // ---- Rows: the hands pull in toward the trunk. The lats lead, with the
  // middle traps and rhomboids squeezing the shoulder blades together, the
  // rear shoulder and the biceps; the grip holds on (Fenwick et al. 2009
  // compared bent-over, one-arm, inverted and standing cable rows; Lehman et
  // al. 2004 the seated row). Depth 1 is the hands pulled in.

  // One arm at a time, the other hand and knee on a bench. Only the rowing
  // (near, left) side's arm and back go red in 3D; the trunk braces both sides.
  dbRow: {
    name: "One-arm dumbbell row",
    rig: "body",
    rigOptions: { pose: "dbRow", oneArm: true },
    cycleMs: 3200,
    liftFirst: true,
    phases: ROW_PHASES,
    muscles: oneSide(
      musclesOf(
        { lats: 0.8, traps: 0.68, rearDelt: 0.6, biceps: 0.5 },
        { forearms: 0.45, lowerBack: 0.25, obliques: 0.25, abs: 0.12 },
      ),
      ["lats", "traps", "rearDelt", "biceps", "forearms"],
    ),
  },

  // Bent to about 45° with nothing to lean on: the lower back works hardest
  // of any row to hold the hinge, with the hamstrings and glutes.
  barbellRow: {
    name: "Barbell row",
    rig: "body",
    rigOptions: { pose: "barbellRow" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ROW_PHASES,
    muscles: musclesOf(
      { lats: 0.8, traps: 0.75, rearDelt: 0.6, biceps: 0.5 },
      { lowerBack: 0.55, forearms: 0.5, hamstrings: 0.3, glutes: 0.25, abs: 0.15 },
    ),
  },

  // Body straight under a bar, heels down: the middle traps work about as
  // hard as the lats, and the glutes and trunk hold the plank.
  invertedRow: {
    name: "Inverted row",
    rig: "body",
    rigOptions: { pose: "invertedRow" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Pulling up", "Chest to the bar", "Lowering", "Arms straight"],
    muscles: musclesOf(
      { lats: 0.7, traps: 0.66, rearDelt: 0.55, biceps: 0.5 },
      { forearms: 0.45, glutes: 0.3, lowerBack: 0.3, hamstrings: 0.25, abs: 0.25 },
    ),
  },

  // Sitting tall, feet on the plate: the seat takes the load off the lower back.
  seatedCableRow: {
    name: "Seated cable row",
    rig: "body",
    rigOptions: { pose: "seatedCableRow" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Pulling", "Handle at the stomach", "Reaching forward", "Arms straight"],
    muscles: musclesOf(
      { lats: 0.72, traps: 0.7, rearDelt: 0.5, biceps: 0.45 },
      { forearms: 0.4, lowerBack: 0.3, abs: 0.1 },
    ),
  },

  // The same pull on the floor with a band round the feet. A home band is
  // usually lighter, and pulls hardest with the hands in. Estimates scaled
  // from the cable row.
  bandRow: {
    name: "Band row",
    rig: "body",
    rigOptions: { pose: "bandRow" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Pulling", "Hands at the stomach", "Reaching forward", "Arms straight"],
    muscles: musclesOf(
      { lats: 0.58, traps: 0.55, rearDelt: 0.45, biceps: 0.35 },
      { forearms: 0.3, lowerBack: 0.25, abs: 0.1 },
    ),
  },

  // ---- More rows, shrugs and the carry.

  // One arm, feet staggered and the free hand on the front knee: like the
  // one-arm dumbbell row, with a little more lower back for the hinge and
  // no bench to lean on. Estimates from the one-arm row.
  kbRow: {
    name: "Kettlebell row",
    rig: "body",
    rigOptions: { pose: "kbRow", oneArm: true },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Pulling", "Bell at the hip", "Lowering", "Arm straight"],
    muscles: oneSide(
      musclesOf(
        { lats: 0.76, traps: 0.62, rearDelt: 0.55, biceps: 0.48 },
        { forearms: 0.45, lowerBack: 0.35, obliques: 0.3, hamstrings: 0.2, glutes: 0.2, abs: 0.12 },
      ),
      ["lats", "traps", "rearDelt", "biceps", "forearms"],
    ),
  },

  // Chest on the pad: the lower back has nothing to hold, so it all goes to
  // the pull, with the middle traps close behind the lats. Estimates.
  machineRow: {
    name: "Machine row",
    rig: "body",
    rigOptions: { pose: "machineRow" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Pulling", "Elbows back", "Letting it out", "Arms straight"],
    muscles: musclesOf(
      { lats: 0.72, traps: 0.7, rearDelt: 0.55, biceps: 0.45 },
      { forearms: 0.4, lowerBack: 0.1 },
    ),
  },

  // Shrugs: the upper traps lift the shoulders, close to all-out with a
  // heavy weight (Ekstrom et al. 2003 measured the shrug among the hardest
  // upper-trap moves); the grip holds the weight. Depth 1 is shoulders up.
  dbShrug: {
    name: "Dumbbell shrug",
    rig: "body",
    rigOptions: { pose: "dbShrug" },
    cycleMs: 2800,
    liftFirst: true,
    phases: ["Shrugging up", "Hold", "Lowering", "Shoulders down"],
    muscles: musclesOf({ traps: 0.85 }, { forearms: 0.55, lowerBack: 0.15, abs: 0.1 }),
  },
  barbellShrug: {
    name: "Barbell shrug",
    rig: "body",
    rigOptions: { pose: "barbellShrug" },
    cycleMs: 2800,
    liftFirst: true,
    phases: ["Shrugging up", "Hold", "Lowering", "Shoulders down"],
    muscles: musclesOf({ traps: 0.88 }, { forearms: 0.55, lowerBack: 0.2, abs: 0.1 }),
  },

  // Walking with a heavy weight in each hand: the grip works hardest, the
  // traps hold the shoulders up and the trunk keeps you from tipping
  // (McGill et al. 2009 on strongman carries). Every muscle braces; the walk
  // runs one step a rep, legs taking turns.
  farmerCarry: {
    name: "Farmer's carry",
    rig: "body",
    rigOptions: { pose: "farmerCarry" },
    cycleMs: 1100,
    alternate: true,
    phases: ["Stepping", "Stepping", "Stepping", "Stepping"],
    muscles: musclesOf({}, { forearms: 0.78, traps: 0.6, obliques: 0.42, lowerBack: 0.4, abs: 0.3, glutes: 0.3, calves: 0.28, quads: 0.25 }),
  },

  // ---- Raises: the arm swings out from the side to shoulder height. The
  // side shoulder leads; the front shoulder and the upper traps help, more
  // as the arm rises (deltoid EMG of the lateral raise in Botton et al.
  // 2013). Bands and cables are estimates: a band pulls hardest at the top,
  // a low cable keeps pulling at the bottom. Depth 1 is arms up.

  lateralRaise: {
    name: "Lateral raise",
    rig: "body",
    rigOptions: { pose: "lateralRaise" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Raising", "Shoulder height", "Lowering", "Arms down"],
    muscles: musclesOf({ sideDelt: 0.82, traps: 0.45, frontDelt: 0.4, rearDelt: 0.3 }, { forearms: 0.15, abs: 0.1 }),
  },
  bandLateralRaise: {
    name: "Band lateral raise",
    rig: "body",
    rigOptions: { pose: "bandLateralRaise" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Raising", "Shoulder height", "Lowering", "Arms down"],
    muscles: musclesOf({ sideDelt: 0.72, traps: 0.45, frontDelt: 0.35, rearDelt: 0.28 }, { forearms: 0.15, abs: 0.1 }),
  },
  // One arm at a time: only the raising (near, left) side goes red in 3D.
  cableLateralRaise: {
    name: "Cable lateral raise",
    rig: "body",
    rigOptions: { pose: "cableLateralRaise", oneArm: true },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Raising", "Shoulder height", "Lowering", "Arm down"],
    muscles: oneSide(
      musclesOf({ sideDelt: 0.8, traps: 0.4, frontDelt: 0.38, rearDelt: 0.3 }, { obliques: 0.2, forearms: 0.15 }),
      ["sideDelt", "traps", "frontDelt", "rearDelt", "forearms"],
    ),
  },

  // Bent over, arms out to the sides: the rear shoulder leads with the
  // middle traps and rhomboids; the lower back holds the hinge. Estimates.
  rearDeltFly: {
    name: "Rear delt fly",
    rig: "body",
    rigOptions: { pose: "rearDeltFly" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Raising", "Squeeze", "Lowering", "Arms hanging"],
    muscles: musclesOf(
      { rearDelt: 0.8, traps: 0.65, sideDelt: 0.4 },
      { lowerBack: 0.35, hamstrings: 0.2, forearms: 0.15 },
    ),
  },

  // Face down, arms overhead in a Y: the lower and middle traps lead (one
  // of the best lower-trap moves in Ekstrom et al. 2003), with the rear and
  // side shoulder; the lower back lifts the chest a little.
  proneYRaise: {
    name: "Prone Y raise",
    rig: "body",
    rigOptions: { pose: "proneYRaise" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Lifting", "Hold", "Lowering", "Arms down"],
    muscles: musclesOf(
      { traps: 0.72, rearDelt: 0.5, sideDelt: 0.45 },
      { lowerBack: 0.35, glutes: 0.15, hamstrings: 0.1 },
    ),
  },

  // ---- Upper-back pulls, flys and dips.

  // Straight arms pulled apart: rear shoulder and middle traps. A band pulls
  // hardest at the end. Estimates.
  bandPullApart: {
    name: "Band pull-apart",
    rig: "body",
    rigOptions: { pose: "bandPullApart" },
    cycleMs: 2800,
    liftFirst: true,
    phases: ["Pulling apart", "Band at the chest", "Letting it back", "Arms in front"],
    muscles: musclesOf({ rearDelt: 0.7, traps: 0.62, sideDelt: 0.3 }, { forearms: 0.15, abs: 0.1 }),
  },

  // A rope to the forehead with the elbows high: the rear shoulder and the
  // traps lead, with the rotator cuff turning the arms out at the end.
  // Estimates.
  facePull: {
    name: "Face pull",
    rig: "body",
    rigOptions: { pose: "facePull" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Pulling", "Hands by the ears", "Letting it out", "Arms straight"],
    muscles: musclesOf(
      { rearDelt: 0.75, traps: 0.65, sideDelt: 0.4, biceps: 0.3 },
      { forearms: 0.3, abs: 0.15 },
    ),
  },

  // Arms open wide and hug back together: the chest works about as hard as
  // in a dumbbell bench press, with less front shoulder and almost no
  // triceps (Welsch et al. 2005). Depth 1 is arms open.
  dbFly: {
    name: "Dumbbell fly",
    rig: "body",
    rigOptions: { pose: "dbFly" },
    cycleMs: 3400,
    phases: ["Opening", "Stretch", "Hugging together", "Over the chest"],
    muscles: musclesOf({ pecMajor: 0.82, frontDelt: 0.45, biceps: 0.2 }, { forearms: 0.2, abs: 0.1 }),
  },

  // Standing between two pulleys: the cables keep pulling with the hands
  // together, so the chest works to the end. Depth 1 is hands together.
  // Estimates scaled from the fly.
  cableFly: {
    name: "Cable fly",
    rig: "body",
    rigOptions: { pose: "cableFly" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Hugging together", "Squeeze", "Opening", "Arms wide"],
    muscles: musclesOf({ pecMajor: 0.8, frontDelt: 0.42, serratus: 0.25, biceps: 0.15 }, { abs: 0.2, obliques: 0.15, forearms: 0.2 }),
  },

  // Lowering between parallel bars and pressing back up, leaning forward a
  // little: the chest and the triceps both work hard, with the front
  // shoulder. Estimates from bodyweight pressing EMG.
  dips: {
    name: "Dips",
    rig: "body",
    rigOptions: { pose: "dips" },
    cycleMs: 3200,
    phases: ["Lowering", "Bottom", "Pressing up", "Arms straight"],
    muscles: musclesOf(
      { pecMajor: 0.85, triceps: 0.8, frontDelt: 0.6, pecMinor: 0.4 },
      { abs: 0.3, lats: 0.2, forearms: 0.3 },
    ),
  },

  // ---- Curls: the elbow bends with the upper arm still. The biceps and
  // brachialis lead; the forearm muscles hold the weight and, with the
  // thumb up (hammer), the brachioradialis lifts too. Depth 1 is the top.

  dbCurl: {
    name: "Dumbbell curl",
    rig: "body",
    rigOptions: { pose: "dbCurl" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling", "Top", "Lowering", "Arms straight"],
    muscles: musclesOf({ biceps: 0.85, forearms: 0.4, frontDelt: 0.15 }, { abs: 0.1 }),
  },
  hammerCurl: {
    name: "Hammer curl",
    rig: "body",
    rigOptions: { pose: "hammerCurl" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling", "Top", "Lowering", "Arms straight"],
    muscles: musclesOf({ biceps: 0.78, forearms: 0.6, frontDelt: 0.15 }, { abs: 0.1 }),
  },
  barbellCurl: {
    name: "Barbell curl",
    rig: "body",
    rigOptions: { pose: "barbellCurl" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling", "Bar at the chest", "Lowering", "Arms straight"],
    muscles: musclesOf({ biceps: 0.88, forearms: 0.42, frontDelt: 0.18 }, { lowerBack: 0.15, abs: 0.12 }),
  },
  // A band pulls hardest at the top. Estimates.
  bandCurl: {
    name: "Band curl",
    rig: "body",
    rigOptions: { pose: "bandCurl" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling", "Top", "Lowering", "Arms straight"],
    muscles: musclesOf({ biceps: 0.72, forearms: 0.35, frontDelt: 0.12 }, { abs: 0.1 }),
  },
  // A low cable keeps pulling at the bottom too.
  cableCurl: {
    name: "Cable curl",
    rig: "body",
    rigOptions: { pose: "cableCurl" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling", "Bar at the chest", "Lowering", "Arms straight"],
    muscles: musclesOf({ biceps: 0.82, forearms: 0.4, frontDelt: 0.15 }, { abs: 0.12 }),
  },

  // ---- More curls, then triceps extensions. No surface EMG study covers
  // these five closely, so the peaks are estimates from the curls above and
  // from general elbow-extension EMG: the biceps or triceps lead, the
  // forearms grip, and whatever holds the upper arm still braces.

  // Both hands on the horns: a hard squeeze, so the forearms work more
  // than in a dumbbell curl. Estimates.
  kbCurl: {
    name: "Kettlebell curl",
    rig: "body",
    rigOptions: { pose: "kbCurl" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling", "Bell at the chest", "Lowering", "Arms straight"],
    muscles: musclesOf({ biceps: 0.82, forearms: 0.5, frontDelt: 0.15 }, { abs: 0.12 }),
  },
  // The leg sets the weight: the foot pushes down into the towel (hip and
  // knee extension against it), so the glutes and hamstrings of that leg
  // brace. Only the towel side shows red in 3D. Estimates.
  towelCurl: {
    name: "Towel curl",
    rig: "body",
    rigOptions: { pose: "towelCurl", oneLeg: true },
    cycleMs: 3400,
    liftFirst: true,
    phases: ["Curling", "Top", "Lowering", "Arms low"],
    muscles: oneSide(
      musclesOf({ biceps: 0.75, forearms: 0.55 }, { hamstrings: 0.3, glutes: 0.25, abs: 0.15 }),
      ["hamstrings", "glutes"],
    ),
  },
  // Arms overhead stretch the triceps' long head, so it works hard at the
  // bottom; the shoulders and upper traps hold the arms up and the abs stop
  // the back arching. Estimates.
  overheadDbExtension: {
    name: "Overhead triceps extension",
    rig: "body",
    rigOptions: { pose: "overheadDbExtension" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Straightening", "Arms straight", "Lowering", "Behind the head"],
    muscles: musclesOf({ triceps: 0.85 }, { frontDelt: 0.25, traps: 0.22, abs: 0.25, forearms: 0.25 }),
  },
  // Lying down, the upper arms point up and a little back; the lats and
  // the front shoulder keep them there. Estimates.
  skullCrusher: {
    name: "Skull crusher",
    rig: "body",
    rigOptions: { pose: "skullCrusher" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Straightening", "Arms straight", "Lowering", "Beside the head"],
    muscles: musclesOf({ triceps: 0.88 }, { lats: 0.2, frontDelt: 0.15, forearms: 0.3, abs: 0.1 }),
  },
  // Elbows pinned to the sides: the lats hold them there. Estimates.
  cablePushdown: {
    name: "Triceps pushdown",
    rig: "body",
    rigOptions: { pose: "cablePushdown" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Pushing down", "Arms straight", "Letting it rise", "Forearms level"],
    muscles: musclesOf({ triceps: 0.85 }, { lats: 0.22, abs: 0.2, forearms: 0.3 }),
  },

  // ---- Triceps and forearms, then the superman. Little published EMG
  // covers these closely, so most peaks are estimates scaled from the moves
  // above; each says where a study helped.

  // The pushdown with a band on a door: a home band is usually lighter than
  // the stack, and pulls hardest at the bottom. Estimates.
  bandPushdown: {
    name: "Band pushdown",
    rig: "body",
    rigOptions: { pose: "bandPushdown" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Pushing down", "Arms straight", "Letting it rise", "Forearms level"],
    muscles: musclesOf({ triceps: 0.75 }, { lats: 0.2, abs: 0.18, forearms: 0.25 }),
  },

  // Hands on a bench behind you, feet on the floor. An ACE-funded EMG
  // comparison of triceps moves (Boehler 2011) put bench dips close behind
  // the diamond push-up for the triceps; the front shoulder and chest take
  // the stretch at the bottom. Peaks are rounded from that and estimates.
  benchDip: {
    name: "Bench dip",
    rig: "body",
    rigOptions: { pose: "benchDip" },
    cycleMs: 3200,
    muscles: musclesOf(
      { triceps: 0.85, frontDelt: 0.55, pecMajor: 0.42, pecMinor: 0.3 },
      { traps: 0.22, lats: 0.2, forearms: 0.25, quads: 0.18, abs: 0.15 },
    ),
  },

  // Forearms on the thighs, only the wrists move: the wrist and finger
  // flexors (the palm side of the forearm) do the work; the back of the
  // forearm only steadies the hand. Estimates.
  wristCurl: {
    name: "Wrist curl",
    rig: "body",
    rigOptions: { pose: "wristCurl" },
    cycleMs: 2600,
    liftFirst: true,
    phases: ["Curling up", "Top", "Lowering", "Wrists down"],
    muscles: [
      { id: "forearms", name: "Forearm flexors", detail: "Wrist and finger flexors", group: "forearms", role: "mover", peak: 0.75, match: /flexor carpi|flexor digitorum (superficialis|profundus)|palmaris|flexor pollicis longus/ },
      { id: "wristExtensors", name: "Forearm extensors", detail: "Wrist extensors and brachioradialis", group: "forearms", role: "brace", peak: 0.15, match: /extensor carpi|brachioradialis/ },
      { ...CATALOGUE.biceps, role: "brace", peak: 0.1 },
    ],
  },

  // Wringing works every muscle round the forearm, flexors and extensors
  // together, and the turning muscles (pronators, supinators, the biceps)
  // twist it. Each rep wrings one way, the next the other. Estimates.
  towelWring: {
    name: "Towel wring",
    rig: "body",
    rigOptions: { pose: "towelWring" },
    cycleMs: 2400,
    alternate: true,
    liftFirst: true,
    phases: ["Wringing", "Squeeze", "Untwisting", "Hands level"],
    muscles: [
      { ...CATALOGUE.forearms, match: /carpi|digitorum superficialis|digitorum profundus|brachioradialis|pronator|palmaris|supinator/, peak: 0.7 },
      { ...CATALOGUE.biceps, role: "mover", peak: 0.3 },
      { ...CATALOGUE.triceps, role: "brace", peak: 0.12 },
      { ...CATALOGUE.frontDelt, role: "brace", peak: 0.12 },
      { ...CATALOGUE.abs, role: "brace", peak: 0.1 },
    ],
  },

  // Face down, arms overhead: lift the arms, chest and legs and hold. The
  // muscles along the spine lead, with the glutes and hamstrings lifting
  // the legs and the traps and rear shoulder lifting the arms. Estimates,
  // in line with prone back-extension EMG (the spine muscles near half of
  // their max).
  superman: {
    name: "Superman",
    rig: "body",
    rigOptions: { pose: "superman" },
    cycleMs: 4400,
    liftFirst: true,
    phases: ["Lifting", "Hold", "Lowering", "Resting"],
    muscles: musclesOf(
      { lowerBack: 0.6, glutes: 0.42, hamstrings: 0.32, traps: 0.35, rearDelt: 0.25 },
      { lats: 0.15, sideDelt: 0.12, calves: 0.1 },
    ),
  },

  // ---- Floor core. Peaks lean on the abdominal EMG comparisons that rank
  // these moves (Escamilla et al. 2006; the ACE-funded San Diego State
  // study, Anders 2001, which put the bicycle crunch first for both the
  // rectus abdominis and the obliques); the numbers themselves are rounded
  // estimates, not one study's values.

  // Knees bent, so the hip flexors stay fairly quiet and the abs do the curl.
  crunch: {
    name: "Crunch",
    rig: "body",
    rigOptions: { pose: "crunch" },
    cycleMs: 2800,
    liftFirst: true,
    phases: ["Curling up", "Squeeze", "Lowering", "Shoulders down"],
    muscles: musclesOf({ abs: 0.62, obliques: 0.35 }, { hipFlexors: 0.12 }),
  },

  // The abs and obliques hold the lower back flat while an arm and the
  // opposite leg reach away; the hip flexors lower and lift the leg.
  // Estimates.
  deadBug: {
    name: "Dead bug",
    rig: "body",
    rigOptions: { pose: "deadBug" },
    cycleMs: 3600,
    alternate: true,
    phases: ["Reaching out", "Hold", "Bringing back", "Tabletop"],
    muscles: musclesOf({ hipFlexors: 0.32, frontDelt: 0.15 }, { abs: 0.4, obliques: 0.36 }),
  },

  // Straight legs make a long lever: the hip flexors lift them and the abs
  // stop the pelvis tipping, hardest with the legs low.
  legRaise: {
    name: "Lying leg raise",
    rig: "body",
    rigOptions: { pose: "legRaise" },
    cycleMs: 4000,
    phases: ["Lowering", "Legs low", "Raising", "Legs up"],
    muscles: musclesOf({ abs: 0.58, hipFlexors: 0.55, obliques: 0.42 }, { lats: 0.1, triceps: 0.08 }),
  },

  // Each rep turns one elbow toward the other knee: the obliques lead, the
  // abs hold the shoulders up, the hip flexors pull the knee in.
  bicycleCrunch: {
    name: "Bicycle crunch",
    rig: "body",
    rigOptions: { pose: "bicycleCrunch" },
    cycleMs: 2200,
    alternate: true,
    liftFirst: true,
    phases: ["Twisting in", "Elbow to knee", "Switching", "Switching"],
    muscles: musclesOf({ obliques: 0.8, abs: 0.72, hipFlexors: 0.4 }),
  },

  // Sitting back, the abs and hip flexors hold the lean while the obliques
  // turn the chest side to side. Estimates.
  russianTwist: {
    name: "Russian twist",
    rig: "body",
    rigOptions: { pose: "russianTwist" },
    cycleMs: 2400,
    alternate: true,
    liftFirst: true,
    phases: ["Turning", "Hands by the hip", "Turning back", "Facing front"],
    muscles: musclesOf({ obliques: 0.6 }, { abs: 0.45, hipFlexors: 0.32, lowerBack: 0.15 }),
  },

  // ---- Hanging and standing core. EMG comparisons of ab moves rank the
  // hanging knee raise and the cable crunch near the top for the rectus
  // abdominis and obliques (Escamilla et al. 2006); the side bridge leads
  // for the obliques and works the glute medius hard (Ekstrom et al. 2007).
  // The numbers are rounded estimates, not one study's values.

  // The hip flexors lift the knees and the abs curl the pelvis up after
  // them; the grip and the lats hold you on the bar.
  hangingKneeRaise: {
    name: "Hanging knee raise",
    rig: "body",
    rigOptions: { pose: "hangingKneeRaise" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Knees up", "Squeeze", "Lowering", "Hanging"],
    muscles: musclesOf({ abs: 0.62, hipFlexors: 0.55, obliques: 0.45 }, { forearms: 0.5, lats: 0.3, traps: 0.15 }),
  },

  // The abs curl the chest down against the rope; the lats help pull it.
  // The hips stay still, so the hip flexors do little.
  cableCrunch: {
    name: "Cable crunch",
    rig: "body",
    rigOptions: { pose: "cableCrunch" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling down", "Squeeze", "Coming up", "Tall"],
    muscles: musclesOf({ abs: 0.72, obliques: 0.45 }, { lats: 0.2, forearms: 0.15 }),
  },

  // A hold on one forearm: the lower side's obliques and the hip's glute
  // medius keep the body from sagging; the shoulder holds you up.
  sidePlank: {
    name: "Side plank",
    rig: "body",
    rigOptions: { pose: "sidePlank", pose2d: "sidePlank2d" },
    hold: 0,
    cycleMs: 4000,
    muscles: musclesOf({}, { obliques: 0.62, glutes: 0.55, lowerBack: 0.35, abs: 0.3, sideDelt: 0.3, adductors: 0.2, serratus: 0.2 }),
  },

  // Pressing out lengthens the band's lever, so the obliques and abs work
  // hardest with the arms straight, stopping the turn. Estimates.
  pallofPress: {
    name: "Pallof press",
    rig: "body",
    rigOptions: { pose: "pallofPress" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Pressing out", "Hold", "Bringing in", "At the chest"],
    muscles: musclesOf({ obliques: 0.48, abs: 0.32, frontDelt: 0.25 }, { glutes: 0.15, pecMajor: 0.12 }),
  },

  // The obliques lower and lift the trunk sideways, the hamstrings and
  // glutes control the hinge, and the bell side's shoulder holds the weight
  // overhead. Estimates.
  kbWindmill: {
    name: "Kettlebell windmill",
    rig: "body",
    rigOptions: { pose: "kbWindmill", oneArm: true },
    cycleMs: 4200,
    phases: ["Lowering", "Bottom", "Standing up", "Top"],
    muscles: oneSide(
      musclesOf({ obliques: 0.55, hamstrings: 0.38, glutes: 0.35 }, { sideDelt: 0.35, frontDelt: 0.3, traps: 0.25, triceps: 0.2, lowerBack: 0.3, abs: 0.25 }),
      ["sideDelt", "frontDelt", "triceps"],
    ),
  },

  // ---- Back and hamstrings. The bird dog works the lumbar multifidus and
  // the glutes at moderate levels (Ekstrom et al. 2007); a 45° back
  // extension pushes the spinal erectors past half of their max with the
  // hamstrings and glutes behind them; the Nordic curl is among the hardest
  // hamstring moves measured, near its max on the way down; lying leg curls
  // work the hamstrings with the calves (gastrocnemius) helping bend the
  // knee. The numbers are rounded estimates, not one study's values.

  // An arm and the opposite leg reach away: the back and glutes lift and
  // hold the leg, the front shoulder and traps the arm, and the abs and
  // obliques stop the hips tipping.
  birdDog: {
    name: "Bird dog",
    rig: "body",
    rigOptions: { pose: "birdDog" },
    cycleMs: 3800,
    alternate: true,
    liftFirst: true,
    phases: ["Reaching out", "Hold", "Bringing back", "Hands and knees"],
    muscles: musclesOf({ lowerBack: 0.46, glutes: 0.42, hamstrings: 0.25, frontDelt: 0.28, traps: 0.22 }, { obliques: 0.3, abs: 0.2 }),
  },

  // The spinal erectors lift the trunk back to straight, with the glutes
  // and hamstrings straightening the hips.
  backExtension: {
    name: "Back extension",
    rig: "body",
    rigOptions: { pose: "backExtension" },
    cycleMs: 3600,
    phases: ["Lowering", "Bottom", "Raising", "Straight"],
    muscles: musclesOf({ lowerBack: 0.62, hamstrings: 0.45, glutes: 0.38 }, { traps: 0.15, calves: 0.1 }),
  },

  // The hamstrings brake the body's fall about the knees; the glutes and
  // back keep the hips straight so the hamstrings can't cheat.
  nordicCurl: {
    name: "Nordic curl",
    rig: "body",
    rigOptions: { pose: "nordicCurl" },
    cycleMs: 5200,
    liftFirst: true,
    phases: ["Lowering slowly", "Catch", "Pushing back up", "Tall"],
    muscles: musclesOf({ hamstrings: 0.9, calves: 0.3 }, { glutes: 0.38, lowerBack: 0.32, abs: 0.22 }),
  },

  // A band is light at the start and heaviest with the heels up.
  bandLegCurl: {
    name: "Band leg curl",
    rig: "body",
    rigOptions: { pose: "bandLegCurl" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling", "Squeeze", "Lowering", "Legs long"],
    muscles: musclesOf({ hamstrings: 0.55, calves: 0.28 }, { glutes: 0.12, lowerBack: 0.1 }),
  },

  // The machine keeps the load on the whole way; the hands hold the
  // handles to keep the hips down.
  machineLegCurl: {
    name: "Leg curl",
    rig: "body",
    rigOptions: { pose: "machineLegCurl" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Curling", "Squeeze", "Lowering", "Legs long"],
    muscles: musclesOf({ hamstrings: 0.75, calves: 0.35 }, { glutes: 0.12, forearms: 0.15, lowerBack: 0.1 }),
  },

  // ---- Leg machines and kickbacks. The leg press works the vasti hardest
  // with the glutes and adductors behind them, more as the knees come in
  // (Escamilla et al. 2001 compared it with the squat); the leg extension
  // isolates the quads, all four heads near their max at the top; a band
  // kickback works the gluteus maximus with the hamstrings, the trunk and
  // arms holding the hands-and-knees base still; a kettlebell goblet squat
  // works like the dumbbell one; a standing calf raise loads the
  // gastrocnemius and soleus near their max. The numbers are rounded
  // estimates, not one study's values.

  // The knees come in toward the chest and press the sled back up its rail.
  legPress: {
    name: "Leg press",
    rig: "body",
    rigOptions: { pose: "legPress" },
    cycleMs: 3400,
    phases: ["Lowering the sled", "Knees in", "Pressing", "Legs long"],
    muscles: musclesOf({ quads: 0.72, glutes: 0.42, adductors: 0.32, hamstrings: 0.15 }, { calves: 0.2, forearms: 0.15, abs: 0.12 }),
  },

  // Only the knees move: the quads straighten them against the roller.
  legExtension: {
    name: "Leg extension",
    rig: "body",
    rigOptions: { pose: "legExtension" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Straightening", "Squeeze", "Lowering", "Knees bent"],
    muscles: musclesOf({ quads: 0.85 }, { forearms: 0.15, abs: 0.1 }),
  },

  // The glutes drive the leg back and up against the band; the hamstrings
  // help; the lower back, abs and obliques stop the back arching; the
  // shoulders and triceps hold the body up on straight arms.
  bandKickback: {
    name: "Band glute kickback",
    rig: "body",
    rigOptions: { pose: "bandKickback" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Kicking back", "Squeeze", "Bringing in", "Knee under hip"],
    muscles: oneSide(
      musclesOf({ glutes: 0.58, hamstrings: 0.35 }, { lowerBack: 0.25, abs: 0.2, obliques: 0.2, frontDelt: 0.2, triceps: 0.15 }),
      ["glutes", "hamstrings"],
    ),
  },

  // As the dumbbell goblet squat, the hands squeezing the horns a little
  // harder than cupping a dumbbell.
  kbGobletSquat: {
    name: "Kettlebell goblet squat",
    rig: "body",
    rigOptions: { pose: "kbGobletSquat" },
    cycleMs: 3400,
    phases: SQUAT_PHASES,
    muscles: musclesOf(
      { quads: 0.66, glutes: 0.45, adductors: 0.35, hamstrings: 0.18 },
      { abs: 0.32, lowerBack: 0.3, obliques: 0.24, forearms: 0.3, biceps: 0.25, frontDelt: 0.22, traps: 0.2, calves: 0.18 },
    ),
  },

  // The calves lift the whole body onto the toes and lower it under control.
  calfRaise: {
    name: "Standing calf raise",
    rig: "body",
    rigOptions: { pose: "calfRaise" },
    cycleMs: 2800,
    liftFirst: true,
    phases: ["Rising", "Top", "Lowering", "Heels down"],
    muscles: musclesOf({ calves: 0.82 }, { quads: 0.1, glutes: 0.1, abs: 0.1 }),
  },

  // ---- Calves. The same rise onto the toes with more load: the
  // gastrocnemius and soleus work near their max either way. Holding
  // dumbbells adds the grip and the upper traps holding them up; the
  // machine's yoke loads the spine, so the trunk braces harder instead.
  // Rounded estimates, not one study's values.

  dbCalfRaise: {
    name: "Dumbbell calf raise",
    rig: "body",
    rigOptions: { pose: "dbCalfRaise" },
    cycleMs: 3000,
    liftFirst: true,
    phases: ["Rising", "Pause at the top", "Lowering", "Full stretch"],
    muscles: musclesOf({ calves: 0.86 }, { forearms: 0.3, traps: 0.22, abs: 0.12, quads: 0.1, glutes: 0.1 }),
  },

  // The shoulders push up into the yoke and the calves lift it.
  machineCalfRaise: {
    name: "Machine calf raise",
    rig: "body",
    rigOptions: { pose: "machineCalfRaise" },
    cycleMs: 3200,
    liftFirst: true,
    phases: ["Rising", "Top", "Lowering slowly", "Full stretch"],
    muscles: musclesOf({ calves: 0.88 }, { abs: 0.18, lowerBack: 0.18, traps: 0.15, forearms: 0.12, quads: 0.12, glutes: 0.1 }),
  },
};

// Which exercises have muscle data so far. New ones are added five a day,
// in the order of data/muscleViewQueue.js.
export const BY_EXERCISE = {
  "push-up": "pushup",
  "incline-push-up": "inclinePushup",
  "decline-push-up": "declinePushup",
  "diamond-push-up": "diamondPushup",
  "pike-push-up": "pikePushup",
  plank: "plank",
  "bodyweight-squat": "bodyweightSquat",
  "goblet-squat": "gobletSquat",
  "back-squat": "backSquat",
  "jump-squat": "jumpSquat",
  "wall-sit": "wallSit",
  "romanian-deadlift": "romanianDeadlift",
  deadlift: "deadlift",
  "db-rdl": "dbRdl",
  "kb-swing": "kbSwing",
  "single-leg-rdl": "singleLegRdl",
  "glute-bridge": "gluteBridge",
  "single-leg-bridge": "singleLegBridge",
  "hip-thrust": "hipThrust",
  "db-hip-thrust": "dbHipThrust",
  "hamstring-walkout": "hamstringWalkout",
  "split-squat": "splitSquat",
  "bulgarian-split-squat": "bulgarianSplitSquat",
  "walking-lunge": "walkingLunge",
  "db-lunge": "dbLunge",
  "step-up": "stepUp",
  "db-bench-press": "dbBenchPress",
  "barbell-bench-press": "barbellBenchPress",
  "incline-db-press": "inclineDbPress",
  "db-floor-press": "dbFloorPress",
  "close-grip-bench": "closeGripBench",
  "db-shoulder-press": "dbShoulderPress",
  "barbell-ohp": "barbellOhp",
  "machine-shoulder-press": "machineShoulderPress",
  "machine-chest-press": "machineChestPress",
  "band-chest-press": "bandChestPress",
  "pull-up": "pullUp",
  "chin-up": "chinUp",
  "negative-pull-up": "negativePullUp",
  "lat-pulldown": "latPulldown",
  "dead-hang": "deadHang",
  "db-row": "dbRow",
  "barbell-row": "barbellRow",
  "inverted-row": "invertedRow",
  "seated-cable-row": "seatedCableRow",
  "band-row": "bandRow",
  "kb-row": "kbRow",
  "machine-row": "machineRow",
  "db-shrug": "dbShrug",
  "barbell-shrug": "barbellShrug",
  "farmer-carry": "farmerCarry",
  "lateral-raise": "lateralRaise",
  "band-lateral-raise": "bandLateralRaise",
  "cable-lateral-raise": "cableLateralRaise",
  "rear-delt-fly": "rearDeltFly",
  "prone-y-raise": "proneYRaise",
  "band-pull-apart": "bandPullApart",
  "face-pull": "facePull",
  "db-fly": "dbFly",
  "cable-fly": "cableFly",
  dips: "dips",
  "db-curl": "dbCurl",
  "hammer-curl": "hammerCurl",
  "barbell-curl": "barbellCurl",
  "band-curl": "bandCurl",
  "cable-curl": "cableCurl",
  "kb-curl": "kbCurl",
  "towel-curl": "towelCurl",
  "overhead-db-extension": "overheadDbExtension",
  "skull-crusher": "skullCrusher",
  "cable-pushdown": "cablePushdown",
  "band-pushdown": "bandPushdown",
  "bench-dip": "benchDip",
  "wrist-curl": "wristCurl",
  "towel-wring": "towelWring",
  superman: "superman",
  crunch: "crunch",
  "dead-bug": "deadBug",
  "leg-raise": "legRaise",
  "bicycle-crunch": "bicycleCrunch",
  "russian-twist": "russianTwist",
  "hanging-knee-raise": "hangingKneeRaise",
  "cable-crunch": "cableCrunch",
  "side-plank": "sidePlank",
  "pallof-press": "pallofPress",
  "kb-windmill": "kbWindmill",
  "bird-dog": "birdDog",
  "back-extension": "backExtension",
  "nordic-curl": "nordicCurl",
  "band-leg-curl": "bandLegCurl",
  "machine-leg-curl": "machineLegCurl",
  "leg-press": "legPress",
  "leg-extension": "legExtension",
  "band-kickback": "bandKickback",
  "kb-goblet-squat": "kbGobletSquat",
  "calf-raise": "calfRaise",
  "db-calf-raise": "dbCalfRaise",
  "machine-calf-raise": "machineCalfRaise",
};
export const movementFor = exercise => MOVEMENTS[BY_EXERCISE[exercise?.id]] ?? null;

const ease = v => (1 - Math.cos(Math.PI * v)) / 2;

/**
 * Where in the rep we are, from the time since it started.
 * depth: 0 at the top, 1 at the bottom. pressing: true on the way up.
 */
export function repAt(ms, cycleMs) {
  const x = (((ms % cycleMs) + cycleMs) % cycleMs) / cycleMs;
  if (x < 0.4) return { depth: ease(x / 0.4), pressing: false, label: "Lowering", phase: 0, at: x };
  if (x < 0.5) return { depth: 1, pressing: false, label: "Bottom", phase: 1, at: x };
  if (x < 0.8) return { depth: 1 - ease((x - 0.5) / 0.3), pressing: true, label: "Pressing up", phase: 2, at: x };
  return { depth: 0, pressing: false, label: "Top", phase: 3, at: x };
}

/**
 * Where a movement is at this moment. A hold (movement.hold is its depth)
 * stays put; everything else runs the rep cycle.
 */
export function repFor(movement, ms) {
  // A movement can bring its own timing (LimberFox's slow stretches do).
  if (movement.repAt) return movement.repAt(ms);
  if (movement.hold != null) return { depth: movement.hold, pressing: false, hold: true, label: "Hold" };
  const rep = repAt(ms, movement.cycleMs);
  // A move that alternates legs runs two reps a cycle: stride says which.
  if (movement.alternate) rep.stride = Math.floor((((ms % (2 * movement.cycleMs)) + 2 * movement.cycleMs) % (2 * movement.cycleMs)) / movement.cycleMs);
  if (movement.phases) rep.label = movement.phases[rep.phase];
  // Bridges work on the way to depth 1 (hips up), not on the way back.
  if (movement.liftFirst) rep.pressing = rep.phase === 0;
  // A slow lower starts at depth 1 (the top) and works on the way down.
  if (movement.lowerFirst) {
    rep.depth = 1 - rep.depth;
    rep.pressing = rep.phase === 0;
  }
  // A jump leaves the floor in the "top" part of the rep, and lands by its end.
  if (movement.jump && rep.phase === 3) {
    rep.air = Math.sin(Math.PI * Math.min(1, (rep.at - 0.8) / 0.17));
    rep.pressing = true;
  }
  return rep;
}

/** How hard one muscle works at this point in the rep, 0 to 1. */
export function effort(muscle, rep) {
  const { depth, pressing } = rep;
  if (rep.hold) return muscle.peak;
  if (muscle.role === "brace") return muscle.peak * (0.82 + 0.18 * depth);
  // Movers: lighter at the top, hardest at the bottom and while pressing.
  const push = pressing ? 1 : 0.8;
  return muscle.peak * (0.3 + 0.7 * depth * push + (pressing ? 0.12 * (1 - depth) : 0));
}

/** Effort for every muscle in a movement, by id. */
export function efforts(movement, rep) {
  const out = {};
  for (const m of movement.muscles) out[m.id] = Math.min(1, effort(m, rep));
  return out;
}

/** The muscle a 3D part belongs to in this movement, or null. */
export function muscleForPart(movement, partName) {
  const n = partName.toLowerCase();
  return movement.muscles.find(m => m.match.test(n)) ?? null;
}

// Grey at rest, then deeper red the harder a muscle works.
const REST = [199, 194, 191];
const STOPS = [
  [0.15, REST],
  [0.3, [219, 153, 140]],
  [0.5, [237, 77, 51]],
  [0.75, [219, 18, 15]],
  [1, [153, 0, 10]],
];

/** The colour for an effort level, as [r, g, b] 0–255. */
export function effortRgb(level) {
  const v = Math.max(0, Math.min(1, level));
  if (v <= STOPS[0][0]) return REST;
  for (let i = 1; i < STOPS.length; i++) {
    const [b, cb] = STOPS[i];
    const [a, ca] = STOPS[i - 1];
    if (v <= b) {
      const t = (v - a) / (b - a);
      return ca.map((c, k) => Math.round(c + (cb[k] - c) * t));
    }
  }
  return STOPS[STOPS.length - 1][1];
}

export const effortCss = level => `rgb(${effortRgb(level).join(" ")})`;
