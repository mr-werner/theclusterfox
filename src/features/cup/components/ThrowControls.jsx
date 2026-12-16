import { ChevronLeft, ChevronRight, CircleHelp } from "lucide-react";

// Before you throw: step left or right along your end of the table, switch
// to a bounce shot, or open the how-to-throw guide.

const STEP = 0.25;

export function ThrowControls({ setup }) {
  const { stand, setStand, bounce, setBounce, openGuide } = setup;
  const move = (d) => setStand((s) => Math.max(-1, Math.min(1, Math.round((s + d) / STEP) * STEP)));
  const where = stand === 0 ? "Middle" : `${Math.abs(Math.round(stand * 22))} cm ${stand < 0 ? "left" : "right"}`;
  return (
    <div className="cf-row cf-throw-controls">
      <span className="cf-stand" role="group" aria-label="Where you stand">
        <button className="cf-chip cf-chip--icon" type="button" onClick={() => move(-STEP)} disabled={stand <= -1} aria-label="Step left">
          <ChevronLeft size={18} />
        </button>
        <span className="cf-stand-label">{where}</span>
        <button className="cf-chip cf-chip--icon" type="button" onClick={() => move(STEP)} disabled={stand >= 1} aria-label="Step right">
          <ChevronRight size={18} />
        </button>
      </span>
      <button className={`cf-chip${bounce ? " is-on" : ""}`} type="button" aria-pressed={bounce} onClick={() => setBounce(!bounce)}>
        {bounce ? "Bounce: on" : "Bounce"}
      </button>
      <button className="cf-chip cf-chip--icon" type="button" onClick={openGuide} aria-label="How to throw">
        <CircleHelp size={18} />
      </button>
    </div>
  );
}

export function ThrowGuide({ onClose, versus = false }) {
  return (
    <div className="cf-sheet" onClick={onClose}>
      <div className="cf-sheet-card cf-guide" onClick={(e) => e.stopPropagation()}>
        <h2 className="cf-big">How to throw</h2>
        <ol>
          <li>
            <b>Swipe length is power.</b> Put your finger on the ball and swipe up. A longer swipe throws farther. How fast you swipe doesn't matter.
          </li>
          <li>
            <b>Swipe direction is aim.</b> Swipe a bit left or right of straight up to aim that way. Bend the swipe in an arc to curve the ball.
          </li>
          <li>
            <b>Wait for a steady hand.</b> Under pressure (or after a few drinks) the ball wobbles in your hand. It's thrown wherever it is when you let go, so release when it settles.
          </li>
          <li>
            <b>Step left or right</b> with the arrows to line up a cup on the side.
          </li>
          <li>
            <b>Bounce shot:</b> turn it on to throw down at the table so the ball skips up into the cups. A bounce that goes in is worth 2 cups{versus ? " and the ball back, but it can be blocked" : ""}.
          </li>
          {versus && (
            <li>
              <b>Blocking:</b> when a bounce shot comes at you, tap the ball to swat it. Don't tap your cups: any you hit come off. Blocking a shot that didn't bounce is a foul, and you pull a cup.
            </li>
          )}
          <li>
            <b>After a miss</b> you'll see how far off it was, so you know what to change.
          </li>
        </ol>
        <button className="cf-btn" type="button" onClick={onClose}>
          Got it
        </button>
      </div>
    </div>
  );
}
