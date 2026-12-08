import { useEffect, useState } from "react";
import { Eye, EyeOff, Play, Volume2 } from "lucide-react";

import { PREFIXES, PREFIX_TYPES, ROOTS, prefixById, prefixUses, rootByInf, verbForms, nounForms } from "../data/prefixes";
import { speak } from "../model/speech";

const VIEWS = { families: "Word families", prefixes: "Prefix guide" };
const TYPE_ORDER = ["sep", "insep", "both", "noun"];

/** A word with its prefix coloured apart from its root: Ein|künfte. */
function Split({ prefix, rest, big = false }) {
  return (
    <span className={`df-split ${big ? "is-big" : ""}`} lang="de">
      <b className="df-split-pre">{prefix}</b>
      <span className="df-split-root">{rest}</span>
    </span>
  );
}

function SepBadge({ sep }) {
  return <small className={`df-sep ${sep ? "is-sep" : "is-insep"}`}>{sep ? "trennbar" : "untrennbar"}</small>;
}

export default function RootsTab({ rootId, prefixId, view, onOpen, onPractice }) {
  const tab = view === "prefixes" || (!view && prefixId) ? "prefixes" : "families";
  const root = rootByInf.get(rootId) ?? ROOTS[0];
  const [hide, setHide] = useState(false);
  return (
    <div className="df-roots">
      <section className="df-card df-sounds-intro">
        <div>
          <h2>One root, a dozen words</h2>
          <p className="df-muted">
            Most German verbs are a short root plus a prefix (<i>Vorsilbe</i>). Learn the root and what each prefix tends to do, and whole families open up: <b>kommen</b> (to come) gives <b>ankommen</b> (arrive), <b>bekommen</b> (get), and nouns like <b>die Zukunft</b> (the coming-towards: future).
          </p>
        </div>
        <button type="button" className="df-btn is-primary" onClick={() => onPractice({ kind: "prefix" }, "Wurzeln: all families")}>
          <Play size={16} aria-hidden="true" /> Quiz me on all of them
        </button>
      </section>

      <div className="df-chips is-tabs" role="tablist" aria-label="Wurzeln">
        {Object.entries(VIEWS).map(([id, name]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} aria-pressed={tab === id} onClick={() => onOpen({ view: id, root: id === "families" ? rootId : undefined })}>
            {name}
          </button>
        ))}
      </div>

      {tab === "families" ? (
        <>
          <div className="df-chips df-root-chips" aria-label="Root verbs">
            {ROOTS.map(r => (
              <button key={r.inf} type="button" aria-pressed={r === root} onClick={() => onOpen({ root: r.inf })} lang="de">
                {r.inf}
                <small>{r.verbs.length + r.nouns.length}</small>
              </button>
            ))}
          </div>
          <Family root={root} hide={hide} setHide={setHide} onOpen={onOpen} onPractice={onPractice} />
        </>
      ) : (
        <PrefixGuide key={prefixId ?? "all"} focus={prefixId} onOpen={onOpen} />
      )}
    </div>
  );
}

