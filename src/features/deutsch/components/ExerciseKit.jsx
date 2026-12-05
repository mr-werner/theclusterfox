import { useEffect, useRef } from "react";
import { ArrowRight, Volume2, X } from "lucide-react";

import { speak } from "../model/speech";
import { levelSpan } from "../model/tools";
import { RapidToggle } from "./Prefs";
import ItemPicker from "./ItemPicker";

export function LevelBadge({ level, min, max }) {
  const text = level ?? levelSpan(min, max);
  return <span className={`df-level-badge is-${String(text).slice(0, 2).toLowerCase()}`}>{text}</span>;
}

/** Header, level switcher and stats around any exercise. */
export function Shell({ title, subtitle, level, levels, onLevel, stats, onExit, children, items, itemsTitle }) {
  const top = useRef(null);
  useEffect(() => {
    const el = top.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 130;
    if (Math.abs(window.scrollY - y) > 40) window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
  }, []);
  const pct = stats.n ? Math.round((stats.ok / stats.n) * 100) : 0;
  return (
    <section className="df-quiz" ref={top}>
      <header className="df-quiz-head">
        <div>
          <p className="df-eyebrow">{title}</p>
          {subtitle && <p className="df-muted">{subtitle}</p>}
        </div>
        <div className="df-quiz-stats">
          <RapidToggle />
          <span className="df-count" title="Answered this session">{stats.n} done</span>
          <span className="df-count" title="Accuracy this session">{pct}%</span>
          <span className="df-count is-run" title="Right in a row (best this session)">🔥 {stats.run}{stats.best > stats.run ? ` · best ${stats.best}` : ""}</span>
          <button type="button" className="df-icon-btn" onClick={onExit} aria-label="Stop">
            <X size={18} />
          </button>
        </div>
      </header>
      {levels && levels.length > 1 && (
        <div className="df-chips df-level-chips" role="group" aria-label="Level">
          <button type="button" aria-pressed={!level} onClick={() => onLevel(null)}>All levels</button>
          {levels.map(l => (
            <button key={l} type="button" aria-pressed={level === l} onClick={() => onLevel(l)}>{l}</button>
          ))}
        </div>
      )}
      {children}
      {items && <ItemPicker items={items} title={itemsTitle ?? "Full list"} noun="items" />}
    </section>
  );
}

/** The verdict under an answer, with Hear it and Next. */
export function Verdict({ grade, title, children, say, onNext }) {
  const head = title ?? (grade === "right" ? "Richtig!" : grade === "close" ? "Fast!" : "Not quite.");
  return (
    <div className={`df-why is-${grade}`} aria-live="polite">
      <p>
        <strong>{head}</strong>
      </p>
      {children}
      <div className="df-row">
        {say && (
          <button type="button" className="df-btn is-ghost" onClick={() => speak(say)}>
            <Volume2 size={16} aria-hidden="true" /> Hear it
          </button>
        )}
        <button type="button" className="df-btn is-primary" onClick={onNext} autoFocus>
          Next <ArrowRight size={16} aria-hidden="true" /> <kbd>↵</kbd>
        </button>
      </div>
    </div>
  );
}

/** The target with the words the learner got highlighted. */
export function WordDiff({ words }) {
  return (
    <p className="df-diff" lang="de">
      {words.map(({ w, ok }, i) => (
        <span key={i} className={ok ? "is-hit" : "is-miss"}>
          {w}{" "}
        </span>
      ))}
    </p>
  );
}

/** ä ö ü ß buttons for keyboards without them. */
export function UmlautKeys({ inputRef, setValue }) {
  const insert = ch => {
    const el = inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const next = el.value.slice(0, start) + ch + el.value.slice(end);
    setValue(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 1, start + 1);
    });
  };
  return (
    <div className="df-umlauts" aria-label="Special letters">
      {["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"].map(ch => (
        <button key={ch} type="button" onMouseDown={e => e.preventDefault()} onClick={() => insert(ch)}>
          {ch}
        </button>
      ))}
    </div>
  );
}
