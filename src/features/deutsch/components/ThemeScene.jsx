// A tap-the-picture scene: tap anything to see its word, show all the
// names at once, or play "Wo ist …?" and find the word that's asked for.

import { useMemo, useState } from "react";
import { Eye, EyeOff, Search, Shuffle } from "lucide-react";

import { SCENES, sceneSpots } from "../data/scenes";
import { PICTURES } from "../data/pictures";
import { entryById, ARTICLE, sayWord } from "../model/themes";
import { speak } from "../model/speech";
import { AutoShelves, SceneArt } from "./SceneArt";
import ThemeWord from "./ThemeWord";

const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function Label({ spot, entry }) {
  const art = entry.noun ? ARTICLE[entry.gender] : null;
  const text = entry.noun ? `${art} ${entry.de}` : entry.de;
  const y = spot.size ? spot.y + spot.size * 0.55 + 14 : spot.y + 28;
  const w = Math.max(44, text.length * 7.8 + 14);
  return (
    <g className={`df-scene-label ${art ? `is-${art}` : ""}`} pointerEvents="none">
      <rect x={spot.x - w / 2} y={y - 14} width={w} height="24" rx="12" />
      <text x={spot.x} y={y + 3} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

export default function ThemeScene({ sceneId, group, speakOn, onAnswer, onTheme }) {
  const scene = SCENES[sceneId];
  const spots = useMemo(
    () =>
      sceneSpots(scene)
        .map(s => ({ ...s, entry: entryById(s.id), emoji: s.size || scene.auto ? s.emoji ?? PICTURES[s.id] ?? null : null }))
        .filter(s => s.entry && (s.size === 0 || s.emoji)),
    [scene],
  );
  const [picked, setPicked] = useState(null);
  const [labels, setLabels] = useState(false);
  const [find, setFind] = useState(null); // { order, i, misses, wrongId, done }

  if (!scene) return null;
  const target = find && !find.done ? spots.find(s => s.id === find.order[find.i]) : null;

  const tap = spot => {
    if (find && !find.done) {
      if (spot.id === target.id) {
        if (speakOn) speak(sayWord(spot.entry));
        onAnswer?.(spot.entry, !find.missed);
        const i = find.i + 1;
        setFind({ ...find, i, missed: false, wrongId: null, right: find.right + (find.missed ? 0 : 1), done: i >= find.order.length, flash: spot.id });
      } else {
        setFind({ ...find, missed: true, wrongId: spot.id });
      }
      return;
    }
    setPicked(spot.id);
    if (speakOn) speak(sayWord(spot.entry));
  };

  const startFind = () => {
    setPicked(null);
    setLabels(false);
    setFind({ order: shuffle(spots.map(s => s.id)), i: 0, right: 0, missed: false, wrongId: null, done: false });
  };

  const pickedSpot = spots.find(s => s.id === picked);

  return (
    <div className="df-scene-wrap">
      <div className="df-scene-bar">
        {find ? (
          find.done ? (
            <p className="df-scene-prompt is-done">
              Fertig! {find.right} of {find.order.length} on the first try.
            </p>
          ) : (
            <p className="df-scene-prompt" aria-live="polite">
              <span>Wo ist …?</span> <b className={target.entry.noun ? `df-art is-${ARTICLE[target.entry.gender]}` : ""}>{sayWord(target.entry)}</b>
              <small>
                {find.i + 1}/{find.order.length}
                {find.missed ? " · not that one, try again" : ""}
              </small>
            </p>
          )
        ) : (
          <p className="df-muted df-small">Tap anything in the picture to see its word.</p>
        )}
        <div className="df-row">
          {!find && (
            <button type="button" className="df-btn is-small" onClick={() => setLabels(l => !l)} aria-pressed={labels}>
              {labels ? <EyeOff size={15} /> : <Eye size={15} />} {labels ? "Hide names" : "Show names"}
            </button>
          )}
          {find ? (
            <>
              <button type="button" className="df-btn is-small" onClick={startFind}>
                <Shuffle size={15} /> Again
              </button>
              <button type="button" className="df-btn is-small" onClick={() => setFind(null)}>
                Explore
              </button>
            </>
          ) : (
            <button type="button" className="df-btn is-small is-primary" onClick={startFind}>
              <Search size={15} /> Wo ist …? game
            </button>
          )}
        </div>
      </div>

      <div className={`df-scene-layout ${pickedSpot ? "has-word" : ""}`}>
        <svg className={`df-scene ${find ? "is-finding" : ""}`} viewBox="0 0 800 500" role="group" aria-label="Picture: tap a thing to see its German word">
          <SceneArt id={sceneId} scene={scene} />
          {scene.auto && <AutoShelves spots={spots} backdrop={scene.backdrop} />}
          {spots.map(s => {
            const isPicked = picked === s.id && !find;
            const wrong = find?.wrongId === s.id;
            const art = s.entry.noun ? ARTICLE[s.entry.gender] : "other";
            return (
              <g
                key={s.id}
                className={`df-spot ${s.size ? "is-emoji" : "is-pin"} is-${art} ${isPicked ? "is-picked" : ""} ${wrong ? "is-wrong" : ""}`}
                role="button"
                tabIndex={0}
                aria-label={find ? "Pick this" : sayWord(s.entry)}
                onClick={() => tap(s)}
                onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tap(s))}
              >
                {s.size ? (
                  <>
                    <circle cx={s.x} cy={s.y} r={s.size * 0.62} className="df-spot-hit" />
                    <text x={s.x} y={s.y} fontSize={s.size} textAnchor="middle" dominantBaseline="central">
                      {s.emoji}
                    </text>
                  </>
                ) : (
                  <>
                    <circle cx={s.x} cy={s.y} r="26" className="df-spot-hit" />
                    <circle cx={s.x} cy={s.y} r="11" className="df-pin-halo" />
                    <circle cx={s.x} cy={s.y} r="7" className="df-pin" />
                  </>
                )}
                {isPicked && <circle cx={s.x} cy={s.y} r={s.size ? s.size * 0.62 : 18} className="df-spot-ring" />}
              </g>
            );
          })}
          {labels && !find && spots.map(s => <Label key={s.id} spot={s} entry={s.entry} />)}
        </svg>
        {pickedSpot && !find && (
          <ThemeWord entry={pickedSpot.entry} group={group} sceneId={sceneId} showPicture={false} onClose={() => setPicked(null)} onTheme={onTheme} />
        )}
      </div>
    </div>
  );
}
