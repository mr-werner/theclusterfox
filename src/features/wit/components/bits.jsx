import { useEffect, useMemo, useRef } from "react";

import Avatar from "../../impostor/components/Avatar.jsx";
import { reducedMotion, sfx } from "../../impostor/components/fx.js";
import { colorHex, useSecondsLeft } from "./util.js";

export { QR } from "../../impostor/components/bits.jsx";

/** A countdown ring. `total` in seconds; null endsAt means no time limit. */
export function Timer({ endsAt, total, serverNow, paused, pausedLeft, size = 60, label }) {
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
      <div className="wit-timer wit-timer-none" style={{ width: size, height: size }} title="No time limit">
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
      className={`wit-timer ${urgent ? "is-urgent" : ""} ${paused ? "is-paused" : ""}`}
      style={{ width: size, height: size }}
      role="timer"
      aria-label={paused ? "Paused" : `${whole} seconds left${label ? ` to ${label}` : ""}`}
    >
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <circle cx="32" cy="32" r={r} className="wit-timer-track" />
        <circle cx="32" cy="32" r={r} className="wit-timer-fill" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 32 32)" />
      </svg>
      <span>{paused ? "❚❚" : whole}</span>
    </div>
  );
}

/** A player's chip: fox, name, and little status marks. */
export function PlayerChip({ p, me, hostId, extra, size = 40, onClick, dim }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag className={`wit-chip ${onClick ? "is-button" : ""}`} style={{ "--pc": colorHex(p.color) }} onClick={onClick} type={onClick ? "button" : undefined}>
      <span className="wit-chip-av">
        <Avatar avatar={p.avatar} color={p.color} size={size} dim={dim || !p.connected} />
        <span className={`wit-dot ${p.connected ? "is-on" : "is-off"}`} title={p.connected ? "Connected" : "Not connected"} />
      </span>
      <span className="wit-chip-text">
        <span className="wit-chip-name">
          {p.name}
          {p.id === hostId && (
            <span className="wit-host-tag" title="Host">
              👑
            </span>
          )}
        </span>
        {(extra || p.id === me) && (
          <span className="wit-chip-extra">
            {p.id === me && <span className="wit-you">you</span>} {extra}
          </span>
        )}
      </span>
    </Tag>
  );
}

/** A row of little fox faces (who voted, who's still typing). */
export function Faces({ ids, players, size = 30, max = 10 }) {
  const list = ids.map((id) => players.find((p) => p.id === id)).filter(Boolean);
  return (
    <span className="wit-faces">
      {list.slice(0, max).map((p, i) => (
        <span key={p.id} className="wit-face" style={{ "--i": i }} title={p.name}>
          <Avatar avatar={p.avatar} color={p.color} size={size} />
        </span>
      ))}
      {list.length > max && <span className="wit-face-more">+{list.length - max}</span>}
    </span>
  );
}

const jitter = (i, k) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Confetti for the winner. Skipped when the phone asks for less motion. */
export function Confetti({ count = 80 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: jitter(i, 1) * 100,
        delay: jitter(i, 2) * 1.4,
        dur: 2.6 + jitter(i, 3) * 2.2,
        rot: jitter(i, 4) * 360,
        color: ["#ff4d5e", "#ffd166", "#5ce1e6", "#b388ff", "#7bed9f", "#ff9f43"][i % 6],
        w: 6 + jitter(i, 5) * 6,
      })),
    [count],
  );
  if (reducedMotion()) return null;
  return (
    <div className="wit-confetti" aria-hidden="true">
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

/** The game's emblem: a fox at a stand-up mic, in a spotlight. */
export function Emblem({ size = 120 }) {
  return (
    <svg className="wit-emblem" width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id="wit-spot" cx="50%" cy="35%" r="60%">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffd166" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="var(--wit-panel-2)" stroke="var(--wit-line-strong)" strokeWidth="2" />
      <ellipse cx="54" cy="56" rx="44" ry="50" fill="url(#wit-spot)" opacity="0.5" />
      <g transform="translate(8 16) scale(0.8)">
        <Avatar avatar="bow" color="ember" size={100} />
      </g>
      <rect x="86" y="70" width="4" height="44" rx="2" fill="#2b2b35" />
      <rect x="80" y="54" width="16" height="22" rx="8" fill="#3a3a48" stroke="#ffd166" strokeWidth="2.5" />
      <path d="M83 60h10M83 65h10M83 70h10" stroke="#ffd166" strokeWidth="1.5" opacity="0.7" />
      <path d="M76 112h24" stroke="#2b2b35" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** "Round 2 of 3" with the points multiplier. */
export function RoundTag({ round }) {
  return (
    <span className="wit-round-tag">
      {round.kind === "finale" ? "Finale" : `Round ${round.n} of ${round.total}`}
      <b>×{round.mult}</b>
    </span>
  );
}
