// Write your own song: chords bar by bar and a melody, tapped in on the
// keyboard or typed. It saves with your other songs and plays at every part
// and level, like the built-in ones.
import { useMemo, useRef, useState } from "react";
import { Delete, Pencil, Play, Plus, Save, Trash2 } from "lucide-react";
import NotePad from "../../../components/music/NotePad";
import { DURATIONS } from "../../../components/music/noteText";
import { CHORDS } from "../data/chords";
import { buildTimeline } from "../model/arrange";
import { checkDraft } from "../model/compose";
import { newSongId } from "../model/importers";

const SIGS = ["4/4", "3/4", "6/8"];
const COMMON = ["G", "C", "D", "Em", "Am", "E", "A", "Dm", "F", "E7", "A7", "D7", "G7", "B7", "Bm"];

const blank = () => ({ id: null, title: "", by: "", sig: "4/4", bpm: 90, level: 1, key: "", pickup: 0, chords: "", melody: "" });

const fromSong = s => ({
  id: s.id,
  title: s.title ?? "",
  by: s.by === "Written in FretFox" ? "" : s.by ?? "",
  sig: s.sig ?? "4/4",
  bpm: s.bpm ?? 90,
  level: s.level ?? 1,
  key: s.key ?? "",
  pickup: s.pickup ?? 0,
  chords: s.chords ?? "",
  melody: s.melody ?? "",
});

