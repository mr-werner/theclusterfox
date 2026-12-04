// The word panel for themes: article, gender color, level, plural, meaning,
// a picture, sentences you'll hear it in, and the other topics it's in.

import { Volume2, X } from "lucide-react";

import { genderClue } from "../model/grammar";
import { ARTICLE, sayWord, sentencesFor, themesOf, wordFacts } from "../model/themes";
import { pictureFor } from "../model/themePictures";
import { speak } from "../model/speech";
import { LevelBadge } from "./ExerciseKit";
import { Picture } from "./ThemePicture";

export function WordHead({ entry, big = false }) {
  const art = entry.noun ? ARTICLE[entry.gender] : null;
  return (
    <span className={`df-tw-head ${big ? "is-big" : ""}`}>
      {art && <span className={`df-art is-${art}`}>{art}</span>} <b>{entry.de}</b>
    </span>
  );
}

export function Sentences({ list }) {
  if (!list.length) return null;
  return (
    <ul className="df-tw-says">
      {list.map(([de, en]) => (
        <li key={de}>
          <button type="button" className="df-say" onClick={() => speak(de)} aria-label={`Listen: ${de}`}>
            <Volume2 size={14} />
          </button>
          <span>
            <b>{de}</b>
            <small>{en}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function ThemeWord({ entry, group, sceneId, onClose, onTheme, showPicture = true }) {
  if (!entry) return null;
  const clue = entry.noun ? genderClue(entry) : null;
  const art = entry.noun ? ARTICLE[entry.gender] : null;
  const pic = showPicture ? pictureFor(entry.id, sceneId) : null;
  const others = themesOf(entry.id);
  return (
    <div className={`df-tw ${art ? `is-${art}` : "is-other"}`} role="dialog" aria-label={entry.de}>
      {onClose && (
        <button type="button" className="df-icon-btn df-tw-x" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
      )}
      <div className="df-tw-top">
        {pic && <Picture pic={pic} label={entry.en} className="is-small" />}
        <div>
          <p className="df-tw-meta">
            <LevelBadge level={entry.level} /> <span>{wordFacts(entry)}</span>
          </p>
          <h3>
            <WordHead entry={entry} big />
            <button type="button" className="df-say" onClick={() => speak(sayWord(entry))} aria-label="Listen">
              <Volume2 size={16} />
            </button>
          </h3>
          <p className="df-tw-en">{entry.en}</p>
        </div>
      </div>
      {clue && (
        <p className={`df-clue ${clue.follows ? "" : "is-exception"}`}>
          {clue.follows ? `Clue: ${clue.rule.label} → ${ARTICLE[clue.rule.gender]} (${clue.rule.share}).` : `Exception: ${clue.rule.label} is usually ${ARTICLE[clue.rule.gender]}.`}
        </p>
      )}
      <Sentences list={sentencesFor(entry, group)} />
      {onTheme && others.length > 0 && (
        <p className="df-tw-also">
          <span>Topics:</span>
          {others.map(t => (
            <button key={t.id} type="button" onClick={() => onTheme(t.id)}>
              {t.icon} {t.en}
            </button>
          ))}
        </p>
      )}
    </div>
  );
}
