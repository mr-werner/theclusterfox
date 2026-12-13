import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Trash2, TrendingDown, TrendingUp } from "lucide-react";

import { AREAS, areaById } from "../data/areas";
import { CHECKS } from "../data/checks";
import { fmtValue, rating, summarize, toCm } from "../model/checks";

const RATING = ["is-low", "is-mid", "is-good"];
const SIDES = { left: "Left", right: "Right", both: "" };

function Entry({ check, side, unit, value, onChange }) {
  const label = side ? `${SIDES[side]} side` : "Result";
  if (check.kind === "grade") {
    return (
      <fieldset className="lb-grade">
        <legend>{label}</legend>
        {check.grades.map((g, i) => (
          <label key={g} className={value === i ? "is-on" : ""}>
            <input type="radio" name={`${check.id}-${side ?? "both"}`} checked={value === i} onChange={() => onChange(i)} />
            <span>{g}</span>
          </label>
        ))}
      </fieldset>
    );
  }
  const suffix = check.kind === "secs" ? "seconds" : unit;
  return (
    <label className="lb-entry">
      <span>{label}</span>
      <span className="lb-entry-row">
        <input
          type="number"
          inputMode="decimal"
          className="lb-input"
          step={check.kind === "secs" ? 1 : 0.5}
          min={check.kind === "secs" || !check.signed ? 0 : undefined}
          value={value ?? ""}
          onChange={e => onChange(e.target.value === "" ? null : Number(e.target.value))}
        />
        <span className="lb-muted">{suffix}</span>
      </span>
    </label>
  );
}

function Check({ check, summary, history, unit, today, open, onToggle, onAdd, onDelete, refEl }) {
  const sides = check.perSide ? ["left", "right"] : [null];
  const [values, setValues] = useState({});
  const [day, setDay] = useState(today);
  const ready = sides.some(s => values[s ?? "both"] != null && Number.isFinite(values[s ?? "both"]));

  const save = () => {
    for (const s of sides) {
      const v = values[s ?? "both"];
      if (v == null || !Number.isFinite(v)) continue;
      onAdd({ check: check.id, day, side: s, value: check.kind === "length" ? toCm(v, unit) : v });
    }
    setValues({});
  };

  const target = check.kind === "grade" ? check.grades[check.target] : `${check.kind === "secs" ? `${check.target} s` : fmtValue(check, check.target, unit)} or better`;

  return (
    <li className={`lb-check${open ? " is-open" : ""}`} ref={refEl}>
      <button type="button" className="lb-check-head" aria-expanded={open} onClick={onToggle}>
        <span>
          <strong>{check.name}</strong>
          <small>{areaById.get(check.area).name}</small>
        </span>
        <span className="lb-results">
          {summary ? (
            Object.entries(summary).map(([side, s]) => {
              const r = rating(check, s.latest.value);
              const delta = s.count > 1 ? s.latest.value - s.first.value : 0;
              return (
                <span key={side} className={`lb-result ${RATING[r]}`}>
                  {SIDES[side] && <em>{SIDES[side][0]}</em>}
                  {fmtValue(check, s.latest.value, unit)}
                  {delta > 0 && <TrendingUp size={13} aria-label="better than your first" />}
                  {delta < 0 && <TrendingDown size={13} aria-label="lower than your first" />}
                </span>
              );
            })
          ) : (
            <span className="lb-muted">Not checked yet</span>
          )}
        </span>
        <ChevronDown size={18} className="lb-chev" aria-hidden="true" />
      </button>

      {open && (
        <div className="lb-check-body">
          <ol>
            {check.how.map(h => (
              <li key={h}>{h}</li>
            ))}
          </ol>
          <p className="lb-tip">
            <strong>Good:</strong> {target}. {check.meaning}
          </p>

          <div className="lb-log">
            {sides.map(s => (
              <Entry
                key={s ?? "both"}
                check={check}
                side={s}
                unit={unit}
                value={values[s ?? "both"]}
                onChange={v => setValues(x => ({ ...x, [s ?? "both"]: v }))}
              />
            ))}
            <div className="lb-log-foot">
              <input type="date" className="lb-input" value={day} max={today} onChange={e => setDay(e.target.value || today)} aria-label="Day" />
              <button type="button" className="lb-btn is-primary" disabled={!ready} onClick={save}>
                Save result
              </button>
            </div>
          </div>

          {history.length > 0 && (
            <ul className="lb-history">
              {history.map(r => (
                <li key={r.id}>
                  <span>{r.day}</span>
                  <span>{r.side ? SIDES[r.side] : ""}</span>
                  <span className={RATING[rating(check, r.value)]}>{fmtValue(check, r.value, unit)}</span>
                  <button type="button" className="lb-icon-btn" aria-label={`Delete result from ${r.day}`} onClick={() => onDelete(r.id)}>
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

export default function ChecksTab({ store, today, openId, onOpen }) {
  const { data, setPrefs, addResult, deleteResult } = store;
  const { results, prefs } = data;
  const summary = useMemo(() => summarize(results), [results]);
  const openRef = useRef(null);
  useEffect(() => {
    if (openId) openRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [openId]);

  return (
    <section className="lb-checks">
      <div className="lb-card lb-checks-intro">
        <div>
          <h2>Check yourself</h2>
          <p className="lb-muted">
            Quick tests you can do at home. Do them now to see where you're stiff, then again every couple of weeks to watch it change. Warm up with a short walk first, and
            never push into pain to get a better number.
          </p>
        </div>
        <div className="lb-seg" role="group" aria-label="Units">
          {["in", "cm"].map(u => (
            <button key={u} type="button" aria-pressed={prefs.unit === u} onClick={() => setPrefs({ unit: u })}>
              {u}
            </button>
          ))}
        </div>
      </div>

      {AREAS.map(a => {
        const list = CHECKS.filter(c => c.area === a.id);
        if (!list.length) return null;
        return (
          <div key={a.id} className="lb-check-group">
            <h3>{a.name}</h3>
            <ul>
              {list.map(c => (
                <Check
                  key={c.id}
                  check={c}
                  summary={summary.get(c.id)}
                  history={results.filter(r => r.check === c.id).slice(0, 12)}
                  unit={prefs.unit}
                  today={today}
                  open={openId === c.id}
                  refEl={openId === c.id ? openRef : null}
                  onToggle={() => onOpen(openId === c.id ? null : c.id)}
                  onAdd={addResult}
                  onDelete={deleteResult}
                />
              ))}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
