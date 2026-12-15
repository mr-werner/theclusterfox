// The song list: everything FretFox can teach, at a glance.
import { useState } from "react";
import { Pencil, PenLine, Play } from "lucide-react";
import { SONGS, EXERCISES, isNewSong } from "../data/songs";
import { buildTimeline, partsFor } from "../model/arrange";

const FILTERS = [
  { id: "all", name: "Everything" },
  { id: "new", name: "Just added" },
  { id: "melody", name: "Melodies" },
  { id: "chords", name: "Chord songs" },
  { id: "exercises", name: "Warm-ups & scales" },
  { id: "mine", name: "Your songs" },
];

export default function Library({ data, onOpen, onEdit, onWrite }) {
  const all = [...SONGS, ...EXERCISES, ...data.songs];
  const fresh = all.filter(s => isNewSong(s));
  const [filter, setFilter] = useState("all");
  const filters = FILTERS.filter(f => f.id !== "new" || fresh.length);
  const list = all.filter(s =>
    filter === "all"
      ? true
      : filter === "new"
        ? isNewSong(s)
        : filter === "melody"
          ? !s.rhythmOnly && !s.exercise && !s.imported
          : filter === "chords"
            ? s.rhythmOnly
            : filter === "exercises"
              ? s.exercise
              : s.imported
  );
  const minutes = Math.round(data.history.reduce((a, h) => a + h.minutes, 0));
  return (
    <section>
      <div className="frx-stats">
        <div>
          <strong>{all.length}</strong>
          <span>songs & exercises</span>
        </div>
        <div>
          <strong>{new Set(data.history.map(h => h.songId)).size}</strong>
          <span>practiced</span>
        </div>
        <div>
          <strong>{minutes}</strong>
          <span>minutes played</span>
        </div>
      </div>
      <div className="frx-filters" role="tablist">
        {filters.map(f => (
          <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} className={filter === f.id ? "is-on" : ""} onClick={() => setFilter(f.id)}>
            {f.name}
          </button>
        ))}
      </div>
      {!list.length && <p className="frx-empty">No songs here yet. Write one, or import a MIDI file, sheet music, tab or chords from the Import tab.</p>}
      {filter === "mine" && (
        <button type="button" className="frx-btn frx-write-cta" onClick={onWrite}>
          <PenLine size={15} aria-hidden="true" /> Write a song
        </button>
      )}
      <div className="frx-songs">
        {list.map(s => (
          <SongCard key={s.id} song={s} best={data.best[s.id]} onOpen={onOpen} onEdit={s.source === "written" ? onEdit : null} />
        ))}
      </div>
    </section>
  );
}

function SongCard({ song, best, onOpen, onEdit }) {
  const parts = partsFor(song);
  const chords = chordsOf(song);
  const top = best ? Math.max(...Object.values(best)) : null;
  return (
    <article className="frx-card">
      <div className="frx-card-top">
        <span className="frx-dots" aria-label={`Difficulty ${song.level} of 3`}>
          {[1, 2, 3].map(i => (
            <i key={i} className={i <= song.level ? "is-on" : ""} />
          ))}
        </span>
        <span className="frx-card-tags">
          {isNewSong(song) && <span className="frx-new">New</span>}
          {song.source === "written" && <span className="frx-new frx-mine-tag">Yours</span>}
          {top != null && <span className="frx-best">{top}%</span>}
        </span>
      </div>
      <h3>{song.title}</h3>
      <p className="frx-by">{song.by}</p>
      {chords.length > 0 && (
        <p className="frx-chips">
          {chords.slice(0, 7).map(c => (
            <span key={c}>{c}</span>
          ))}
        </p>
      )}
      <div className="frx-card-actions">
        {parts.map(p => (
          <button key={p.id} type="button" className="frx-btn frx-btn-sm" onClick={() => onOpen(song.id, p.id)}>
            <Play size={13} aria-hidden="true" /> {p.name}
          </button>
        ))}
        {onEdit && (
          <button type="button" className="frx-btn frx-btn-sm frx-btn-quiet" onClick={() => onEdit(song.id)} aria-label={`Edit ${song.title}`}>
            <Pencil size={13} aria-hidden="true" /> Edit
          </button>
        )}
      </div>
    </article>
  );
}

function chordsOf(song) {
  if (!song.chords) return [];
  try {
    return buildTimeline(song, { part: "rhythm", level: "medium" }).chordsUsed;
  } catch {
    return [];
  }
}
