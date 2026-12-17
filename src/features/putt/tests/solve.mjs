// Finds a way round every hole, so we know each one can be played:
//   node src/features/putt/tests/solve.mjs          (prints what it finds)
//   node src/features/putt/tests/solve.mjs --write  (saves solutions.json,
//                                                    which validate.mjs replays)
// A beam search: from the tee, try putts all round the clock at a spread of
// strengths, keep the few that finish nearest the cup (by walking distance,
// round the walls), and go again from those.
import { writeFileSync } from "node:fs";
import { COURSES } from "../model/courses.js";
import { BALL_R, inPoly, onFloor, simulate, staticWalls } from "../model/physics.js";

const CELL = 0.1;

function distanceMap(hole) {
  const xs = hole.floor.flatMap((f) => f.pts.map((p) => p[0]));
  const ys = hole.floor.flatMap((f) => f.pts.map((p) => p[1]));
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const nx = Math.ceil((Math.max(...xs) - x0) / CELL) + 1;
  const ny = Math.ceil((Math.max(...ys) - y0) / CELL) + 1;
  const walls = staticWalls(hole);
  const free = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const x = x0 + i * CELL;
      const y = y0 + j * CELL;
      if (!onFloor(hole, x, y)) continue;
      if ((hole.hazards ?? []).some((z) => (z.pts ? inPoly(x, y, z.pts) : Math.hypot(x - z.x, y - z.y) < z.r))) continue;
      let near = false;
      for (const w of walls) {
        const dx = w[2] - w[0];
        const dy = w[3] - w[1];
        const u = Math.max(0, Math.min(1, ((x - w[0]) * dx + (y - w[1]) * dy) / (dx * dx + dy * dy)));
        if (Math.hypot(x - w[0] - u * dx, y - w[1] - u * dy) < BALL_R + 0.04) near = true;
      }
      if (!near) free[j * nx + i] = 1;
    }
  const dist = new Float32Array(nx * ny).fill(Infinity);
  const ci = Math.round((hole.cup[0] - x0) / CELL);
  const cj = Math.round((hole.cup[1] - y0) / CELL);
  const queue = [[ci, cj]];
  dist[cj * nx + ci] = 0;
  // Plain Dijkstra-ish relaxation (grids are small).
  while (queue.length) {
    const [i, j] = queue.shift();
    const d0 = dist[j * nx + i];
    for (const [di, dj, c] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]]) {
      const a = i + di;
      const b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= ny || !free[b * nx + a]) continue;
      const nd = d0 + c * CELL;
      if (nd < dist[b * nx + a] - 1e-6) {
        dist[b * nx + a] = nd;
        queue.push([a, b]);
      }
    }
  }
  return (x, y) => {
    const i = Math.round((x - x0) / CELL);
    const j = Math.round((y - y0) / CELL);
    const d = dist[j * nx + i];
    // Portal holes: somewhere the walk can't reach still counts, by straight line.
    return Number.isFinite(d) ? d : 50 + Math.hypot(x - hole.cup[0], y - hole.cup[1]);
  };
}

export function solve(hole, { depth = 4, beam = 6, angles = 120, powers = 14, t0s = [0, 0.7, 1.9] } = {}) {
  const far = distanceMap(hole);
  let front = [{ at: hole.tee, shots: [] }];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const node of front) {
      for (let a = 0; a < angles; a++)
        for (let p = 1; p <= powers; p++)
          for (const t0 of hole.movers || hole.cupMove ? t0s : [0]) {
            const shot = { angle: (a / angles) * 2 * Math.PI, power: p / powers, t0 };
            const r = simulate(hole, node.at, shot, { record: false });
            const shots = [...node.shots, shot];
            if (r.sunk) return shots;
            if (r.hazard) continue;
            next.push({ at: r.end, shots, d: far(r.end[0], r.end[1]) });
          }
    }
    next.sort((a, b) => a.d - b.d);
    // Keep a spread: not six balls in the same spot.
    front = [];
    for (const n of next) {
      if (front.some((f) => Math.hypot(f.at[0] - n.at[0], f.at[1] - n.at[1]) < 0.5)) continue;
      front.push(n);
      if (front.length >= beam) break;
    }
  }
  return null;
}

if (process.argv[1]?.endsWith("solve.mjs")) {
  const out = {};
  for (const course of Object.values(COURSES)) {
    out[course.id] = [];
    for (const [i, hole] of course.holes.entries()) {
      const t = Date.now();
      const shots = solve(hole);
      out[course.id].push(shots);
      console.log(`${course.name} ${i + 1} ${hole.name} (par ${hole.par}): ${shots ? `${shots.length} strokes` : "NOT SOLVED"} ${Date.now() - t}ms`);
    }
  }
  if (process.argv.includes("--write")) writeFileSync(new URL("./solutions.json", import.meta.url), JSON.stringify(out) + "\n");
}
