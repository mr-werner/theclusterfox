import { useMemo, useState } from "react";
import { Play } from "lucide-react";

import {
  ADJ_ENDINGS, ADJ_PATTERN, CASES, CONTRACTIONS, DATIVE_VERBS, DEFINITE, DETERMINERS, EIN_ENDINGS, POSSESSIVES,
  PREPOSITIONS, PRONOUNS, RELATIVE, SLOTS, SLOT_NAME, determiner,
} from "../model/grammar";
import { drillQuestion, newCycle } from "../model/drills";
import { TENSES } from "../model/conjugate";
import { accuracy } from "../state/deutschStore";
import Quiz from "./Quiz";
import ItemPicker from "./ItemPicker";
import { drillItems } from "../model/items";
import { useItems } from "../state/exercise";

const MODES = [
  { id: "case", name: "Articles in sentences", blurb: "Fill in der, den, dem, des, einen, meinem…", skill: null },
  { id: "adj", name: "Adjective endings", blurb: "den neu__ Tisch → -en", skill: "adj" },
  { id: "rel", name: "Relative pronouns", blurb: "der Mann, ___ ich helfe → dem", skill: "rel" },
  { id: "pron", name: "Pronouns", blurb: "mich or mir? ihn or ihm?", skill: null },
  { id: "prep", name: "Which case after…?", blurb: "mit, für, wegen, in…", skill: "prep" },
  { id: "verb", name: "Verbs", blurb: "Present, simple past and perfect", skill: "verb" },
];

const SETS = [
  { id: "all", name: "All sentences" },
  { id: "basic", name: "Verbs and objects" },
  { id: "prep", name: "After prepositions" },
  { id: "twoway", name: "Wo? vs Wohin?" },
];

function Chips({ options, value, onChange, multi = true }) {
  const toggle = id => {
    if (!multi) return onChange(id);
    const next = value.includes(id) ? value.filter(v => v !== id) : [...value, id];
    if (next.length) onChange(next);
  };
  return (
    <div className="df-chips">
      {options.map(o => (
        <button key={o.id} type="button" aria-pressed={multi ? value.includes(o.id) : value === o.id} onClick={() => toggle(o.id)}>
          {o.name}
        </button>
      ))}
    </div>
  );
}

