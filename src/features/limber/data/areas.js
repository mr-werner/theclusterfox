// The trouble spots of a sitting life. Each area says why a chair causes it,
// how it shows up, the self-check that measures it, and the fixes in three
// layers: open it up (mobility and stretches), wake it up (activation and
// strength), and habits for the rest of the day.
//
// open / wake list move ids from data/moves.js, best first. tight / weak are
// LiftFox muscle groups, used for the body map and the links to BodyFox and
// LiftFox. spots place the area on the "where do you feel it?" body map
// (a 200 × 430 figure, front and back; pair mirrors the spot).

export const AREAS = [
  {
    id: "hips",
    name: "Tight hip flexors",
    short: "Hips",
    blurb: "The front of your hips shortens after hours in a chair.",
    why: "Sitting holds your hips bent at about 90° all day. The muscles across the front of the hip (the hip flexors) adapt to that short position. When you stand, they pull your pelvis forward, which can arch your low back, shorten your stride and keep your glutes from doing their job.",
    signs: [
      "The front of your hip feels tight when you stand up or take a long step",
      "Your low back arches or aches after standing for a while",
      "Lunges pull hard across the front of the back leg",
    ],
    check: "thomas",
    open: ["half-kneeling-hip-flexor", "standing-hip-flexor", "worlds-greatest", "hip-90-90", "couch-stretch", "frog-rock", "deep-squat-hold"],
    wake: ["glute-bridge", "dead-bug", "split-squat", "glute-squeeze"],
    habits: [
      "Stand up every 30 to 45 minutes, even for a minute.",
      "Try a standing desk for part of the day, or take calls on your feet.",
      "Sit with your hips a little higher than your knees.",
    ],
    tight: ["quads"],
    weak: ["glutes", "abs"],
    spots: [{ view: "front", x: 80, y: 198, pair: true }],
  },
  {
    id: "glutes",
    name: "Sleepy glutes",
    short: "Glutes",
    blurb: "Sit on them all day and they forget how to work.",
    why: "Your glutes are the biggest muscles in your body, and sitting turns them into a cushion. With the hips always bent and the glutes rarely asked to extend them, other muscles (the low back and hamstrings) take over their work. That can leave your back tired and your hips unstable on stairs and runs.",
    signs: [
      "You feel bridges and hip thrusts in your hamstrings or low back more than your glutes",
      "Your knees cave in when you squat or step down",
      "Your hip drops when you stand on one leg",
    ],
    check: "bridgeHold",
    open: ["figure-four", "seated-figure-four", "hip-90-90"],
    wake: ["glute-bridge", "clamshell", "side-leg-raise", "band-walk", "glute-squeeze", "single-leg-bridge", "step-up", "split-squat", "single-leg-rdl"],
    habits: [
      "Squeeze your glutes for five seconds every time you stand up.",
      "Take the stairs and push through your whole foot.",
      "When you pick something up, hinge at your hips instead of rounding your back.",
    ],
    tight: [],
    weak: ["glutes"],
    spots: [{ view: "back", x: 80, y: 216, pair: true }],
  },
  {
    id: "upperBack",
    name: "Stiff upper back",
    short: "Upper back",
    blurb: "The middle of your spine stops twisting and straightening.",
    why: "Your upper (thoracic) spine is built to rotate and extend, but a day leaning toward a screen holds it rounded and still. When it stiffens, your neck, shoulders and low back have to move more to make up for it, which is often where the aches turn up.",
    signs: [
      "You can't sit or stand tall without effort",
      "Twisting to look behind you is mostly your neck",
      "Raising your arms overhead arches your low back",
    ],
    check: "seatedTwist",
    open: ["open-book", "thread-needle", "chair-extension", "seated-twist", "quadruped-rotation", "cat-cow", "seated-cat-cow", "worlds-greatest"],
    wake: ["prone-ytw", "reverse-snow-angel", "wall-angel", "band-row", "blade-squeeze"],
    habits: [
      "Raise your screen so the top edge is at eye level.",
      "Lean back against your chair's backrest instead of perching forward.",
      "Every hour, lace your hands behind your head and lean back over the chair.",
    ],
    tight: ["abs", "chest"],
    weak: ["traps", "lowerBack"],
    spots: [{ view: "back", x: 100, y: 104 }],
  },
  {
    id: "shoulders",
    name: "Rounded shoulders",
    short: "Shoulders",
    blurb: "Keyboard arms pull your shoulders forward.",
    why: "With your hands in front of you on a keyboard, mouse or phone for hours, the chest muscles shorten and the muscles between your shoulder blades are left stretched and weak. Your shoulders slide forward and up, which can pinch when you reach overhead and adds load to your neck.",
    signs: [
      "Your knuckles face forward when your arms hang by your sides",
      "Your shoulders creep up toward your ears when you concentrate",
      "Reaching overhead feels blocked or pinchy",
    ],
    check: "wallReach",
    open: ["doorway-pec", "chest-opener", "open-book", "childs-pose", "thread-needle", "side-bend"],
    wake: ["wall-angel", "band-pull-apart", "band-row", "prone-ytw", "scap-push-up", "blade-squeeze", "reverse-snow-angel"],
    habits: [
      "Keep your elbows by your sides and your keyboard close.",
      "Use a headset instead of cradling the phone.",
      "Every time you stand, roll your shoulders back and down.",
    ],
    tight: ["chest", "shoulders", "lats"],
    weak: ["traps", "shoulders"],
    spots: [{ view: "front", x: 72, y: 80, pair: true }],
  },
  {
    id: "neck",
    name: "Forward head (tech neck)",
    short: "Neck",
    blurb: "Your head drifts toward the screen and your neck pays for it.",
    why: "Your head weighs about as much as a bowling ball. Every inch it drifts forward toward a screen makes the muscles at the back of your neck and top of your shoulders work harder to hold it up, while the deep muscles at the front that should hold it in place go quiet.",
    signs: [
      "Tight, achy upper traps or headaches at the base of your skull by afternoon",
      "Your ears sit in front of your shoulders when someone looks at you from the side",
      "Turning your head to check your blind spot feels stiff",
    ],
    check: "wallHead",
    open: ["upper-trap-stretch", "levator-stretch", "neck-turns", "chest-opener", "chair-extension", "seated-cat-cow"],
    wake: ["chin-tuck", "wall-stand", "chin-nod-lift", "wall-angel", "blade-squeeze"],
    habits: [
      "Bring your phone up to eye level instead of looking down at it.",
      "Set your screen an arm's length away with the top at eye level.",
      "Do five chin tucks every time a notification pulls you to your phone.",
    ],
    tight: ["traps"],
    weak: ["traps"],
    spots: [
      { view: "front", x: 100, y: 58 },
      { view: "back", x: 100, y: 60 },
    ],
  },
  {
    id: "lowBack",
    name: "Stiff low back",
    short: "Low back",
    blurb: "A low back that's stiff from sitting and tired from standing.",
    why: "Sitting for long stretches holds your low back in one position, usually slumped, and lets the muscles that brace your trunk switch off. Tight hips and quiet glutes then push more work onto the low back. Most everyday low back stiffness gets better with movement, a stronger trunk and better hips.",
    signs: [
      "Stiffness when you first stand up after sitting",
      "An ache after standing or walking for a while",
      "Bending forward to pick things up feels guarded",
    ],
    check: "sidePlank",
    open: ["cat-cow", "seated-cat-cow", "pelvic-tilt", "knees-to-chest", "childs-pose", "supine-twist", "seated-twist"],
    wake: ["bird-dog", "dead-bug", "curl-up", "glute-bridge", "side-plank", "wall-hinge", "pallof-press"],
    habits: [
      "Change position often. The best posture is your next one.",
      "Walk for five to ten minutes after meals.",
      "Hinge at the hips to lift, keeping your back long.",
    ],
    tight: ["lowerBack"],
    weak: ["abs", "obliques", "glutes"],
    spots: [{ view: "back", x: 100, y: 172 }],
  },
  {
    id: "hamstrings",
    name: "Tight hamstrings",
    short: "Hamstrings",
    blurb: "The backs of your legs never get to straighten.",
    why: "In a chair your knees stay bent, so your hamstrings rarely reach their full length. They also often feel tight because they're weak or overworked, helping out sleepy glutes. Stretching helps, but strengthening them through a long range helps more.",
    signs: [
      "You can't touch your toes with straight legs",
      "Sitting with your legs straight out rounds your back",
      "Your back rounds early when you bend to pick something up",
    ],
    check: "toeTouch",
    open: ["lying-hamstring", "seated-hamstring", "worlds-greatest", "wall-hinge"],
    wake: ["single-leg-rdl", "hamstring-walkout", "glute-bridge", "wall-hinge"],
    habits: [
      "Stretch your legs out under the desk now and then.",
      "Practice the hip hinge every time you pick something up.",
    ],
    tight: ["hamstrings", "calves"],
    weak: ["hamstrings", "glutes"],
    spots: [{ view: "back", x: 82, y: 272, pair: true }],
  },
  {
    id: "ankles",
    name: "Stiff ankles",
    short: "Ankles",
    blurb: "Shoes and chairs leave ankles that barely bend.",
    why: "Sitting and cushioned shoes mean your ankles rarely bend far. Stiff ankles change how you squat, walk and take stairs: your knees cave in, your heels lift or your back rounds to make up for it.",
    signs: [
      "Your heels lift when you squat",
      "Your knees cave in when you go down stairs",
      "Your calves feel tight first thing in the morning",
    ],
    check: "kneeWall",
    open: ["knee-to-wall", "calf-stretch", "deep-squat-hold", "ankle-circles"],
    wake: ["slow-calf-raise", "tib-raise", "single-leg-balance"],
    habits: [
      "Go barefoot at home when you can.",
      "Spend a few minutes a day in a supported deep squat.",
      "Draw ankle circles under your desk.",
    ],
    tight: ["calves"],
    weak: ["calves"],
    spots: [
      { view: "front", x: 78, y: 398, pair: true },
      { view: "back", x: 78, y: 352, pair: true },
    ],
  },
  {
    id: "wrists",
    name: "Desk wrists",
    short: "Wrists",
    blurb: "Hours of typing and clicking tighten forearms and wrists.",
    why: "Typing and mousing hold your wrists bent back and your fingers gripping, hour after hour, with very little variety. The forearm muscles tighten and the tendons through the wrist get little chance to glide through their full range.",
    signs: [
      "Achy or tight forearms after a long day at the keyboard",
      "Putting weight on your hands (push-ups, planks) bothers your wrists",
      "Stiff fingers first thing in the morning",
    ],
    check: "wristExt",
    open: ["wrist-flexor-stretch", "wrist-extensor-stretch", "prayer-stretch", "tendon-glides", "wrist-rocks"],
    wake: ["finger-spread", "wrist-curl"],
    habits: [
      "Keep your wrists straight and floating while you type, not resting bent on the desk edge.",
      "Switch your mouse hand or use keyboard shortcuts for part of the day.",
      "Shake out your hands every time you stand up.",
    ],
    tight: ["forearms"],
    weak: ["forearms"],
    spots: [{ view: "front", x: 50, y: 238, pair: true }],
  },
];

