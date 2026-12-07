import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { CloudOff, LoaderCircle, Plus, RotateCcw, X } from "lucide-react";

import { describeWeather, fetchForecast } from "../../../services/weather/openMeteo";
import { MAX_COMPARE_PLACES } from "../state/clocastStore";
import { formatHour, formatTemp, formatWind } from "../units";
import { dayName } from "../when";
import LocationPicker from "./LocationPicker";
import WeatherIcon from "./WeatherIcon";

const coordKey = p => `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}`;
const HOUR_MS = 3600000;
const HOUR_STEP = 3;
const HOUR_ROWS = 8;
const DAY_ROWS = 7;
// A forecast fetched within this long is reused when a city is added back.
const FRESH_MS = 15 * 60 * 1000;
// Each city keeps one colour everywhere it shows, so its column is easy to follow.
const CITY_COLORS = ["#6cc6f2", "#f2b35e", "#a58cf2", "#5fd1a0"];

// Forecasts for every city in the comparison, fetched side by side.
function useForecasts(keys, reloads) {
  const [store, setStore] = useState({});
  const storeRef = useRef(store);
  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  useEffect(() => {
    const controller = new AbortController();
    for (const key of keys ? keys.split("|") : []) {
      const known = storeRef.current[key];
      if (known?.status === "ready" && Date.now() - known.at < FRESH_MS) continue;
      const [latitude, longitude] = key.split(",").map(Number);
      fetchForecast({ latitude, longitude }, { signal: controller.signal })
        .then(data => setStore(s => ({ ...s, [key]: { status: "ready", data, at: Date.now() } })))
        .catch(error => {
          if (error.name !== "AbortError") setStore(s => ({ ...s, [key]: { status: "error", at: 0 } }));
        });
    }
    return () => controller.abort();
  }, [keys, reloads]);

  return store;
}

