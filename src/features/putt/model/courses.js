// PuttFox's two courses, nine holes each, as plain data that physics.js
// rolls the ball over and Course.jsx draws.
//
// Units are about a fifth of a metre: the ball's radius is 0.09, a lane is
// two or three units wide. x runs to the right and y runs up the hole from
// the tee.
//
// A hole:
//   floor     [{ pts, open }] the ground, as polygons. Every edge gets a rail
//             unless its index is in `open` (then the ball can roll off).
//   tee, cup  [x, y]
//   terrain   hills and ramps (see heightAt in physics.js)
//   blocks    [{ pts, h }] solid obstacles; walls [[x1,y1,x2,y2]] lone rails
//   bumpers   [{ x, y, r, e, kick }] round posts (kick: a pinball bumper)
//   hazards   [{ pts | x,y,r, kind: water | lava }]
//   surfaces  [{ pts | x,y,r, kind: sand | ice | rough }]
//   movers    windmill blades, spinning bars and sliding doors
//   portals   [{ from, to, r }]; jumps [{ x, y, r, lift }]; belts [{ pts, ax, ay }]
//   cupMove   { dx, dy, period } a cup that slides about

const rect = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
// Points around a circle (angle 0 points up the hole, π/2 to the right).
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / n;
  return [cx + r * Math.sin(a), cy + r * Math.cos(a)].map((v) => Math.round(v * 1000) / 1000);
});
// An n-sided circle, for round greens and arenas.
const ring = (cx, cy, r, n = 28, start = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.sin(start + (i * 2 * Math.PI) / n), cy + r * Math.cos(start + (i * 2 * Math.PI) / n)].map((v) => Math.round(v * 1000) / 1000));

const CLASSIC = {
  id: "classic",
  name: "Pinewood Park",
  blurb: "Nine holes like the course down the road: doglegs, a hill, the windmill and a pond.",
  theme: "park",
  maxStrokes: 6,
  holes: [
    {
      name: "Straight Shot",
      par: 2,
      tee: [0, 0],
      cup: [0, 8],
      floor: [{ pts: rect(-1.2, -1.2, 1.2, 9.4) }],
      terrain: [{ type: "bump", x: 0, y: 4.2, r: 1.1, h: 0.05 }],
    },
    {
      name: "Dogleg Left",
      par: 3,
      tee: [0, 0],
      cup: [-5.4, 7],
      floor: [
        {
          pts: [
            [-1.2, -1.2],
            [1.2, -1.2],
            [1.2, 8.4],
            [-6.8, 8.4],
            [-6.8, 5.6],
            [-1.2, 5.6],
          ],
        },
      ],
      bumpers: [{ x: -3.4, y: 7.0, r: 0.22 }],
    },
    {
      name: "Over the Hill",
      par: 2,
      tee: [0, 0],
      cup: [0.3, 10.6],
      floor: [{ pts: rect(-1.5, -1.2, 1.5, 12) }],
      terrain: [
        { type: "bump", x: 0, y: 5.2, r: 2.4, h: 0.42 },
        { type: "bump", x: 0.3, y: 10.6, r: 1, h: -0.05 },
      ],
    },
    {
      name: "The Windmill",
      par: 3,
      tee: [0, 0],
      cup: [0, 12.6],
      floor: [{ pts: rect(-1.6, -1.2, 1.6, 14) }],
      blocks: [
        { pts: rect(-1.6, 6.4, -0.36, 7.8), h: 1.2, look: "windmill" },
        { pts: rect(0.36, 6.4, 1.6, 7.8), h: 1.2, look: "windmill" },
      ],
      movers: [{ kind: "windmill", x: 0, y: 6.26, len: 0.75, speed: 1.6 }],
      windmill: { x: 0, y: 7.1 },
    },
    {
      name: "Post Office",
      par: 2,
      tee: [0, 0],
      cup: [0, 11.4],
      floor: [{ pts: rect(-1.7, -1.2, 1.7, 12.8) }],
      bumpers: [
        { x: -0.75, y: 4, r: 0.2 },
        { x: 0.75, y: 4, r: 0.2 },
        { x: 0, y: 6.3, r: 0.24 },
        { x: -1, y: 8.6, r: 0.2 },
        { x: 1, y: 8.6, r: 0.2 },
        { x: 0, y: 9.9, r: 0.14 },
      ],
    },
    {
      name: "The Pond",
      par: 2,
      tee: [0, 0],
      cup: [0.7, 10.8],
      floor: [{ pts: rect(-1.6, -1.2, 1.6, 12.4) }],
      hazards: [
        { pts: rect(-1.6, 4.2, -0.42, 7.6), kind: "water" },
        { pts: rect(0.42, 4.2, 1.6, 7.6), kind: "water" },
      ],
      bridge: { x0: -0.42, x1: 0.42, y0: 4.2, y1: 7.6 },
    },
    {
      name: "Zig Zag",
      par: 3,
      tee: [0, 0],
      cup: [4.9, 10.4],
      floor: [
        {
          pts: [
            [-1.2, -1.2],
            [1.2, -1.2],
            [1.2, 3.8],
            [6.2, 3.8],
            [6.2, 11.8],
            [3.6, 11.8],
            [3.6, 6.2],
            [-1.2, 6.2],
          ],
        },
      ],
    },
    {
      name: "Sand Trap",
      par: 2,
      tee: [0, 0],
      cup: [0.6, 10.2],
      floor: [{ pts: rect(-2, -1.2, 2, 12) }],
      terrain: [{ type: "plane", gx: -0.045 }],
      surfaces: [
        {
          kind: "sand",
          pts: [
            [-0.3, 7.6],
            [1.9, 7.6],
            [1.9, 9.0],
            [0.9, 9.2],
            [-0.3, 8.6],
          ],
        },
      ],
    },
    {
      name: "Up the Ramp",
      par: 3,
      tee: [0, 0],
      cup: [0, 11],
      floor: [{ pts: rect(-1.3, -1.2, 1.3, 12.6) }],
      terrain: [
        { type: "step", y0: 4.4, y1: 7, h: 0.5 },
        { type: "bump", x: 0, y: 11, r: 1.3, h: -0.07 },
      ],
      bumpers: [{ x: 0, y: 8.7, r: 0.18 }],
    },
  ],
};