function Table({ caption, rows, head }) {
  return (
    <table className="df-table">
      {caption && <caption>{caption}</caption>}
      <thead>
        <tr>
          <th />
          {head.map(h => (
            <th key={h} className={`is-${h.slice(0, 1)}`}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, cells]) => (
          <tr key={label}>
            <th>{label}</th>
            {cells.map((c, i) => (
              <td key={i}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Reference() {
  const head = SLOTS.map(s => SLOT_NAME[s]);
  return (
    <section className="df-ref">
      <h2>Reference</h2>
      <details open>
        <summary>der, die, das in every case</summary>
        <Table head={head} rows={CASES.map(c => [c.name, SLOTS.map(s => DEFINITE[c.id][s])])} />
        <p className="df-muted">Only masculine changes in the accusative. Dative plural nouns add -n (den Kindern). Masculine and neuter genitive nouns add -s or -es (des Hundes).</p>
      </details>
      <details>
        <summary>ein, kein, mein… (ein-words)</summary>
        <Table head={head} rows={CASES.map(c => [c.name, SLOTS.map(s => (s === "pl" ? determiner("kein", c.id, s) + " *" : determiner("ein", c.id, s)))])} />
        <p className="df-muted">* ein has no plural; kein, mein and the rest use these plural forms. Endings: {CASES.map(c => `${c.short} ${SLOTS.map(s => EIN_ENDINGS[c.id][s] || "–").join("/")}`).join(" · ")}</p>
        <p className="df-muted">Possessive stems: {POSSESSIVES.map(p => `${p} (${DETERMINERS.find(d => d.id === p).en})`).join(", ")}. euer drops its e: eure, euren.</p>
      </details>
      <details>
        <summary>Adjective endings</summary>
        {Object.keys(ADJ_ENDINGS).map(p => (
          <Table key={p} caption={ADJ_PATTERN[p]} head={head} rows={CASES.map(c => [c.name, SLOTS.map(s => `-${ADJ_ENDINGS[p][c.id][s]}`)])} />
        ))}
      </details>
      <details>
        <summary>Personal pronouns</summary>
        <table className="df-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Akk</th>
              <th>Dat</th>
              <th>Possessive</th>
            </tr>
          </thead>
          <tbody>
            {PRONOUNS.map(p => (
              <tr key={p.nom}>
                <td>{p.nom}</td>
                <td>{p.akk}</td>
                <td>{p.dat}</td>
                <td>{p.poss}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <details>
        <summary>Relative pronouns</summary>
        <Table head={head} rows={CASES.map(c => [c.name, SLOTS.map(s => RELATIVE[c.id][s])])} />
      </details>
      <details>
        <summary>Prepositions by case</summary>
        <div className="df-prep-grid">
          {[["akk", "Always accusative"], ["dat", "Always dative"], ["two", "Two-way: Wohin? Akk · Wo? Dat"], ["gen", "Genitive"]].map(([k, title]) => (
            <div key={k}>
              <h3>{title}</h3>
              <ul>
                {PREPOSITIONS[k].map(([p, en]) => (
                  <li key={p}>
                    <b>{p}</b> {en}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="df-muted">Short forms: {CONTRACTIONS.map(([a, b]) => `${a} → ${b}`).join(" · ")}</p>
      </details>
      <details>
        <summary>Verbs that take the dative</summary>
        <ul className="df-cols">
          {DATIVE_VERBS.map(([v, en]) => (
            <li key={v}>
              <b>{v}</b> {en}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

export default function PracticeTab({ store, today, preset, onClearPreset }) {
  const { data } = store;
  const [mode, setMode] = useState("case");
  const [cases, setCases] = useState(["nom", "akk", "dat", "gen"]);
  const [dets, setDets] = useState(["def", "ein", "kein"]);
  const [set, setSet] = useState("all");
  const [patterns, setPatterns] = useState(["weak", "mixed", "strong"]);
  const [tenses, setTenses] = useState(["pres", "prat", "perf"]);
  const [running, setRunning] = useState(null);

  const { off, star } = useItems();
  const active = preset ?? running;
  const cycle = useMemo(() => newCycle(), [active]); // eslint-disable-line react-hooks/exhaustive-deps
  const make = useMemo(() => {
    if (!active) return null;
    return () => drillQuestion({ ...active.drill, off, cycle, star }, Math.random, data.words);
    // data.words is read when the run starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, off, star, cycle]);

  const drill =
    mode === "case" ? { kind: "case", cases, dets, templates: set === "all" ? undefined : set }
      : mode === "adj" ? { kind: "adj", patterns, cases }
        : mode === "pron" ? { kind: "pron", cases: cases.filter(c => c === "akk" || c === "dat").length ? cases.filter(c => c === "akk" || c === "dat") : ["akk", "dat"] }
          : mode === "verb" ? { kind: "verb", tenses }
            : { kind: mode };
  const drillKey = JSON.stringify(active ? active.drill : drill);
  const items = useMemo(() => drillItems(JSON.parse(drillKey)), [drillKey]);

  if (active) {
    return (
      <>
      <Quiz
        key={active.title + (active.n ?? "")}
        make={make}
        title={active.title}
        onAnswer={(q, ok) => store.answer(active.tool ? { ...q, tool: active.tool } : q, ok, today)}
        onExit={() => {
          setRunning(null);
          onClearPreset?.();
        }}
      />
      <ItemPicker items={items} title={`Everything in ${active.title}`} noun={active.drill.kind === "gender" ? "words" : "items"} />
      </>
    );
  }

  const start = () => {
    const m = MODES.find(x => x.id === mode);
    setRunning({ drill, title: m.name, n: Date.now() });
  };

  const detOptions = DETERMINERS.map(d => ({ id: d.id, name: d.label }));

  return (
    <div className="df-practice">
      <section className="df-card df-builder">
        <h2>Case gym</h2>
        <p className="df-muted">Pick what to drill. Every question is a fresh sentence built from the word list; wrong answers explain the rule.</p>
        <div className="df-modes">
          {MODES.map(m => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
              <b>{m.name}</b>
              <small>{m.blurb}</small>
            </button>
          ))}
        </div>

        {(mode === "case" || mode === "adj" || mode === "pron") && (
          <div className="df-field">
            <span>Cases</span>
            <Chips options={(mode === "pron" ? CASES.filter(c => c.id === "akk" || c.id === "dat") : CASES).map(c => ({ id: c.id, name: c.name }))} value={cases} onChange={setCases} />
          </div>
        )}
        {mode === "case" && (
          <>
            <div className="df-field">
              <span>Articles</span>
              <Chips options={detOptions} value={dets} onChange={setDets} />
            </div>
            <div className="df-field">
              <span>Sentences</span>
              <Chips options={SETS} value={set} onChange={setSet} multi={false} />
            </div>
          </>
        )}
        {mode === "adj" && (
          <div className="df-field">
            <span>Endings</span>
            <Chips options={[{ id: "weak", name: "after der/die/das" }, { id: "mixed", name: "after ein/mein" }, { id: "strong", name: "no article" }]} value={patterns} onChange={setPatterns} />
          </div>
        )}
        {mode === "verb" && (
          <div className="df-field">
            <span>Tenses</span>
            <Chips options={TENSES.map(t => ({ id: t.id, name: t.name }))} value={tenses} onChange={setTenses} />
          </div>
        )}
        <button type="button" className="df-btn is-primary is-big" onClick={start}>
          <Play size={18} aria-hidden="true" /> Start
        </button>
        <ItemPicker items={items} title={`Everything in ${MODES.find(x => x.id === mode).name}`} noun="items" />
      </section>

      <section className="df-card df-case-cards">
        {CASES.map(c => {
          const acc = accuracy(data.skills[c.id]);
          return (
            <div key={c.id} className={`df-case-card is-${c.id}`}>
              <b>{c.name}</b>
              <span className="df-case-q">{c.q}</span>
              <p>{c.role}</p>
              <small>{acc === null ? "Not practiced yet" : `${Math.round(acc * 100)}% right · ${data.skills[c.id].n} answers`}</small>
            </div>
          );
        })}
      </section>

      <Reference />
    </div>
  );
}
