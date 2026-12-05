import { useMemo, useState } from "react";
import { ListChecks, Search } from "lucide-react";

import { isOn, missesByItem } from "../model/items";
import { useItems } from "../state/exercise";

const PAGE = 150;
const fold = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * The full list behind a practice, with a switch per item. Turned-off
 * items are skipped by every practice in DeutschFuchs until switched back on.
 */
export default function ItemPicker({ items, title = "Full list", noun = "questions", defaultOpen = false }) {
  const { off, setOff, missed } = useItems();
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState("all");
  const [limit, setLimit] = useState(PAGE);

  const misses = useMemo(() => missesByItem(missed), [missed]);
  const total = items.length;
  const offCount = items.filter(i => !isOn(off, i.id)).length;
  const missedCount = items.filter(i => misses.has(i.id)).length;

  const shown = useMemo(() => {
    const q = fold(query.trim());
    return items.filter(i => {
      if (show === "on" && !isOn(off, i.id)) return false;
      if (show === "off" && isOn(off, i.id)) return false;
      if (show === "missed" && !misses.has(i.id)) return false;
      return !q || fold(`${i.label} ${i.sub ?? ""}`).includes(q);
    });
  }, [items, query, show, off, misses]);

  if (!total) return null;

  const groups = [];
  for (const i of shown.slice(0, limit)) {
    const g = groups.find(x => x.name === (i.group ?? ""));
    if (g) g.items.push(i);
    else groups.push({ name: i.group ?? "", items: [i] });
  }
  const filtered = query.trim() || show !== "all";

  return (
    <details className="df-items" open={open} onToggle={e => setOpen(e.currentTarget.open)}>
      <summary>
        <ListChecks size={16} aria-hidden="true" />
        <span>
          <b>{title}</b> · {total - offCount} of {total} {noun} on
          {offCount > 0 && <em> · {offCount} turned off</em>}
          {missedCount > 0 && <em className="is-miss"> · {missedCount} missed</em>}
        </span>
      </summary>
      {open && (
        <div className="df-items-body">
          <p className="df-muted df-small">
            Untick anything you already know and practice will skip it, here and everywhere else in DeutschFuchs, until you tick it again. Unit checks still ask everything.
          </p>
          <div className="df-items-tools">
            <label className="df-search is-small">
              <Search size={15} aria-hidden="true" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder={`Find in ${total} ${noun}…`} aria-label="Search the list" />
            </label>
            <div className="df-chips" role="group" aria-label="Show">
              {[
                ["all", `All ${total}`],
                ["on", `On ${total - offCount}`],
                ["off", `Off ${offCount}`],
                ...(missedCount ? [["missed", `Missed ${missedCount}`]] : []),
              ].map(([id, name]) => (
                <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)}>
                  {name}
                </button>
              ))}
            </div>
            <div className="df-row">
              <button type="button" className="df-btn is-small" onClick={() => setOff(shown.map(i => i.id), false)} disabled={!shown.some(i => !isOn(off, i.id))}>
                Turn {filtered ? "these" : "all"} on
              </button>
              <button type="button" className="df-btn is-small is-ghost" onClick={() => setOff(shown.map(i => i.id), true)} disabled={!shown.some(i => isOn(off, i.id))}>
                Turn {filtered ? "these" : "all"} off
              </button>
            </div>
          </div>
          {shown.length === 0 && <p className="df-muted">Nothing here.</p>}
          {groups.map(g => (
            <div key={g.name} className="df-items-group">
              {g.name && groups.length > 1 && <h4>{g.name}</h4>}
              <ul className="df-items-list">
                {g.items.map(i => {
                  const on = isOn(off, i.id);
                  const n = misses.get(i.id);
                  return (
                    <li key={i.id} className={on ? "" : "is-off"}>
                      <label>
                        <input type="checkbox" checked={on} onChange={() => setOff([i.id], on)} />
                        <span className="df-items-text">
                          <b lang="de">{i.label}</b>
                          {i.sub && <small>{i.sub}</small>}
                        </span>
                        {i.level && <span className="df-level-badge">{i.level}</span>}
                        {n ? <span className="df-items-miss" title={`Missed ${n}×`}>✗ {n}</span> : null}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {shown.length > limit && (
            <button type="button" className="df-btn is-small" onClick={() => setLimit(l => l + PAGE * 4)}>
              Show more ({shown.length - limit} left)
            </button>
          )}
        </div>
      )}
    </details>
  );
}