export default function WriteTab({ store, editId, onOpen, onEdit }) {
  const { data, saveSong, deleteSong } = store;
  const editing = editId ? data.songs.find(s => s.id === editId) : null;
  const [draft, setDraft] = useState(() => (editing ? fromSong(editing) : blank()));
  const [dur, setDur] = useState(1);
  const [saved, setSaved] = useState("");
  const melodyRef = useRef(null);
  const chordsRef = useRef(null);
  const check = useMemo(() => checkDraft(draft), [draft]);
  const written = data.songs.filter(s => s.source === "written");
  const set = patch => {
    setSaved("");
    setDraft(d => ({ ...d, ...patch }));
  };

  // Put text in at the cursor (or the end) of a box and keep the cursor after it.
  const insert = (field, ref, text) => {
    const el = ref.current;
    const value = draft[field];
    const at = el && document.activeElement === el ? el.selectionStart : value.length;
    const before = value.slice(0, at);
    const piece = (before && !/\s$/.test(before) ? " " : "") + text + " ";
    set({ [field]: before + piece + value.slice(at).replace(/^\s+/, "") });
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.selectionStart = el.selectionEnd = at + piece.length;
    });
  };
  const undo = (field, ref) => {
    const toks = draft[field].trim().split(/\s+/).filter(Boolean);
    toks.pop();
    set({ [field]: toks.length ? toks.join(" ") + " " : "" });
    ref.current?.focus();
  };

  const save = open => {
    if (check.problems.length) return;
    const song = {
      id: draft.id ?? newSongId(),
      title: draft.title.trim() || "My song",
      by: draft.by.trim() || "Written in FretFox",
      sig: draft.sig,
      bpm: Number(draft.bpm) || 90,
      key: draft.key.trim(),
      level: Number(draft.level) || 1,
      source: "written",
      addedAt: editing?.addedAt || new Date().toISOString(),
      pickup: Number(draft.pickup) || 0,
    };
    if (check.chordBars) song.chords = check.chords;
    if (draft.melody.trim()) song.melody = draft.melody.trim().replace(/\s+/g, " ");
    try {
      buildTimeline(song, { part: song.melody ? "lead" : "rhythm" });
    } catch (err) {
      setSaved(`Couldn't save: ${err.message}`);
      return;
    }
    saveSong(song);
    setDraft(d => ({ ...d, id: song.id }));
    if (open) onOpen(song.id, song.melody ? "lead" : "rhythm");
    else setSaved(`Saved "${song.title}" to your songs.`);
  };

  const bars = Math.max(check.melodyBars, check.chordBars);
  const mismatch = check.melodyBars && check.chordBars && Math.abs(check.melodyBars - check.chordBars) > 1e-6;

  return (
    <section className="frx-write">
      <div className="frx-importcard">
        <div className="frx-write-head">
          <h2>{draft.id ? "Edit your song" : "Write a song"}</h2>
          {(draft.id || draft.melody || draft.chords) && (
            <button
              type="button"
              className="frx-btn frx-btn-sm frx-btn-quiet"
              onClick={() => {
                setDraft(blank());
                setSaved("");
                onEdit(null);
              }}
            >
              <Plus size={14} aria-hidden="true" /> New song
            </button>
          )}
        </div>
        <p>Write the chords, the melody, or both. Tap keys to add notes, or type them. It plays at Easy, Medium and Hard like every other song.</p>
        <div className="frx-write-fields">
          <label>
            Title
            <input value={draft.title} onChange={e => set({ title: e.target.value })} maxLength={120} placeholder="My song" />
          </label>
          <label>
            By
            <input value={draft.by} onChange={e => set({ by: e.target.value })} maxLength={120} placeholder="You" />
          </label>
          <label>
            Time
            <select value={draft.sig} onChange={e => set({ sig: e.target.value })}>
              {SIGS.map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Tempo
            <input type="number" min="40" max="220" value={draft.bpm} onChange={e => set({ bpm: e.target.value })} />
          </label>
          <label>
            Difficulty
            <select value={draft.level} onChange={e => set({ level: Number(e.target.value) })}>
              <option value={1}>1 (easy)</option>
              <option value={2}>2</option>
              <option value={3}>3 (hard)</option>
            </select>
          </label>
        </div>
      </div>

      <div className="frx-importcard">
        <h2>Chords</h2>
        <p>One bar between each "|". Two chords in a bar share it: "G | C D | G".</p>
        <textarea ref={chordsRef} value={draft.chords} onChange={e => set({ chords: e.target.value })} rows={3} spellCheck="false" placeholder="G | C | D | G" />
        <div className="frx-write-pad">
          {COMMON.filter(c => CHORDS[c]).map(c => (
            <button key={c} type="button" className="frx-chipbtn" onClick={() => insert("chords", chordsRef, c)}>
              {c}
            </button>
          ))}
          <button type="button" className="frx-chipbtn is-bar" onClick={() => insert("chords", chordsRef, "|")}>
            | next bar
          </button>
          <button type="button" className="frx-chipbtn" onClick={() => undo("chords", chordsRef)} aria-label="Remove the last chord">
            <Delete size={14} />
          </button>
        </div>
      </div>

      <div className="frx-importcard">
        <h2>Melody</h2>
        <p>
          Pick a length, then tap keys. Each note is written as name, octave and beats (G4/1 is a one-beat G). A note with no "/beats" keeps the length before it. "|" bar lines are only for reading.
        </p>
        <div className="frx-write-pad" role="group" aria-label="Note length">
          {DURATIONS.map(d => (
            <button key={d.beats} type="button" className={`frx-chipbtn${dur === d.beats ? " is-on" : ""}`} aria-pressed={dur === d.beats} onClick={() => setDur(d.beats)}>
              {d.name}
            </button>
          ))}
        </div>
        <NotePad lo={40} hi={84} voice="pluck" onNote={name => insert("melody", melodyRef, `${name}/${dur}`)} />
        <div className="frx-write-pad">
          <button type="button" className="frx-chipbtn" onClick={() => insert("melody", melodyRef, `r/${dur}`)}>
            Rest
          </button>
          <button type="button" className="frx-chipbtn is-bar" onClick={() => insert("melody", melodyRef, "|")}>
            | bar line
          </button>
          <button type="button" className="frx-chipbtn" onClick={() => undo("melody", melodyRef)} aria-label="Remove the last note">
            <Delete size={14} /> Undo
          </button>
          <label className="frx-write-pickup">
            Pickup beats
            <input type="number" min="0" max="8" step="0.5" value={draft.pickup} onChange={e => set({ pickup: e.target.value })} />
          </label>
        </div>
        <textarea ref={melodyRef} value={draft.melody} onChange={e => set({ melody: e.target.value })} rows={4} spellCheck="false" placeholder="G4/1 G4/1 A4/1 B4/1 | C5/2 B4/2" />
      </div>

      <div className="frx-importcard frx-write-save">
        <p className="frx-small" aria-live="polite">
          {check.notes > 0 && `${check.notes} notes · `}
          {bars > 0 && `${Math.round(bars * 10) / 10} bars of ${draft.sig}`}
          {mismatch ? ` · the melody is ${Math.round(check.melodyBars * 10) / 10} bars and the chords ${check.chordBars}; they don't have to match, but usually do.` : ""}
        </p>
        {check.problems.map(p => (
          <p key={p} className="frx-error">
            {p}
          </p>
        ))}
        <div className="frx-row">
          <button type="button" className="frx-btn" disabled={check.problems.length > 0} onClick={() => save(true)}>
            <Play size={15} aria-hidden="true" /> Save and practice
          </button>
          <button type="button" className="frx-btn frx-btn-quiet" disabled={check.problems.length > 0} onClick={() => save(false)}>
            <Save size={15} aria-hidden="true" /> Save
          </button>
        </div>
        {saved && <p className="frx-small">{saved}</p>}
      </div>

      {written.length > 0 && (
        <div className="frx-importcard">
          <h2>Songs you wrote</h2>
          <ul className="frx-mine">
            {written.map(s => (
              <li key={s.id}>
                <button type="button" className="frx-linkbtn" onClick={() => onOpen(s.id)}>
                  {s.title}
                </button>
                <span>{s.by}</span>
                <button
                  type="button"
                  className="frx-ghost"
                  aria-label={`Edit ${s.title}`}
                  onClick={() => {
                    setDraft(fromSong(s));
                    setSaved("");
                    onEdit(s.id);
                    window.scrollTo({ top: 0 });
                  }}
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  className="frx-ghost"
                  aria-label={`Delete ${s.title}`}
                  onClick={() => {
                    if (!window.confirm(`Delete "${s.title}"?`)) return;
                    deleteSong(s.id);
                    if (draft.id === s.id) setDraft(blank());
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
