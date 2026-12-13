import { BACK_SHAPES, BODY_HALF, FRONT_SHAPES, HEAD, muscleName } from "../../lift/data/muscles";

// LiftFox's flat body drawing (front and back), reused for two jobs: picking
// the spots that feel stiff, and showing which muscles a move stretches and
// which it works.

const MIRROR = "translate(200 0) scale(-1 1)";

export function BodyFigure({ view = "front", stretch = [], work = [], spots = [], onSpot, title }) {
  const shapes = view === "front" ? FRONT_SHAPES : BACK_SHAPES;
  const tone = muscle => (stretch.includes(muscle) && work.includes(muscle) ? "is-both" : stretch.includes(muscle) ? "is-stretch" : work.includes(muscle) ? "is-work" : "");
  const drawn = side =>
    shapes.map(({ muscle, d }) => (
      <path key={`${side}-${muscle}`} d={d} className={`lb-muscle ${tone(muscle)}`}>
        {tone(muscle) && <title>{muscleName(muscle)}</title>}
      </path>
    ));
  return (
    <figure className="lb-figure">
      <svg viewBox="0 -12 200 440" role={spots.length ? "group" : "img"} aria-label={title ?? `${view} of the body`}>
        <g className="lb-skin">
          <ellipse cx={HEAD.cx} cy={HEAD.cy} rx={HEAD.rx} ry={HEAD.ry} />
          {BODY_HALF.map((d, i) => <path key={i} d={d} />)}
          <g transform={MIRROR}>{BODY_HALF.map((d, i) => <path key={i} d={d} />)}</g>
        </g>
        {drawn("l")}
        <g transform={MIRROR}>{drawn("r")}</g>
        {spots.map(s => {
          const points = s.pair ? [s.x, 200 - s.x] : [s.x];
          return (
            <g
              key={`${s.id}-${s.x}-${s.y}`}
              className={`lb-spot${s.on ? " is-on" : ""}`}
              role="button"
              tabIndex={0}
              aria-pressed={s.on}
              aria-label={s.label}
              onClick={() => onSpot?.(s.id)}
              onKeyDown={e => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSpot?.(s.id);
                }
              }}
            >
              <title>{s.label}</title>
              {points.map(x => (
                <g key={x} transform={`translate(${x} ${s.y})`}>
                  <circle className="lb-spot-ring" r="15" />
                  <circle className="lb-spot-dot" r="8" />
                </g>
              ))}
            </g>
          );
        })}
      </svg>
      <figcaption>{view === "front" ? "Front" : "Back"}</figcaption>
    </figure>
  );
}

/** Front and back side by side, with a key, for a move or an area. */
export function MuscleMap({ stretch = [], work = [], stretchLabel = "Stretches", workLabel = "Works" }) {
  if (!stretch.length && !work.length) return null;
  const onBack = new Set(BACK_SHAPES.map(s => s.muscle));
  const onFront = new Set(FRONT_SHAPES.map(s => s.muscle));
  const all = [...stretch, ...work];
  const views = [all.some(m => onFront.has(m)) && "front", all.some(m => onBack.has(m)) && "back"].filter(Boolean);
  return (
    <div className="lb-map">
      <div className="lb-map-figs">
        {views.map(v => (
          <BodyFigure key={v} view={v} stretch={stretch} work={work} />
        ))}
      </div>
      <ul className="lb-key">
        {stretch.length > 0 && (
          <li>
            <i className="is-stretch" /> {stretchLabel}: {stretch.map(muscleName).join(", ")}
          </li>
        )}
        {work.length > 0 && (
          <li>
            <i className="is-work" /> {workLabel}: {work.map(muscleName).join(", ")}
          </li>
        )}
      </ul>
    </div>
  );
}
