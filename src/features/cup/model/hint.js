// After a miss, a short tip on how far off the ball was: long or short, and
// left or right of the cup you called (or the nearest one), seen from the
// thrower's end.
import { CUP, cupZ, simulate } from "./physics.js";

export function missHint(last) {
  if (!last || !last.cups?.length) return null;
  const r = simulate({ swipe: last.swipe, wind: last.wind, shake: last.shake ?? { power: 0, aim: 0 }, cups: last.cups });
  if (r.cup != null) {
    if (last.called != null && r.cup !== last.called) return "It went in, but not in the cup you called.";
    return null;
  }
  const front = Math.min(...last.cups.map((c) => cupZ(c.d)));
  // Where the ball first comes down to cup height over the rack, or first
  // touches the table. Touching the table in front of the rack is short.
  let spot = null;
  let short = false;
  const touch = r.events.find((e) => e.type === "rim" || e.type === "wall")?.t ?? Infinity;
  for (let i = 1; i < r.path.length; i++) {
    const [x, y, z, t] = r.path[i];
    if (t >= touch || (y <= CUP.height && z >= front - CUP.rim * 2)) {
      spot = { x, z };
      break;
    }
    if (y <= 0.03) {
      spot = { x, z };
      short = z < front;
      break;
    }
  }
  if (!spot) {
    const p = r.path.at(-1);
    spot = { x: p[0], z: p[2] };
  }
  const near = (c) => Math.hypot(c.x - spot.x, cupZ(c.d) - spot.z);
  const cup = last.cups.find((c) => c.id === last.called) ?? [...last.cups].sort((a, b) => near(a) - near(b))[0];
  const dz = spot.z - cupZ(cup.d);
  const dx = spot.x - cup.x;
  const cm = (m) => Math.round(Math.abs(m) * 100);
  const which = last.called != null ? "the cup you called" : "the nearest cup";
  if (Number.isFinite(touch) && Math.hypot(dx, dz) < CUP.rim * 2) {
    // It hit a cup: say which side of it.
    if (Math.abs(dz) >= Math.abs(dx)) return dz < 0 ? "Hit the front of a cup. Swipe a touch longer." : "Clipped the back of a cup. Swipe a touch shorter.";
    return dx < 0 ? "Clipped the left side of a cup. Aim a hair right." : "Clipped the right side of a cup. Aim a hair left.";
  }
  const parts = [];
  if (short) parts.push("short");
  else if (Math.abs(dz) > 0.02) parts.push(dz > 0 ? `${cm(dz)} cm long` : `${cm(dz)} cm short`);
  if (Math.abs(dx) > 0.02) parts.push(dx > 0 ? `${cm(dx)} cm right` : `${cm(dx)} cm left`);
  if (!parts.length) return `Just off ${which}. Same throw, a touch steadier.`;
  if (short) return `Short: it hit the table first. Swipe longer${parts.length > 1 ? `, and it was ${parts[1]}` : ""}.`;
  const fix = [Math.abs(dz) > 0.02 && (dz > 0 ? "swipe shorter" : "swipe longer"), Math.abs(dx) > 0.02 && (dx > 0 ? "aim left" : "aim right")].filter(Boolean);
  return `${parts.join(", ")} of ${which}: ${fix.join(" and ")}.`.replace(/^./, (c) => c.toUpperCase());
}
