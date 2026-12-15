// Write your own piano piece: tap keys (or type) into the right and left
// hand, then practice it like any other song, at Easy, Medium or Hard.
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Delete, Play, Save } from "lucide-react";
import NotePad from "../../../components/music/NotePad";
import { DURATIONS } from "../../../components/music/noteText";
import { KEY_NAMES, TIME_SIGS, blankDraft, buildWritten, draftOf } from "../model/compose";

const HAND_NAMES = { R: "Right hand", L: "Left hand" };
const FIELD = { R: "right", L: "left" };

export default function Writer({ editing, onSave, onPractice, onBack }) {
  const [draft, setDraft] = useState(() => (editing ? draftOf(editing) : blankDraft()));
  const [hand, setHand] = useState("R");
  const [dur, setDur] = useState(1);
  const [chordMode, setChordMode] = useState(false);
  const [chord, setChord] = useState([]); // [{ name, midi }]
  const [status, setStatus] = useState("");
  const refs = { R: useRef(null), L: useRef(null) };
  const result = useMemo(() => buildWritten(draft), [draft]);

  const set = patch => {
    setStatus("");
    setDraft(d => ({ ...d, ...patch }));
  };

  const insert = (h, text) => {
    const field = FIELD[h];
    const el = refs[h].current;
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
  const undo = () => {
    const field = FIELD[hand];
    const toks = draft[field].trim().match(/\[[^\]]*\]\S*|\S+/g) ?? [];
    toks.pop();
    set({ [field]: toks.length ? toks.join(" ") + " " : "" });
  };
  const onKey = (name, midi) => {
    if (!chordMode) return insert(hand, `${name}/${dur}`);
    setChord(c => (c.some(n => n.midi === midi) ? c.filter(n => n.midi !== midi) : [...c, { name, midi }].sort((a, b) => a.midi - b.midi)));
  };
  const addChord = () => {
    if (!chord.length) return;
    insert(hand, chord.length === 1 ? `${chord[0].name}/${dur}` : `[${chord.map(n => n.name).join(" ")}]/${dur}`);
    setChord([]);
  };

  const save = practice => {
    const { song } = result;
    if (!song) return;
    if (!onSave(song)) return setStatus("This browser is out of room for more songs. Remove one and try again.");
    setDraft(d => ({ ...d, id: song.id }));
    if (practice) onPractice(song.id);
    else setStatus(`Saved "${song.title}" to your songs.`);
  };

  const bars = result.bars;
  const sigKey = draft.timeSig.join("/");

  return (
    <div className="ks-write">
      <div className="ks-write-top">
        <button type="button" className="ks-icon-btn" onClick={onBack} aria-label="Back to songs">
          <ArrowLeft size={18} />
        </button>
        <div>
          <p className="ks-kicker">Your own music</p>
          <h1>{draft.id ? "Edit your song" : "Write a song"}</h1>
        </div>
      </div>
      <p className="ks-section-blurb">
        Tap keys to add notes to the hand you've picked, or type them. Then practice it with the falling notes and sheet music, at Easy, Medium or Hard. Songs you write stay on this device.
      </p>

      <div className="ks-write-card ks-write-fields">
        <label className="ks-field-col">
          <span>Name</span>
          <input value={draft.title} maxLength={80} placeholder="My song" onChange={e => set({ title: e.target.value })} />
        </label>
        <label className="ks-field-col">
          <span>By</span>
          <input value={draft.composer} maxLength={80} placeholder="You" onChange={e => set({ composer: e.target.value })} />
        </label>
        <label className="ks-field-col">
          <span>Time</span>
          <select value={sigKey} onChange={e => set({ timeSig: e.target.value.split("/").map(Number) })}>
            {TIME_SIGS.map(t => (
              <option key={t.join("/")}>{t.join("/")}</option>
            ))}
          </select>
        </label>
        <label className="ks-field-col">
          <span>Key</span>
          <select value={draft.key} onChange={e => set({ key: Number(e.target.value) })}>
            {Object.entries(KEY_NAMES)
              .sort((a, b) => a[0] - b[0])
              .map(([k, name]) => (
                <option key={k} value={k}>
                  {name}
                </option>
              ))}
          </select>
        </label>
        <label className="ks-field-col">
          <span>Tempo</span>
          <input type="number" min="30" max="240" value={draft.bpm} onChange={e => set({ bpm: e.target.value })} />
        </label>
        <label className="ks-field-col">
          <span>Pickup beats</span>
          <input type="number" min="0" max="7" step="0.5" value={draft.pickup} onChange={e => set({ pickup: e.target.value })} />
        </label>
        <label className="ks-field-col">
          <span>Difficulty</span>
          <select value={draft.level} onChange={e => set({ level: Number(e.target.value) })}>
            {[1, 2, 3, 4].map(n => (
              <option key={n} value={n}>
                {n} of 4
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="ks-write-card">
        <div className="ks-write-row">
          <div className="ks-seg" role="group" aria-label="Which hand to add to">
            {["R", "L"].map(h => (
              <button key={h} type="button" className={hand === h ? "is-on" : ""} aria-pressed={hand === h} onClick={() => setHand(h)}>
                {HAND_NAMES[h]}
              </button>
            ))}
          </div>
          <button type="button" className={`ks-chip${chordMode ? " is-on" : ""}`} aria-pressed={chordMode} onClick={() => (setChordMode(m => !m), setChord([]))}>
            Chord: tap several keys
          </button>
        </div>
        <div className="ks-write-row" role="group" aria-label="Note length">
          {DURATIONS.map(d => (
            <button key={d.beats} type="button" className={`ks-chip${dur === d.beats ? " is-on" : ""}`} aria-pressed={dur === d.beats} onClick={() => setDur(d.beats)}>
              {d.name}
            </button>
          ))}
        </div>
        <NotePad lo={36} hi={84} onNote={onKey} selected={chord.map(n => n.midi)} />
        <div className="ks-write-row">
          {chordMode && (
            <button type="button" className="ks-play" disabled={!chord.length} onClick={addChord}>
              Add chord{chord.length ? ` (${chord.map(n => n.name).join(" ")})` : ""}
            </button>
          )}
          <button type="button" className="ks-chip" onClick={() => insert(hand, `r/${dur}`)}>
            Rest
          </button>
          <button type="button" className="ks-chip" onClick={() => insert(hand, "|")}>
            | bar line
          </button>
          <button type="button" className="ks-chip" onClick={undo}>
            <Delete size={14} /> Undo
          </button>
        </div>
        <p className="ks-help">
          Notes are name, octave and beats: C4/1 is a one-beat middle C, [C3 E3 G3]/4 a whole-bar chord, r/1 a rest, and C4/1:1 adds a finger number. A note with no "/beats" keeps the length before it. Bar lines are checked, so they show you where a bar doesn't add up.
        </p>
        {["R", "L"].map(h => (
          <label key={h} className={`ks-field-col ks-write-hand${hand === h ? " is-on" : ""}`}>
            <span>
              {HAND_NAMES[h]}
              {bars[h] > 0 && ` · ${Math.round(bars[h] * 10) / 10} bars`}
            </span>
            <textarea
              ref={refs[h]}
              rows={4}
              spellCheck="false"
              value={draft[FIELD[h]]}
              onFocus={() => setHand(h)}
              onChange={e => set({ [FIELD[h]]: e.target.value })}
              placeholder={h === "R" ? "E4/1 D4 C4 D4 | E4 E4 E4/2 |" : "[C3 G3]/4 | [C3 G3]/4 |"}
            />
          </label>
        ))}
      </div>

      <div className="ks-write-card">
        {result.problems.map(p => (
          <p key={p} className="ks-warn">
            {p}
          </p>
        ))}
        {result.song && bars.R > 0 && bars.L > 0 && Math.abs(bars.R - bars.L) > 0.01 && (
          <p className="ks-help">The right hand is {Math.round(bars.R * 10) / 10} bars and the left {Math.round(bars.L * 10) / 10}. That's fine, but hands usually end together.</p>
        )}
        <div className="ks-write-row">
          <button type="button" className="ks-play" disabled={!result.song} onClick={() => save(true)}>
            <Play size={15} /> Save and practice
          </button>
          <button type="button" className="ks-chip" disabled={!result.song} onClick={() => save(false)}>
            <Save size={14} /> Save
          </button>
        </div>
        {status && (
          <p className="ks-help" aria-live="polite">
            {status}
          </p>
        )}
      </div>
    </div>
  );
}
