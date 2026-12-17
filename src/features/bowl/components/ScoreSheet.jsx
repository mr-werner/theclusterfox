import { FRAMES, marks } from "../model/game.js";
import { colorOf } from "../model/colors.js";


// The score sheet, like the screens over the lanes: a row per bowler, a box
// per frame with the balls up top and the running total underneath.
export default function ScoreSheet({ game }) {
  const rows = game.players.map((p, i) => ({ ...p, i })).filter((p) => p.bowler || p.frames.length);
  const turn = game.phase === "play" ? game.turn : null;
  return (
    <div className="bf-sheet-scroll">
      <table className="bf-sheet">
        <thead>
          <tr>
            <th className="bf-sheet-name">Bowler</th>
            {Array.from({ length: FRAMES }, (_, f) => (
              <th key={f} className={turn?.frame === f ? "is-now" : ""}>
                {f + 1}
              </th>
            ))}
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.name} className={`${turn?.seat === p.i ? "is-up" : ""}${p.you ? " is-you" : ""}`}>
              <th className="bf-sheet-name" scope="row">
                <span className="bf-dot" style={{ background: colorOf(p.i) }} />
                <span className="bf-sheet-who">{p.you ? "You" : p.name}</span>
                {p.left ? <em>left</em> : p.away ? <em>away</em> : null}
              </th>
              {Array.from({ length: FRAMES }, (_, f) => {
                const balls = p.frames[f] ? marks(p.frames[f], f) : [];
                const boxes = f === FRAMES - 1 ? 3 : 2;
                const skipped = p.skipped?.includes(f);
                return (
                  <td key={f} className={`${turn?.seat === p.i && turn?.frame === f ? "is-now" : ""}${skipped ? " is-skipped" : ""}`}>
                    <span className="bf-balls">
                      {Array.from({ length: boxes }, (_, b) => {
                        // Strikes sit in the second box on frames 1–9, as on a real sheet.
                        let m = balls[b] ?? "";
                        if (f < FRAMES - 1 && balls[0] === "X") m = b === 1 ? "X" : "";
                        return (
                          <span key={b} className={m === "X" || m === "/" ? "is-mark" : ""}>
                            {skipped && m === "-" ? "·" : m}
                          </span>
                        );
                      })}
                    </span>
                    <span className="bf-run">{p.totals[f] ?? ""}</span>
                  </td>
                );
              })}
              <td className="bf-total">{p.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