const CRAZY = {
  id: "crazy",
  name: "The Impossible Nine",
  blurb: "Nine holes that couldn't exist: portals, launch pads, a black hole and a cup that runs away.",
  theme: "space",
  maxStrokes: 8,
  holes: [
    {
      name: "Warp Zone",
      par: 2,
      tee: [0, 0],
      cup: [0, 13.2],
      floor: [{ pts: rect(-1.5, -1.2, 1.5, 4.8) }, { pts: rect(-1.5, 9.6, 1.5, 14.4) }],
      portals: [
        { from: [0.6, 3.8], to: [0.6, 10.6], r: 0.34, color: "#2fd3ff" },
        { from: [-0.7, 3.8], to: [-8, 6], r: 0.34, color: "#ff5ad1" },
      ],
    },
    {
      name: "Spin Cycle",
      par: 3,
      tee: [0, 0],
      cup: [0, 7.4],
      floor: [
        {
          pts: [[-0.9, -1.2], [0.9, -1.2], ...arc(0, 7.4, 4.9, Math.PI - Math.asin(0.9 / 4.9), -Math.PI + Math.asin(0.9 / 4.9), 30)],
        },
      ],
      movers: [{ kind: "bar", x: 0, y: 7.4, inner: 0.55, len: 4.6, arms: 3, speed: 1.1 }],
    },
    {
      name: "Pinball Wizard",
      par: 3,
      tee: [0, 0],
      cup: [0, 12.4],
      surface: "ice",
      floor: [{ pts: rect(-2.4, -1.2, 2.4, 13.8) }],
      bumpers: [
        { x: -1.2, y: 3.2, r: 0.32, e: 1.1, kick: 1.2 },
        { x: 1.2, y: 3.2, r: 0.32, e: 1.1, kick: 1.2 },
        { x: 0, y: 5, r: 0.36, e: 1.1, kick: 1.6 },
        { x: -1.5, y: 6.8, r: 0.3, e: 1.1, kick: 1.2 },
        { x: 1.5, y: 6.8, r: 0.3, e: 1.1, kick: 1.2 },
        { x: -0.6, y: 8.6, r: 0.3, e: 1.1, kick: 1.4 },
        { x: 0.6, y: 8.6, r: 0.3, e: 1.1, kick: 1.4 },
        { x: -1.6, y: 10.6, r: 0.28, e: 1.1, kick: 1.2 },
        { x: 1.6, y: 10.6, r: 0.28, e: 1.1, kick: 1.2 },
      ],
      surfaces: [{ kind: "carpet", x: 0, y: 12.4, r: 1.3 }],
    },
    {
      name: "Leap of Faith",
      par: 2,
      tee: [0, 0],
      cup: [0, 13.6],
      floor: [{ pts: rect(-1.3, -1.2, 1.3, 5.4), open: [2] }, { pts: rect(-1.6, 9.6, 1.6, 15.2), open: [0] }],
      jumps: [{ x: 0, y: 4.4, r: 0.5, lift: 1.5, k: 0.55 }],
    },
    {
      name: "Black Hole",
      par: 3,
      tee: [0, 0],
      cup: [1.2, 12.6],
      floor: [{ pts: rect(-3, -1.2, 3, 14.2) }],
      terrain: [
        { type: "bump", x: -0.6, y: 6.6, r: 3.4, h: -0.75 },
        { type: "bump", x: 2.0, y: 3.8, r: 1.0, h: 0.35 },
      ],
      hazards: [{ x: -0.6, y: 6.6, r: 0.5, kind: "void" }],
    },
    {
      name: "Conveyor Chaos",
      par: 3,
      tee: [0, 0],
      cup: [0, 14],
      floor: [{ pts: rect(-1.8, -1.2, 1.8, 15.4) }],
      belts: [
        { pts: rect(-1.8, 2.6, 1.8, 4.0), ax: 5, ay: 0 },
        { pts: rect(-1.8, 5.6, 1.8, 7.0), ax: -5, ay: 0 },
        { pts: rect(-1.8, 8.6, 1.8, 10.0), ax: 5, ay: 0 },
        { pts: rect(-0.6, 11.2, 0.6, 12.4), ax: 0, ay: -6 },
      ],
      hazards: [
        { pts: rect(1.1, 4.0, 1.8, 5.6), kind: "lava" },
        { pts: rect(-1.8, 7.0, -1.1, 8.6), kind: "lava" },
        { pts: rect(1.1, 10.0, 1.8, 11.2), kind: "lava" },
      ],
    },
    {
      name: "Doors of Doom",
      par: 3,
      tee: [0, 0],
      cup: [0, 14],
      floor: [{ pts: rect(-1.6, -1.2, 1.6, 15.4) }],
      walls: [
        [-1.6, 4, -0.5, 4],
        [0.5, 4, 1.6, 4],
        [-1.6, 8, -0.5, 8],
        [0.5, 8, 1.6, 8],
        [-1.6, 11.6, -0.5, 11.6],
        [0.5, 11.6, 1.6, 11.6],
      ],
      movers: [
        { kind: "slide", a: [-0.6, 4.2], b: [0.6, 4.2], dx: 1.3, dy: 0, period: 3.2 },
        { kind: "slide", a: [-0.6, 8.2], b: [0.6, 8.2], dx: 1.3, dy: 0, period: 2.4, phase: 1.5 },
        { kind: "slide", a: [-0.6, 11.8], b: [0.6, 11.8], dx: 1.3, dy: 0, period: 1.7, phase: 3 },
      ],
    },
    {
      name: "Mount Doom-ish",
      par: 3,
      tee: [0, 0],
      cup: [0, 9],
      floor: [{ pts: ring(0, 6.4, 7.3, 32) }],
      terrain: [{ type: "cone", x: 0, y: 9, r: 4.4, r0: 1.0, h: 1.05, crater: 0.32 }],
      hazards: [
        { x: -3.4, y: 9.6, r: 1.0, kind: "lava" },
        { x: 3.4, y: 9.6, r: 1.0, kind: "lava" },
        { x: 0, y: 13.2, r: 0.9, kind: "lava" },
      ],
    },
    {
      name: "The Impossible Hole",
      par: 4,
      tee: [0, 0],
      cup: [0, 15.6],
      cupMove: { dx: 1.5, dy: 0, period: 4.6 },
      floor: [
        { pts: rect(-1.4, -1.2, 1.4, 5.6) },
        { pts: rect(-2.6, 9.2, 2.6, 17) },
      ],
      portals: [{ from: [0, 4.6], to: [0, 10.2], r: 0.38, color: "#2fd3ff" }],
      movers: [{ kind: "bar", x: 0, y: 13.2, inner: 0, len: 1.7, arms: 2, speed: -1.7 }],
      bumpers: [
        { x: -1.6, y: 11.6, r: 0.26, e: 1.05, kick: 1 },
        { x: 1.6, y: 11.6, r: 0.26, e: 1.05, kick: 1 },
      ],
      belts: [{ pts: rect(-1.4, 1.4, 1.4, 2.6), ax: 0, ay: -3 }],
    },
  ],
};

export const COURSES = { classic: CLASSIC, crazy: CRAZY };
export const COURSE_IDS = Object.keys(COURSES);
export const courseOf = (id) => COURSES[id] ?? CLASSIC;
export const holeOf = (courseId, i) => courseOf(courseId).holes[i];
export const parOf = (courseId) => courseOf(courseId).holes.reduce((a, h) => a + h.par, 0);
