import { colorHex } from "./util.js";

// Player avatars: an original fox face in the player's color, wearing one
// of twelve disguises. Drawn here as SVG, so nothing has to download.

function shade(hex, f) {
  const n = hex.slice(1);
  const c = [0, 2, 4].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(n.slice(i, i + 2), 16) * f))));
  return `rgb(${c.join(",")})`;
}

const LINE = "rgba(20,12,30,0.55)";

function Disguise({ id }) {
  switch (id) {
    case "sleuth":
      return (
        <g>
          <path d="M20 36 Q50 2 80 36 Z" fill="#a8804f" stroke={LINE} strokeWidth="2" />
          <path d="M28 30 L72 30 M33 22 L67 22 M42 14 L58 14" stroke="#7b5733" strokeWidth="2.5" />
          <ellipse cx="50" cy="36" rx="34" ry="5" fill="#7b5733" stroke={LINE} strokeWidth="2" />
        </g>
      );
    case "shades":
      return (
        <g fill="#14101c" stroke="#14101c">
          <rect x="24" y="44" width="22" height="13" rx="6" />
          <rect x="54" y="44" width="22" height="13" rx="6" />
          <path d="M46 49 L54 49" strokeWidth="3" />
          <path d="M28 47 L36 47" stroke="#ffffff66" strokeWidth="2" />
          <path d="M58 47 L66 47" stroke="#ffffff66" strokeWidth="2" />
        </g>
      );
    case "mustache":
      return <path d="M50 76 C44 70 34 70 30 77 C35 75 40 79 50 78 C60 79 65 75 70 77 C66 70 56 70 50 76 Z" fill="#2a1a12" stroke="#2a1a12" strokeWidth="1.5" />;
    case "monocle":
      return (
        <g fill="none" stroke="#e5b93c" strokeWidth="3">
          <circle cx="64" cy="50" r="9" fill="#ffffff33" />
          <path d="M72 55 Q80 70 74 86" strokeWidth="1.6" />
        </g>
      );
    case "tophat":
      return (
        <g stroke={LINE} strokeWidth="2">
          <rect x="31" y="2" width="38" height="30" rx="3" fill="#1b1622" />
          <rect x="31" y="22" width="38" height="7" fill="#c03a52" />
          <ellipse cx="50" cy="33" rx="30" ry="5" fill="#1b1622" />
        </g>
      );
    case "beret":
      return (
        <g stroke={LINE} strokeWidth="2">
          <ellipse cx="44" cy="28" rx="30" ry="11" fill="#d23a3a" transform="rotate(-12 44 28)" />
          <circle cx="50" cy="16" r="3" fill="#a52a2a" />
        </g>
      );
    case "bow":
      return (
        <g stroke={LINE} strokeWidth="2" fill="#ff5fa8">
          <path d="M68 24 L56 14 L58 32 Z" />
          <path d="M68 24 L82 16 L80 34 Z" />
          <circle cx="68" cy="24" r="4" fill="#d63d86" />
        </g>
      );
    case "cap":
      return (
        <g stroke={LINE} strokeWidth="2">
          <path d="M22 36 Q24 12 50 12 Q76 12 78 36 Z" fill="#2f6bff" />
          <path d="M60 34 Q84 30 94 38 Q78 42 60 38 Z" fill="#2253c9" />
          <circle cx="50" cy="13" r="3" fill="#ffffff" />
        </g>
      );
    case "crown":
      return <path d="M28 34 L26 12 L38 24 L50 8 L62 24 L74 12 L72 34 Z" fill="#ffcf3f" stroke="#b8871a" strokeWidth="2" strokeLinejoin="round" />;
    case "headphones":
      return (
        <g stroke="#1b1622" strokeWidth="2">
          <path d="M14 52 Q14 14 50 14 Q86 14 86 52" fill="none" strokeWidth="6" />
          <rect x="6" y="44" width="14" height="22" rx="6" fill="#3a3346" />
          <rect x="80" y="44" width="14" height="22" rx="6" fill="#3a3346" />
        </g>
      );
    case "eyepatch":
      return (
        <g>
          <path d="M18 36 L82 58" stroke="#1b1622" strokeWidth="2.5" />
          <ellipse cx="36" cy="50" rx="10" ry="8" fill="#1b1622" />
        </g>
      );
    case "mask":
      return (
        <g stroke={LINE} strokeWidth="1.5">
          <path d="M18 46 Q34 36 50 46 Q66 36 82 46 Q80 60 66 60 Q56 60 50 53 Q44 60 34 60 Q20 60 18 46 Z" fill="#8b4dff" />
          <ellipse cx="36" cy="50" rx="6" ry="4" fill="#1a1326" />
          <ellipse cx="64" cy="50" rx="6" ry="4" fill="#1a1326" />
        </g>
      );
    default:
      return null;
  }
}

/** A player's fox. `size` in px. */
export default function Avatar({ avatar, color, size = 48, title, dim = false, className = "" }) {
  const hex = colorHex(color);
  const coversEyes = avatar === "shades" || avatar === "mask";
  return (
    <svg
      className={`imp-avatar ${className}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={dim ? { opacity: 0.45, filter: "grayscale(0.6)" } : undefined}
    >
      {/* ears */}
      <path d="M16 46 L22 8 L44 32 Z" fill={hex} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
      <path d="M84 46 L78 8 L56 32 Z" fill={hex} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 38 L24 18 L36 32 Z" fill={shade(hex, 0.6)} />
      <path d="M78 38 L76 18 L64 32 Z" fill={shade(hex, 0.6)} />
      {/* face */}
      <path d="M12 44 Q50 18 88 44 Q86 68 50 92 Q14 68 12 44 Z" fill={hex} stroke={LINE} strokeWidth="2" strokeLinejoin="round" />
      {/* cheeks and muzzle */}
      <path d="M14 50 Q32 54 42 64 Q46 78 50 92 Q24 72 14 50 Z" fill="#fff8f0" opacity="0.92" />
      <path d="M86 50 Q68 54 58 64 Q54 78 50 92 Q76 72 86 50 Z" fill="#fff8f0" opacity="0.92" />
      {/* eyes */}
      {!coversEyes && (
        <g fill="#1a1326">
          <ellipse cx="36" cy="50" rx="4.2" ry="5" />
          <ellipse cx="64" cy="50" rx="4.2" ry="5" />
          <circle cx="37.5" cy="48.5" r="1.3" fill="#fff" />
          <circle cx="65.5" cy="48.5" r="1.3" fill="#fff" />
        </g>
      )}
      {/* nose */}
      <ellipse cx="50" cy="70" rx="5" ry="3.6" fill="#1a1326" />
      <Disguise id={avatar} />
    </svg>
  );
}
