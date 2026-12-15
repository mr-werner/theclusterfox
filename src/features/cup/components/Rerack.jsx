import { useMemo, useRef, useState } from "react";

import { CUP, MIN_GAP, RACK_AREA, placementProblem } from "../model/physics.js";

// Rerack: a top-down view of the far end of the table. Drag the cups
// anywhere on it (or pick a shape), then save. The near side of the drawing
// is toward you, like on the table.

const SCALE = 600; // px per metre in the drawing
const PAD = 14;

const r4 = (n) => Math.round(n * 10000) / 10000;

/** Shapes that fit `n` cups. */
function shapes(n) {
  const out = [];
  const step = 2 * CUP.rim + 0.002;
  const row = step * (Math.sqrt(3) / 2);
  // Triangle-ish: full rows from the back, widest first.
  {
    let k = 1;
    while ((k * (k + 1)) / 2 < n) k++;
    const spots = [];
    for (let r = 0; r < k && spots.length < n; r++) {
      const m = Math.min(k - r, n - spots.length);
      for (let i = 0; i < m; i++) spots.push({ x: (i - (m - 1) / 2) * step, d: r * row });
    }
    out.push({ name: "Triangle", spots });
  }
  // Point first: apex at the back.
  {
    const spots = [];
    for (let r = 0; spots.length < n; r++) {
      const m = Math.min(r + 1, n - spots.length);
      for (let i = 0; i < m; i++) spots.push({ x: (i - (m - 1) / 2) * step, d: r * row });
    }
    out.push({ name: "Arrow", spots });
  }
  // Diamond for 4 cups.
  if (n === 4) out.push({ name: "Diamond", spots: [{ x: 0, d: 0 }, { x: -step / 2, d: row }, { x: step / 2, d: row }, { x: 0, d: 2 * row }] });
  // A straight line down the middle.
  out.push({ name: "Line", spots: Array.from({ length: n }, (_, i) => ({ x: 0, d: i * step })) });
  // Zipper: zig-zag down the middle.
  {
    const dx = 0.05;
    out.push({ name: "Zipper", spots: Array.from({ length: n }, (_, i) => ({ x: i % 2 ? dx : -dx, d: i * 0.048 })) });
  }
  // Side by side across the back.
  out.push({ name: "Wall", spots: Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * step, d: 0 })) });
  return out
    .map((s) => ({ ...s, spots: s.spots.map((p) => ({ x: r4(p.x), d: r4(p.d) })) }))
    .filter((s) => !placementProblem(s.spots));
}

export default function Rerack({ cups, left, onSave, onCancel }) {
  const [spots, setSpots] = useState(() => cups.map((c) => ({ x: c.x, d: c.d })));
  const [saving, setSaving] = useState(false);
  const drag = useRef(null);
  const svg = useRef(null);
  const options = useMemo(() => shapes(cups.length), [cups.length]);
  const problem = placementProblem(spots);

  const w = (RACK_AREA.xMax * 2 + CUP.rim * 2) * SCALE + PAD * 2;
  const h = (RACK_AREA.dMax + CUP.rim * 2) * SCALE + PAD * 2;
  // Drawing coordinates: x across, the back row at the top.
  const toPx = (s) => ({ cx: w / 2 + s.x * SCALE, cy: PAD + (CUP.rim + s.d) * SCALE });
  const overlapping = new Set();
  spots.forEach((a, i) =>
    spots.forEach((b, j) => {
      if (i < j && Math.hypot(a.x - b.x, a.d - b.d) < MIN_GAP - 1e-6) overlapping.add(i).add(j);
    }),
  );

  function point(ev) {
    const r = svg.current.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * w;
    const py = ((ev.clientY - r.top) / r.height) * h;
    return {
      x: r4(Math.max(-RACK_AREA.xMax, Math.min(RACK_AREA.xMax, (px - w / 2) / SCALE))),
      d: r4(Math.max(0, Math.min(RACK_AREA.dMax, (py - PAD) / SCALE - CUP.rim))),
    };
  }

  return (
    <div className="cf-sheet" role="dialog" aria-label="Rerack the cups">
      <div className="cf-sheet-card">
        <h2>Rerack</h2>
        <p className="cf-muted">
          Drag the cups anywhere on the end of the table, or pick a shape. {left === Infinity ? "Practice: rerack as often as you like." : left === 1 ? "This is your last rerack." : `You have ${left} reracks.`}
        </p>
        <div className="cf-shapes">
          {options.map((o) => (
            <button key={o.name} type="button" className="cf-chip" onClick={() => setSpots(o.spots)}>
              {o.name}
            </button>
          ))}
        </div>
        <svg
          ref={svg}
          className="cf-rack-svg"
          viewBox={`0 0 ${w} ${h}`}
          onPointerMove={(ev) => {
            if (drag.current == null) return;
            const p = point(ev);
            setSpots((list) => list.map((s, i) => (i === drag.current ? p : s)));
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <rect x="0" y="0" width={w} height={h} rx="14" className="cf-rack-table" />
          <text x={w / 2} y={h - 6} textAnchor="middle" className="cf-rack-label">
            your side ↓
          </text>
          {spots.map((s, i) => {
            const { cx, cy } = toPx(s);
            return (
              <g
                key={i}
                className={`cf-rack-cup${overlapping.has(i) ? " is-bad" : ""}`}
                onPointerDown={(ev) => {
                  ev.currentTarget.ownerSVGElement.setPointerCapture?.(ev.pointerId);
                  drag.current = i;
                }}
              >
                <circle cx={cx} cy={cy} r={CUP.rim * SCALE} />
                <circle cx={cx} cy={cy} r={CUP.rim * SCALE * 0.72} className="cf-rack-drink" />
              </g>
            );
          })}
        </svg>
        {problem && <p className="cf-warn">{problem}</p>}
        <div className="cf-row">
          <button className="cf-btn cf-btn--ghost" type="button" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="cf-btn"
            type="button"
            disabled={Boolean(problem) || saving}
            onClick={async () => {
              setSaving(true);
              const ok = await onSave(spots);
              setSaving(false);
              if (ok) onCancel();
            }}
          >
            Rerack these
          </button>
        </div>
      </div>
    </div>
  );
}