// The clock in a city right now, from its UTC offset.
function localClock(now, offset) {
  const local = new Date(now + offset * 1000);
  const h = local.getUTCHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(local.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

// One or two plain sentences on how the cities differ, so the grid isn't the only way in.
function quickTake(columns, units) {
  const ready = columns.filter(c => c.forecast?.current);
  if (ready.length < 2) return [];
  const lines = [];
  const byTemp = [...ready].sort((a, b) => b.forecast.current.temp - a.forecast.current.temp);
  const warm = byTemp[0];
  const cool = byTemp[byTemp.length - 1];
  if (formatTemp(warm.forecast.current.temp, units) !== formatTemp(cool.forecast.current.temp, units)) {
    lines.push(
      `${warm.place.name} is warmest right now at ${formatTemp(warm.forecast.current.temp, units)}, ` +
        `${cool.place.name} coolest at ${formatTemp(cool.forecast.current.temp, units)}.`
    );
  }
  const wetDays = c => c.forecast.days.slice(0, DAY_ROWS).filter(d => d.precipProb >= 50).length;
  const byWet = [...ready].sort((a, b) => wetDays(a) - wetDays(b));
  const dry = byWet[0];
  const wet = byWet[byWet.length - 1];
  if (wetDays(wet) > wetDays(dry)) {
    const n = wetDays(dry);
    lines.push(
      `${dry.place.name} looks driest this week (${n === 0 ? "no" : n} likely rainy day${n === 1 ? "" : "s"}); ` +
        `${wet.place.name} has ${wetDays(wet)}.`
    );
  }
  return lines;
}

function CityHead({ column, units, now, onRemove, canRemove }) {
  const { place, entry, forecast, color } = column;
  const today = forecast?.days[0];
  return (
    <div className="cc-cmp-head" style={{ "--city": color }}>
      <div className="cc-cmp-name">
        <span className="cc-cmp-dot" aria-hidden="true" />
        <span>
          <strong>{place.name}</strong>
          {place.region && <span className="cc-muted">{place.region}</span>}
        </span>
        {canRemove && (
          <button type="button" className="cc-cmp-remove" onClick={onRemove} aria-label={`Stop comparing ${place.name}`} title="Remove">
            <X size={14} />
          </button>
        )}
      </div>
      {!entry || (entry.status !== "ready" && entry.status !== "error") ? (
        <p className="cc-muted cc-cmp-wait">
          <LoaderCircle size={16} className="spin" aria-hidden="true" /> Loading…
        </p>
      ) : entry.status === "error" || !forecast?.current ? (
        <p className="cc-muted cc-cmp-wait">
          <CloudOff size={16} aria-hidden="true" /> Couldn’t load
        </p>
      ) : (
        <>
          <div className="cc-cmp-now">
            <WeatherIcon code={forecast.current.code} isDay={forecast.current.isDay} size={34} />
            <strong>{formatTemp(forecast.current.temp, units)}</strong>
          </div>
          <p className="cc-cmp-cond">{describeWeather(forecast.current.code)}</p>
          <dl className="cc-cmp-facts">
            <div>
              <dt>Feels</dt>
              <dd>{formatTemp(forecast.current.apparent, units)}</dd>
            </div>
            {today && (
              <div>
                <dt>High · low</dt>
                <dd>
                  {formatTemp(today.high, units, { unit: false })} · {formatTemp(today.low, units, { unit: false })}
                </dd>
              </div>
            )}
            <div>
              <dt>Wind</dt>
              <dd>{formatWind(forecast.current.wind, units)}</dd>
            </div>
            {now > 0 && (
              <div>
                <dt>Local time</dt>
                <dd>{localClock(now, forecast.utcOffset ?? 0)}</dd>
              </div>
            )}
          </dl>
        </>
      )}
    </div>
  );
}

// A section heading that repeats each city's name above its column, so the
// rows below are never far from a label.
function SectionRow({ title, note, columns }) {
  return (
    <>
      <div className="cc-cmp-section cc-cmp-label">
        <span>
          {title}
          {note && <small>{note}</small>}
        </span>
      </div>
      {columns.map(c => (
        <div key={c.key} className="cc-cmp-section" style={{ "--city": c.color }}>
          <span className="cc-cmp-dot" aria-hidden="true" />
          {c.place.name}
        </div>
      ))}
    </>
  );
}

const Rain = ({ prob }) => (prob >= 10 ? <span className="cc-cmp-rain">{Math.round(prob)}%</span> : null);

/**
 * Several cities side by side: each one a column with its weather now on
 * top, then the next day in three-hour steps and the week ahead, lined up in
 * rows so the same time reads straight across.
 */
export default function CompareView({ place, savedPlaces, comparePlaces, units, onChange, onToggleSaved }) {
  const cities = useMemo(() => {
    if (comparePlaces.length) return comparePlaces;
    // Until someone picks, start with this place and their saved ones.
    const list = [place];
    for (const p of savedPlaces) if (!list.some(c => coordKey(c) === coordKey(p))) list.push(p);
    return list.slice(0, 3);
  }, [comparePlaces, place, savedPlaces]);

  const [reloads, setReloads] = useState(0);
  const [adding, setAdding] = useState(false);
  const keys = cities.map(coordKey).join("|");
  const store = useForecasts(keys, reloads);

  const columns = cities.map((p, i) => {
    const key = coordKey(p);
    const entry = store[key];
    return { key, place: p, entry, forecast: entry?.status === "ready" ? entry.data : null, color: CITY_COLORS[i % CITY_COLORS.length] };
  });
  const now = Math.max(0, ...columns.map(c => c.entry?.at ?? 0));
  const full = cities.length >= MAX_COMPARE_PLACES;
  const anyError = columns.some(c => c.entry?.status === "error");

  const add = next => {
    if (cities.some(c => coordKey(c) === coordKey(next))) {
      setAdding(false);
      return;
    }
    onChange([...cities, next].slice(0, MAX_COMPARE_PLACES));
    setAdding(false);
  };
  const remove = key => onChange(cities.filter(c => coordKey(c) !== key));
  const suggestions = [place, ...savedPlaces].filter(
    (p, i, list) => !cities.some(c => coordKey(c) === coordKey(p)) && list.findIndex(q => coordKey(q) === coordKey(p)) === i
  );

  // Rows line up by the actual moment, so 3 PM in one city sits beside the
  // same instant elsewhere. The label uses the first city's clock.
  const lead = columns.find(c => c.forecast)?.forecast ?? null;
  const start = now ? Math.floor(now / HOUR_MS) * HOUR_MS : 0;
  const hourRows = start ? Array.from({ length: HOUR_ROWS }, (_, i) => start + i * HOUR_STEP * HOUR_MS) : [];
  const dayRows = lead ? lead.days.slice(0, DAY_ROWS).map(d => d.day) : [];
  const leadOffset = lead?.utcOffset ?? 0;
  const take = quickTake(columns, units);

  return (
    <section className="cc-panel cc-compare" aria-label="Compare cities">
      <div className="cc-section-head cc-cmp-top">
        <div>
          <h2>Compare cities</h2>
          <p className="cc-muted cc-small">Up to {MAX_COMPARE_PLACES} places side by side, lined up hour by hour and day by day.</p>
        </div>
        {!full && (
          <button type="button" className="cc-btn" onClick={() => setAdding(v => !v)} aria-expanded={adding}>
            <Plus size={15} aria-hidden="true" /> Add a city
          </button>
        )}
      </div>

      {adding && !full && (
        <div className="cc-cmp-add">
          <LocationPicker place={place} savedPlaces={savedPlaces} onPick={add} onToggleSaved={onToggleSaved} searchOnly autoFocus />
          {suggestions.length > 0 && (
            <div className="cc-cmp-suggest" role="group" aria-label="Your places">
              {suggestions.map(p => (
                <button key={coordKey(p)} type="button" className="cc-chip" onClick={() => add(p)}>
                  <Plus size={13} aria-hidden="true" /> {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {cities.length < 2 && !adding && (
        <p className="cc-cmp-hint">
          Add another city to see them side by side.
          {suggestions.length > 0 && " Your saved places are one tap away under Add a city."}
        </p>
      )}

      {take.length > 0 && (
        <ul className="cc-cmp-take">
          {take.map(line => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      {anyError && (
        <button type="button" className="cc-btn cc-cmp-retry" onClick={() => setReloads(n => n + 1)}>
          <RotateCcw size={15} aria-hidden="true" /> Try the missing cities again
        </button>
      )}

      <div className="cc-cmp-scroll">
        <div className="cc-cmp-grid" style={{ "--cities": cities.length }}>
          <div className="cc-cmp-label cc-cmp-corner" aria-hidden="true" />
          {columns.map(c => (
            <CityHead key={c.key} column={c} units={units} now={now} canRemove={cities.length > 1} onRemove={() => remove(c.key)} />
          ))}

          {hourRows.length > 0 && (
            <SectionRow
              title="Next 24 hrs"
              // Times on the left are the first city's; others show their own clock too.
              note={columns.some(c => c.forecast && (c.forecast.utcOffset ?? 0) !== leadOffset) ? `${columns.find(c => c.forecast === lead)?.place.name} time` : ""}
              columns={columns}
            />
          )}
          {hourRows.map((t, i) => {
            const leadHour = new Date(t + leadOffset * 1000).getUTCHours();
            return (
              <Fragment key={t}>
                <div className="cc-cmp-label">{i === 0 ? "Now" : formatHour(leadHour)}</div>
                {columns.map(c => {
                  const hour = c.forecast?.hours.find(h => h.time.getTime() === t);
                  if (!hour) return <div key={c.key} className="cc-cmp-cell cc-muted">–</div>;
                  const showLocal = i > 0 && (c.forecast.utcOffset ?? 0) !== leadOffset;
                  return (
                    <div key={c.key} className="cc-cmp-cell">
                      <WeatherIcon code={hour.code} isDay={hour.isDay} size={18} />
                      <strong>{formatTemp(hour.temp, units, { unit: false })}</strong>
                      <Rain prob={hour.precipProb} />
                      {showLocal && <span className="cc-cmp-local">{formatHour(hour.localHour)} there</span>}
                    </div>
                  );
                })}
              </Fragment>
            );
          })}

          {dayRows.length > 0 && <SectionRow title="Next 7 days" columns={columns} />}
          {dayRows.map((day, i) => (
            <Fragment key={day}>
              <div className="cc-cmp-label">{dayName(day, i)}</div>
              {columns.map(c => {
                const d = c.forecast?.days.find(x => x.day === day);
                if (!d) return <div key={c.key} className="cc-cmp-cell cc-muted">–</div>;
                return (
                  <div key={c.key} className="cc-cmp-cell">
                    <WeatherIcon code={d.code} size={18} />
                    <strong>{formatTemp(d.high, units, { unit: false })}</strong>
                    <span className="cc-muted">{formatTemp(d.low, units, { unit: false })}</span>
                    <Rain prob={d.precipProb} />
                  </div>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>
      {cities.length > 2 && <p className="cc-muted cc-small cc-cmp-swipe">Swipe sideways to see every city.</p>}
      <p className="cc-muted cc-small">Temperatures in °{units === "metric" ? "C" : "F"}. Rain chance shows when it’s 10% or more.</p>
    </section>
  );
}
