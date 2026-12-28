import { useState } from "react";
import { Star } from "lucide-react";

const WORDS = ["", "Didn't like it", "It was OK", "Liked it", "Really liked it", "Loved it"];

/** Your 1 to 5 stars for a book. Tap the same star again to clear them. */
export function StarPicker({ value = 0, onRate, label = "Your rating" }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div className="bx-stars-pick">
      <span className="bx-stars-label">{label}</span>
      <div className="bx-stars" role="radiogroup" aria-label={label} onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n === 1 ? "" : "s"}: ${WORDS[n]}`}
            title={value === n ? "Tap again to clear" : WORDS[n]}
            className={n <= shown ? "is-on" : ""}
            onMouseEnter={() => setHover(n)}
            onClick={() => onRate(value === n ? 0 : n)}
          >
            <Star size={22} aria-hidden="true" />
          </button>
        ))}
      </div>
      <span className="bx-stars-word" aria-live="polite">
        {shown ? WORDS[shown] : "Not rated"}
      </span>
    </div>
  );
}

/** Small read-only stars, e.g. under a cover. */
export function StarsShown({ value }) {
  if (!value) return null;
  return (
    <span className="bx-stars-shown" aria-label={`You gave it ${value} star${value === 1 ? "" : "s"}`} title={WORDS[value]}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} size={12} aria-hidden="true" className={n <= value ? "is-on" : ""} />
      ))}
    </span>
  );
}