function Family({ root, hide, setHide, onOpen, onPractice }) {
  const [shown, setShown] = useState(() => new Set());
  const reveal = id => setShown(s => new Set(s).add(id));
  const meaning = (id, text) =>
    hide && !shown.has(id) ? (
      <button type="button" className="df-root-hidden" onClick={e => { e.stopPropagation(); reveal(id); }}>
        Tap to show
      </button>
    ) : (
      <span className="df-root-en">{text}</span>
    );
  const prefixLink = p => (
    <button type="button" className="df-root-pre" onClick={() => onOpen({ view: "prefixes", prefix: p })} title={prefixById.get(p)?.means}>
      {p}-
    </button>
  );

  return (
    <>
      <section className="df-card df-root-head">
        <div>
          <p className="df-eyebrow">Wurzel · {root.level}</p>
          <h2>
            <button type="button" className="df-root-word" onClick={() => speak(root.inf)} lang="de">
              {root.inf} <Volume2 size={18} aria-hidden="true" />
            </button>
          </h2>
          <p className="df-muted">
            {root.en} · er {root.er} · {root.aux === "s" ? "ist" : "hat"} {root.part} · in nouns: <b lang="de">{root.stem}</b> ({root.stemEn})
          </p>
        </div>
        <div className="df-row">
          <button type="button" className="df-btn is-ghost is-small" onClick={() => { setHide(!hide); setShown(new Set()); }} aria-pressed={hide}>
            {hide ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />} {hide ? "Show meanings" : "Hide meanings"}
          </button>
          <button type="button" className="df-btn is-small" onClick={() => onPractice({ kind: "prefix", roots: [root.inf] }, `Wurzeln: ${root.inf}`)}>
            <Play size={14} aria-hidden="true" /> Drill {root.inf}
          </button>
        </div>
      </section>

      <section className="df-grid-2 df-root-cols">
        <article className="df-card">
          <h3 className="df-root-sub">Verbs</h3>
          <ul className="df-root-list">
            {root.verbs.map(v => {
              const f = verbForms(root, v);
              return (
                <li key={f.id}>
                  <div className="df-root-line">
                    {prefixLink(v.p)}
                    <button type="button" className="df-root-say" onClick={() => speak(f.say)} title="Listen">
                      {v.sich && <span className="df-muted">sich </span>}
                      <Split prefix={f.lead} rest={root.inf} />
                    </button>
                    <SepBadge sep={f.sep} />
                  </div>
                  {meaning(f.id, v.en)}
                  <small className="df-root-forms" lang="de">
                    er {f.er} · {f.perfekt}
                    {v.lit && <em> · “{v.lit}”</em>}
                  </small>
                </li>
              );
            })}
          </ul>
        </article>
        <article className="df-card">
          <h3 className="df-root-sub">
            Nouns <span className="df-muted">{root.stem}</span>
          </h3>
          <ul className="df-root-list">
            {root.nouns.map(n => {
              const f = nounForms(root, n);
              return (
                <li key={f.id}>
                  <div className="df-root-line">
                    {prefixLink(n.p)}
                    <button type="button" className="df-root-say" onClick={() => speak(f.say)} title="Listen">
                      <span className={`df-root-art is-${n.g}`}>{f.article}</span> <Split prefix={f.prefix} rest={f.rest} />
                      {n.g === "pl" && <small className="df-muted"> (pl.)</small>}
                    </button>
                  </div>
                  {meaning(f.id, n.en)}
                  {n.lit && <small className="df-root-forms"><em>“{n.lit}”</em></small>}
                </li>
              );
            })}
          </ul>
        </article>
      </section>
    </>
  );
}

function PrefixGuide({ focus, onOpen }) {
  const [shownType, setType] = useState(() => prefixById.get(focus)?.type ?? "sep");
  useEffect(() => {
    if (focus) document.getElementById(`prefix-${focus}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focus]);
  const list = PREFIXES.filter(p => p.type === shownType);
  const info = PREFIX_TYPES[shownType];
  return (
    <>
      <div className="df-chips is-tabs" role="tablist" aria-label="Kinds of prefix">
        {TYPE_ORDER.map(id => (
          <button key={id} type="button" role="tab" aria-selected={shownType === id} aria-pressed={shownType === id} onClick={() => setType(id)}>
            {PREFIX_TYPES[id].name}
          </button>
        ))}
      </div>
      <p className="df-muted df-prefix-type">
        <b>{info.name}</b> <i lang="de">({info.de})</i>: {info.tip}
      </p>
      <section className="df-prefixes">
        {list.map(p => {
          const { verbs, nouns } = prefixUses(p.id);
          return (
            <article key={p.id} className={`df-card df-prefix ${focus === p.id ? "is-focus" : ""}`} id={`prefix-${p.id}`}>
              <header>
                <span className="df-prefix-id" lang="de">{p.id}-</span>
                <span className="df-prefix-means">{p.means}</span>
              </header>
              <p className="df-muted">{p.tip}</p>
              <ul className="df-pairs">
                {verbs.map(({ root, v, f }) => (
                  <li key={f.id}>
                    <button type="button" onClick={() => onOpen({ root: root.inf })} title={`${v.en} · open the ${root.inf} family`}>
                      <Split prefix={f.lead} rest={root.inf} />
                      {p.type === "both" && <SepBadge sep={f.sep} />}
                    </button>
                  </li>
                ))}
                {nouns.map(({ root, n, f }) => (
                  <li key={f.id}>
                    <button type="button" onClick={() => onOpen({ root: root.inf })} title={`${n.en} · open the ${root.inf} family`}>
                      <Split prefix={f.prefix} rest={f.rest} />
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </section>
    </>
  );
}