export const areaById = new Map(AREAS.map(a => [a.id, a]));

/** The areas most desk workers need, used until you pick your own. */
export const DEFAULT_FOCUS = ["hips", "upperBack", "shoulders", "glutes"];

export const GUIDE = [
  {
    title: "Why sitting stiffens you",
    text: "Your body adapts to the positions you spend the most time in. Eight hours in a chair teaches your hips to stay bent, your upper back to stay rounded and your glutes to stay switched off. The fix is the opposite: move often, open what's tight, and strengthen what's gone quiet.",
  },
  {
    title: "Mobility, then strength",
    text: "Stretching buys you new range, but your body only keeps range it can control. Each routine opens up an area first, then wakes up the muscles that hold the new position. That second half is what makes it last.",
  },
  {
    title: "A little, often",
    text: "Ten minutes a day beats an hour on Sunday. Short desk breaks through the day undo more than one long session, because they interrupt the sitting itself.",
  },
  {
    title: "How a stretch should feel",
    text: "A mild, steady pull you can breathe through, around 3 to 5 out of 10. Sharp pain, pinching in a joint, or numbness and tingling mean back off.",
  },
  {
    title: "Give it a few weeks",
    text: "Most people feel looser in the first week. Real changes in range and posture take four to eight weeks of regular work. Redo your checks every couple of weeks to see it.",
  },
];

/** When to stop and see a professional instead. */
export const RED_FLAGS = [
  "Pain that shoots down an arm or leg, or numbness, tingling or weakness",
  "Pain after a fall or injury, or pain that's getting steadily worse",
  "Pain at night that doesn't ease with rest or changing position",
  "Back pain with fever, unexplained weight loss, or trouble controlling your bladder or bowels",
  "Dizziness, a severe headache or vision changes when moving your neck",
];
