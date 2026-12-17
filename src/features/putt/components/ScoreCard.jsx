import { courseOf } from "../model/courses.js";
import { parText } from "../model/game.js";
import { colorOf } from "../model/colors.js";

// The scorecard: a row per golfer, a box per hole, par along the top.
export default function ScoreCard({ game }) {
  const course = courseOf(game.course);
  const rows = game.players.map((p, i) => ({ ...p, i })).filter((p) => p.golfer || p.scores.length);
  const turn = game.phase === "play" ? game.turn : null;
  return (
    <div className="pf-card-scroll">
      <table className="pf-sheet">
        <thead>
          <tr>
            <th className="pf-sheet-name">Hole</th>
            {course.holes.map((h, i) => (
              <th key={i} className={turn?.hole === i ? "is-now" : ""}>
                {i + 1}
              </th>
            ))}
            <th>Tot</th>
          </tr>
          <tr className="pf-par">
            <th className="pf-sheet-name">Par</th>
            {course.holes.map((h, i) => (
              <td key={i}>{h.par}</td>
            ))}
            <td>{course.holes.reduce((a, h) => a + h.par, 0)}</td>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.name} className={`${turn?.seat === p.i ? "is-up" : ""}${p.you ? " is-you" : ""}`}>
              <th className="pf-sheet-name" scope="row">
                <span className="pf-sheet-row">
                  <span className="pf-dot" style={{ background: colorOf(p.i) }} />
                  <span className="pf-sheet-who">{p.you ? "You" : p.name}</span>
                  {p.left ? <em>left</em> : p.away ? <em>away</em> : null}
                </span>
              </th>
              {course.holes.map((h, i) => {
                const s = p.scores[i];
                const now = turn?.hole === i && !p.in && p.golfer;
                const d = s != null ? s - h.par : 0;
                const cls = s == null ? "" : s === 1 ? "is-ace" : d < 0 ? "is-under" : d > 0 ? "is-over" : "";
                return (
                  <td key={i} className={`${cls}${now ? " is-now" : ""}${p.skipped?.includes(i) ? " is-skipped" : ""}`}>
                    {s ?? (now && p.strokes ? <small>{p.strokes}</small> : "")}
                  </td>
                );
              })}
              <td className="pf-total">
                {p.total}
                <small>{p.scores.some((s) => s != null) ? parText(p.toPar) : ""}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
