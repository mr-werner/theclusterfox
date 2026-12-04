import { Zap } from "lucide-react";

import { usePrefs } from "../state/exercise";

/** Rapid: a right answer moves straight on. Off: you click Next (or press Enter). */
export function RapidToggle() {
  const { prefs, setPrefs } = usePrefs();
  const on = Boolean(prefs.rapid);
  return (
    <button
      type="button"
      className={`df-rapid ${on ? "is-on" : ""}`}
      aria-pressed={on}
      onClick={() => setPrefs({ rapid: !on })}
      title={on ? "Rapid is on: right answers move straight to the next question. Wrong answers still wait so you can see the fix." : "Rapid is off: you decide when to move on with Next or Enter."}
    >
      <Zap size={15} aria-hidden="true" /> Rapid <span className="df-rapid-state">{on ? "on" : "off"}</span>
    </button>
  );
}
