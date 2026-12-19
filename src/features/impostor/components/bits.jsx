import { useEffect, useMemo, useRef } from "react";
import qrcode from "qrcode-generator";

import Avatar from "./Avatar.jsx";
import { colorHex, useSecondsLeft } from "./util.js";
import { reducedMotion, sfx } from "./fx.js";

/** A countdown ring. `total` in seconds; null endsAt means no time limit. */
export function Timer({ endsAt, total, serverNow, paused, pausedLeft, size = 64, label }) {
  const live = useSecondsLeft(paused ? null : endsAt, serverNow);
  const left = paused ? (pausedLeft != null ? pausedLeft / 1000 : null) : live;
  const whole = left == null ? null : Math.ceil(left);
  const last = useRef(null);
  useEffect(() => {
    if (whole != null && whole <= 5 && whole > 0 && whole !== last.current && !paused) sfx.tick();
    last.current = whole;
  }, [whole, paused]);
  if (left == null && !paused) {
    return (
      <div className="imp-timer imp-timer-none" style={{ width: size, height: size }} title="No time limit">
        <span>∞</span>
      </div>
    );
  }
  const r = 26;
  const c = 2 * Math.PI * r;
  const frac = total ? Math.max(0, Math.min(1, (left ?? 0) / total)) : 1;
  const urgent = whole != null && whole <= 5;
  return (
    <div
      className={`imp-timer ${urgent ? "is-urgent" : ""} ${paused ? "is-paused" : ""}`}
      style={{ width: size, height: size }}
      role="timer"
      aria-label={paused ? "Paused" : `${whole} seconds left${label ? ` to ${label}` : ""}`}
    >
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <circle cx="32" cy="32" r={r} className="imp-timer-track" />
        <circle cx="32" cy="32" r={r} className="imp-timer-fill" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 32 32)" />
      </svg>
      <span>{paused ? "❚❚" : whole}</span>
    </div>
  );
}

export function QR({ text, size = 180 }) {
  const path = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
    return { d, n: n + 4 };
  }, [text]);
  return (
    <svg className="imp-qr" width={size} height={size} viewBox={`0 0 ${path.n} ${path.n}`} role="img" aria-label="QR code to join this room" shapeRendering="crispEdges">
      <rect width={path.n} height={path.n} fill="#fff" />
      <path d={path.d} fill="#1a1326" />
    </svg>
  );
}

/** A player's chip: fox, name, and little status marks. */
export function PlayerChip({ p, me, hostId, extra, size = 40, onClick, selected, dim }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      className={`imp-chip ${selected ? "is-selected" : ""} ${onClick ? "is-button" : ""}`}
      style={{ "--pc": colorHex(p.color) }}
      onClick={onClick}
      type={onClick ? "button" : undefined}
      aria-pressed={onClick && selected != null ? selected : undefined}
    >
      <span className="imp-chip-av">
        <Avatar avatar={p.avatar} color={p.color} size={size} dim={dim || !p.connected} />
        <span className={`imp-dot ${p.connected ? "is-on" : "is-off"}`} title={p.connected ? "Connected" : "Not connected"} />
      </span>
      <span className="imp-chip-text">
        <span className="imp-chip-name">
          {p.name}
          {p.id === hostId && (
            <span className="imp-host-tag" title="Host">
              👑
            </span>
          )}
        </span>
        {(extra || p.id === me) && (
          <span className="imp-chip-extra">
            {p.id === me && <span className="imp-you">you</span>} {extra}
          </span>
        )}
      </span>
    </Tag>
  );
}

// A steady scatter (the same every render) for the confetti.
const jitter = (i, k) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Confetti for the winner. Skipped when the phone asks for less motion. */
export function Confetti({ count = 90 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: jitter(i, 1) * 100,
        delay: jitter(i, 2) * 1.4,
        dur: 2.6 + jitter(i, 3) * 2.2,
        rot: jitter(i, 4) * 360,
        color: ["#ff7a3d", "#ffc933", "#a06bff", "#22c9a6", "#ff8fc7", "#3cc4ff"][i % 6],
        w: 6 + jitter(i, 5) * 6,
      })),
    [count],
  );
  if (reducedMotion()) return null;
  return (
    <div className="imp-confetti" aria-hidden="true">
      {pieces.map((c, i) => (
        <i
          key={i}
          style={{
            left: `${c.left}%`,
            animationDelay: `${c.delay}s`,
            animationDuration: `${c.dur}s`,
            background: c.color,
            width: c.w,
            height: c.w * 0.45,
            transform: `rotate(${c.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/** The game's emblem: a fox in a sleuth's hat, behind a magnifying glass. */
export function Emblem({ size = 120 }) {
  return (
    <svg className="imp-emblem" width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="var(--imp-panel-2)" stroke="var(--imp-line-strong)" strokeWidth="2" />
      <g transform="translate(14 18) scale(0.82)">
        <Avatar avatar="sleuth" color="ember" size={100} />
      </g>
      <g transform="rotate(-35 86 84)">
        <rect x="83" y="92" width="8" height="26" rx="4" fill="#5a3d24" />
      </g>
      <circle cx="78" cy="74" r="17" fill="rgba(255,255,255,0.18)" stroke="#e5b93c" strokeWidth="5" />
      <path d="M70 68 Q74 62 80 63" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}
