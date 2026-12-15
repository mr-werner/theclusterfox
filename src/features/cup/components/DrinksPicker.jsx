import { MAX_DRINKS } from "../model/game.js";

// How many drinks you've had, for practice: each one shakes your hand more.
export default function DrinksPicker({ value, onChange, compact }) {
  return (
    <div className={`cf-drinks${compact ? " cf-drinks--compact" : ""}`}>
      <button type="button" className="cf-chip" aria-label="One fewer drink" disabled={value <= 0} onClick={() => onChange(Math.max(0, value - 1))}>
        −
      </button>
      <span className="cf-drinks-count" aria-live="polite">
        {!compact && (
          <span className="cf-drinks-mugs" aria-hidden="true">
            {value ? "🍺".repeat(value) : "🥤"}
          </span>
        )}
        <b title={`${value} ${value === 1 ? "drink" : "drinks"}`}>{compact ? `🍺 ${value}` : `${value} ${value === 1 ? "drink" : "drinks"}`}</b>
        {!compact && <span className="cf-muted">{drinkWords(value)}</span>}
      </span>
      <button type="button" className="cf-chip" aria-label="One more drink" disabled={value >= MAX_DRINKS} onClick={() => onChange(Math.min(MAX_DRINKS, value + 1))}>
        +
      </button>
    </div>
  );
}
const drinkWords = (n) => (n === 0 ? "Steady as a rock" : n <= 2 ? "Loosened up" : n <= 4 ? "A little wobbly" : n <= 7 ? "Shaky" : n <= 9 ? "Seeing double" : "Good luck");

