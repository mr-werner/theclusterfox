import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ExternalLink, Headphones, MonitorPlay, Music, Newspaper, Play, Podcast, Radio, Star, Tv, Users, Wrench, GraduationCap, X } from "lucide-react";

import { KINDS, MEDIA, fitsLevel, songSearch, ytEmbed } from "../data/media";

const ICONS = { course: GraduationCap, youtube: MonitorPlay, podcast: Podcast, news: Newspaper, show: Tv, music: Music, radio: Radio, book: BookOpen, people: Users, tool: Wrench };
const LEVELS = ["A1", "A2", "B1", "B2", "C1"];
const span = m => (m.levels[0] === m.levels[1] ? m.levels[0] : `${m.levels[0]}–${m.levels[1]}`);

export default function MediaTab({ data, today, store, level, kind, focusId, onOpen, onGo }) {
  const [playing, setPlaying] = useState(focusId ?? null);
  const fav = data.fav ?? {};
  const kindOk = m => !kind || (kind === "fav" ? fav[m.id] : m.kind === kind);
  const list = MEDIA.filter(m => kindOk(m) && fitsLevel(m, level));
  const focus = MEDIA.find(m => m.id === focusId);
  const shown = focus && !list.includes(focus) ? [focus, ...list] : list;
  const favCount = Object.keys(fav).length;
  useEffect(() => {
    if (focusId) document.getElementById(`media-${focusId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focusId]);

  return (
    <div className="df-media">
      <section className="df-card df-sounds-intro">
        <div>
          <h2>Medien: real German to watch, hear and read</h2>
          <p className="df-muted">
            The fastest way to understand natives is lots of German you <i>mostly</i> understand. Pick things at your level, save your favorites with ★, and the daily plan will mix them in. YouTube playlists and live radio play right here.
          </p>
        </div>
      </section>

      <div className="df-chips df-level-chips" role="group" aria-label="Level">
        <button type="button" aria-pressed={!level} onClick={() => onOpen({ kind, level: "all" })}>All levels</button>
        {LEVELS.map(l => (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => onOpen({ kind, level: l })}>{l}</button>
        ))}
      </div>
      <div className="df-chips df-media-kinds" role="group" aria-label="Kind">
        <button type="button" aria-pressed={!kind} onClick={() => onOpen({ level: level ?? "all" })}>Everything</button>
        {KINDS.map(k => {
          const Icon = ICONS[k.id];
          return (
            <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => onOpen({ level: level ?? "all", kind: k.id })} title={k.en}>
              <Icon size={14} aria-hidden="true" /> {k.name}
            </button>
          );
        })}
        <button type="button" aria-pressed={kind === "fav"} onClick={() => onOpen({ level: level ?? "all", kind: "fav" })} disabled={!favCount}>
          <Star size={14} aria-hidden="true" /> Saved{favCount ? ` (${favCount})` : ""}
        </button>
      </div>

      <section className="df-media-grid">
        {shown.map(m => (
          <MediaCard
            key={m.id}
            m={m}
            isFav={Boolean(fav[m.id])}
            playing={playing === m.id}
            focus={focusId === m.id}
            onPlay={() => setPlaying(playing === m.id ? null : m.id)}
            onFav={() => store.toggleFav(m.id, !fav[m.id], today)}
            onGo={onGo}
          />
        ))}
        {!shown.length && <p className="df-muted">Nothing here at this level. Try All levels.</p>}
      </section>
      <p className="df-credit">Everything here is made by others and linked to its official source. Items marked “costs money” need a subscription or purchase; the rest are free.</p>
    </div>
  );
}

function MediaCard({ m, isFav, playing, focus, onPlay, onFav, onGo }) {
  const Icon = ICONS[m.kind] ?? Play;
  return (
    <article className={`df-card df-media-card ${focus ? "is-focus" : ""} ${playing ? "is-playing" : ""}`} id={`media-${m.id}`}>
      <header>
        <span className="df-convo-icon"><Icon size={18} aria-hidden="true" /></span>
        <span className="df-media-title">
          <b>{m.title}</b>
          <small>{m.by}</small>
        </span>
        <button type="button" className={`df-icon-btn df-fav ${isFav ? "is-on" : ""}`} onClick={onFav} aria-pressed={isFav} title={isFav ? "Saved. Click to remove." : "Save to your favorites"}>
          <Star size={16} aria-hidden="true" />
        </button>
      </header>
      <p className="df-media-tags">
        <span className="df-level-chip">{span(m)}</span>
        {m.free === false ? <span className="df-tag is-paid">costs money</span> : <span className="df-tag">free</span>}
      </p>
      <p className="df-muted">{m.blurb}</p>
      {m.use && (
        <p className="df-media-use">
          <b>How to use it:</b> {m.use}
        </p>
      )}
      {m.songs && (
        <ul className="df-songs">
          {m.songs.map(([artist, title]) => (
            <li key={title}>
              <a href={songSearch(artist, title)} target="_blank" rel="noreferrer">
                <span lang="de">{title}</span> <small>{artist}</small>
              </a>
            </li>
          ))}
        </ul>
      )}
      {playing && m.embed?.yt && (
        <div className="df-media-player">
          <iframe src={ytEmbed(m.embed.yt)} title={m.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" />
        </div>
      )}
      {playing && m.embed?.audio && (
        <audio className="df-media-audio" src={m.embed.audio} controls autoPlay preload="none">
          Your browser can't play this stream.
        </audio>
      )}
      <div className="df-row df-media-actions">
        {m.embed && (
          <button type="button" className={`df-btn is-small ${playing ? "" : "is-primary"}`} onClick={onPlay}>
            {playing ? <X size={14} aria-hidden="true" /> : m.embed.audio ? <Headphones size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />} {playing ? "Close" : m.embed.audio ? "Listen live" : "Play here"}
          </button>
        )}
        {m.app && (
          <button type="button" className="df-btn is-small is-primary" onClick={() => onGo(m.app)}>
            <Headphones size={14} aria-hidden="true" /> Open in DeutschFuchs
          </button>
        )}
        {m.href && (
          <Link className="df-btn is-small is-primary" to={m.href}>
            <BookOpen size={14} aria-hidden="true" /> Open
          </Link>
        )}
        {m.url && (
          <a className="df-btn is-small is-ghost" href={m.url} target="_blank" rel="noreferrer">
            <ExternalLink size={14} aria-hidden="true" /> Open site
          </a>
        )}
      </div>
    </article>
  );
}
