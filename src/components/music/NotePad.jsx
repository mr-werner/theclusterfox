// A small on-screen keyboard for writing songs: tap a key to hear it and add
// it to what you're writing. Shared by the Guitar and Piano song writers.
import { useEffect, useRef } from "react";
import { createSynth } from "../../lib/music/synth.js";
import { asciiNote } from "./noteText.js";
import "./NotePad.css";

const BLACK = new Set([1, 3, 6, 8, 10]);

export default function NotePad({ lo = 48, hi = 84, onNote, voice = "piano", selected = [], label = "Tap a key to add it" }) {
  const synth = useRef(null);
  const scroller = useRef(null);
  useEffect(() => () => synth.current?.stopAll?.(), []);
  // Start scrolled to middle C on narrow screens.
  useEffect(() => {
    const el = scroller.current;
    const c4 = el?.querySelector('[data-midi="60"]');
    if (el && c4 && el.scrollWidth > el.clientWidth) el.scrollLeft = c4.offsetLeft - el.clientWidth / 2;
  }, []);

  const whites = [];
  for (let m = lo; m <= hi; m++) if (!BLACK.has(m % 12)) whites.push(m);

  const press = midi => {
    synth.current ??= createSynth({ voice, volume: 0.5 });
    synth.current.playNote(midi, 0.45);
    onNote(asciiNote(midi), midi);
  };

  return (
    <div className="np" aria-label={label}>
      <div className="np-scroll" ref={scroller}>
        <div className="np-keys" style={{ "--np-whites": whites.length }}>
          {whites.map((m, i) => (
            <button key={m} type="button" data-midi={m} className={`np-w${selected.includes(m) ? " is-on" : ""}`} style={{ "--i": i }} onClick={() => press(m)} aria-label={asciiNote(m)}>
              {m % 12 === 0 && <span>{asciiNote(m)}</span>}
            </button>
          ))}
          {whites.map((m, i) =>
            m + 1 <= hi && BLACK.has((m + 1) % 12) ? (
              <button key={m + 1} type="button" data-midi={m + 1} className={`np-b${selected.includes(m + 1) ? " is-on" : ""}`} style={{ "--i": i }} onClick={() => press(m + 1)} aria-label={asciiNote(m + 1)} />
            ) : null
          )}
        </div>
      </div>
    </div>
  );
}
