import { useEffect, useRef, useState } from "react";
import { Armchair } from "lucide-react";

import { AREAS } from "../data/areas";
import { TYPES, deskFriendly, moves } from "../data/moves";
import MoveCard from "./MoveCard";

export default function MovesTab({ openId, onOpen }) {
  const [type, setType] = useState("all");
  const [area, setArea] = useState("all");
  const [desk, setDesk] = useState(false);
  const openRef = useRef(null);

  useEffect(() => {
    if (openId) openRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [openId]);

  const shown = moves.filter(m => (type === "all" || m.type === type) && (area === "all" || m.areas.includes(area)) && (!desk || deskFriendly(m)));

  return (
    <section className="lb-library">
      <div className="lb-types">
        {TYPES.map(t => (
          <button key={t.id} type="button" className={`lb-type-card is-${t.id}`} aria-pressed={type === t.id} onClick={() => setType(x => (x === t.id ? "all" : t.id))}>
            <strong>{t.verb}</strong>
            <span>{t.name}</span>
            <small>{t.blurb}</small>
          </button>
        ))}
      </div>

      <div className="lb-filter" role="group" aria-label="Area">
        <button type="button" aria-pressed={area === "all"} onClick={() => setArea("all")}>
          Everywhere
        </button>
        {AREAS.map(a => (
          <button key={a.id} type="button" aria-pressed={area === a.id} onClick={() => setArea(a.id)}>
            {a.short}
          </button>
        ))}
        <label className="lb-switch is-inline">
          <input type="checkbox" checked={desk} onChange={e => setDesk(e.target.checked)} />
          <span>
            <Armchair size={15} aria-hidden="true" /> Desk-friendly
          </span>
        </label>
      </div>

      <p className="lb-count">
        {shown.length} move{shown.length === 1 ? "" : "s"}
      </p>
      <ul className="lb-moves">
        {shown.map(m => (
          <MoveCard key={m.id} move={m} open={openId === m.id} onToggle={() => onOpen(openId === m.id ? null : m.id)} refEl={openId === m.id ? openRef : null} />
        ))}
      </ul>
      {!shown.length && <p className="lb-muted">Nothing matches those filters.</p>}
    </section>
  );
}
