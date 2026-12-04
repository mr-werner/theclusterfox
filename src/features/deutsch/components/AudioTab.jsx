import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ExternalLink, Headphones, Heart } from "lucide-react";

import { LT, LT_TRACKS, soundcloudEmbed } from "../data/languageTransfer";

// SoundCloud's widget API lets the page jump to a track and hear when one
// ends, so the tracker follows along. Loaded once, only on this tab.
let apiPromise = null;
function loadWidgetApi() {
  if (window.SC?.Widget) return Promise.resolve(window.SC);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://w.soundcloud.com/player/api.js";
      s.async = true;
      s.onload = () => resolve(window.SC);
      s.onerror = () => {
        apiPromise = null;
        reject(new Error("SoundCloud widget API didn't load"));
      };
      document.head.appendChild(s);
    });
  }
  return apiPromise;
}

export default function AudioTab({ data, today, markTrack, goToTrack }) {
  const { track, done } = data.lt;
  const iframeRef = useRef(null);
  const widgetRef = useRef(null);
  const [startTrack] = useState(track); // the iframe opens here and isn't reloaded
  const [ready, setReady] = useState(false);
  const latest = useRef({ track, markTrack, goToTrack, today });
  useEffect(() => {
    latest.current = { track, markTrack, goToTrack, today };
  });
  const doneCount = Object.keys(done).length;

  useEffect(() => {
    let cancelled = false;
    loadWidgetApi()
      .then(SC => {
        if (cancelled || !iframeRef.current) return;
        const w = SC.Widget(iframeRef.current);
        widgetRef.current = w;
        const E = SC.Widget.Events;
        w.bind(E.READY, () => !cancelled && setReady(true));
        // Picking a track inside the player moves the tracker too.
        w.bind(E.PLAY, () =>
          w.getCurrentSoundIndex(i => {
            const t = i + 1;
            if (t !== latest.current.track && t >= 1 && t <= LT_TRACKS) latest.current.goToTrack(t);
          }));
        // A track played to the end counts as done.
        w.bind(E.FINISH, () =>
          w.getCurrentSoundIndex(i => {
            const t = i + 1;
            if (t >= 1 && t <= LT_TRACKS) latest.current.markTrack(t, true, latest.current.today);
          }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      const w = widgetRef.current;
      if (w && window.SC?.Widget) Object.values(window.SC.Widget.Events).forEach(e => w.unbind(e));
    };
  }, []);

  const jump = t => {
    const target = Math.min(LT_TRACKS, Math.max(1, t));
    goToTrack(target);
    if (ready && widgetRef.current) widgetRef.current.skip(target - 1);
  };

  const finishAndNext = () => {
    markTrack(track, true, today);
    const after = track + 1;
    if (after <= LT_TRACKS && ready && widgetRef.current) widgetRef.current.skip(after - 1);
  };

  return (
    <div className="df-audio">
      <section className="df-card df-lt">
        <div className="df-lt-head">
          <span className="df-lt-icon" aria-hidden="true">
            <Headphones size={26} />
          </span>
          <div>
            <p className="df-eyebrow">Language Transfer · {LT.course}</p>
            <h2>
              Track <span className="df-lt-num">{track}</span> <small>of {LT_TRACKS}</small>
            </h2>
            <p className="df-muted">
              {done[track] ? `Done on ${done[track]}. Listen again or move on.` : "Listen, pause when Mihalis asks you a question, answer out loud, then play on."}
            </p>
          </div>
        </div>

        <div className="df-row df-lt-controls">
          <button type="button" className="df-btn" onClick={() => jump(track - 1)} disabled={track <= 1}>
            <ChevronLeft size={16} aria-hidden="true" /> <span className="df-hide-phone">Track </span>{Math.max(1, track - 1)}
          </button>
          <button type="button" className={`df-btn ${done[track] ? "" : "is-primary"}`} onClick={() => (done[track] ? markTrack(track, false, today) : finishAndNext())}>
            <Check size={16} aria-hidden="true" /> {done[track] ? "Mark not done" : `Done, on to ${Math.min(LT_TRACKS, track + 1)}`}
          </button>
          <button type="button" className="df-btn" onClick={() => jump(track + 1)} disabled={track >= LT_TRACKS}>
            <span className="df-hide-phone">Track </span>{Math.min(LT_TRACKS, track + 1)} <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <iframe
          ref={iframeRef}
          className="df-sc"
          title="Language Transfer Complete German on SoundCloud"
          src={soundcloudEmbed(startTrack)}
          allow="autoplay"
          loading="lazy"
        />
        <p className="df-muted df-small">
          Playing from Language Transfer's official SoundCloud. A track you play to the end is marked done, and choosing a track inside the player moves your place here too. Not loading? Use{" "}
          <a href={LT.soundcloudPage} target="_blank" rel="noreferrer">
            SoundCloud <ExternalLink size={12} aria-hidden="true" />
          </a>
          ,{" "}
          <a href={LT.youtubePlaylist} target="_blank" rel="noreferrer">
            YouTube <ExternalLink size={12} aria-hidden="true" />
          </a>{" "}
          or{" "}
          <a href={LT.app} target="_blank" rel="noreferrer">
            the Language Transfer app <ExternalLink size={12} aria-hidden="true" />
          </a>{" "}
          and tick tracks off here.
        </p>
      </section>

      <section className="df-card">
        <div className="df-section-head">
          <h2>All tracks</h2>
          <p className="df-muted">
            {doneCount} of {LT_TRACKS} done. Tap a number to go there; double-tap to tick it off.
          </p>
        </div>
        <div className="df-bar is-thick">
          <i style={{ width: `${(doneCount / LT_TRACKS) * 100}%` }} />
        </div>
        <ol className="df-tracks">
          {Array.from({ length: LT_TRACKS }, (_, i) => i + 1).map(t => (
            <li key={t}>
              <button
                type="button"
                className={`${done[t] ? "is-done" : ""} ${t === track ? "is-current" : ""}`}
                onClick={() => jump(t)}
                onDoubleClick={() => markTrack(t, !done[t], today)}
                aria-label={`Track ${t}${done[t] ? ", done" : ""}${t === track ? ", current" : ""}`}
              >
                {t}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="df-card df-lt-about">
        <h2>About the course</h2>
        <p>
          Complete German is a free audio course by Mihalis Eleftheriou of{" "}
          <a href={LT.home} target="_blank" rel="noreferrer">
            Language Transfer
          </a>
          . It teaches you to build sentences by thinking, not memorizing, and leans on the English–German links you'll find in the Sounds tab. The course is unfinished: {LT_TRACKS} tracks are out so far.
        </p>
        <a className="df-btn is-ghost" href={LT.home} target="_blank" rel="noreferrer">
          <Heart size={16} aria-hidden="true" /> Support Language Transfer
        </a>
      </section>
    </div>
  );
}
