import { CUP, pyramid } from "../model/physics.js";

// A small top-down drawing of one rack: the cups still standing, where they
// are. `near` draws a rack at your own end (its back row nearest you, at the
// bottom, and turned around since your opponent aims at it from the far
// side); otherwise it's the far rack you're aiming at, back row on top.
export default function RackMini({ cups, ot, near = false, label }) {
  const start = pyramid(ot ? 2 : 4);
  const all = cups.concat(start);
  const r = CUP.rim;
  const xMax = Math.max(...all.map((c) => Math.abs(c.x))) + r;
  const dMax = Math.max(...all.map((c) => c.d)) + r;
  const w = xMax * 2;
  const h = dMax + r;
  return (
    <svg className="cf-rack-mini" viewBox={`${-w / 2} ${-r} ${w} ${h}`} role="img" aria-label={label}>
      {cups.map((c) => {
        const x = near ? -c.x : c.x;
        const y = near ? dMax - r - c.d : c.d;
        return (
          <g key={c.id}>
            <circle cx={x} cy={y} r={r * 0.92} className="cf-rack-mini-cup" />
            <circle cx={x} cy={y} r={r * 0.55} className="cf-rack-mini-drink" />
          </g>
        );
      })}
    </svg>
  );
}
