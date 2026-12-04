// Picture flashcards for a theme: see the picture, say the word (with its
// article), tap to turn the card over, then mark it known or again.

import { useMemo, useState } from "react";
import { Check, Lightbulb, RotateCcw, Shuffle, Volume2 } from "lucide-react";

import { speak } from "../model/speech";
import { sayWord, sentencesFor, wordFacts } from "../model/themes";
import { groupPictures } from "../model/themePictures";
import { LevelBadge } from "./ExerciseKit";
import { Picture } from "./ThemePicture";
import { Sentences, WordHead } from "./ThemeWord";

const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** The cards for a list of { entry, group }: each with its best picture. */
function makeCards(items, picturesOnly) {
  const byGroup = new Map();
  for (const { entry, group } of items) {
    if (!byGroup.has(group)) byGroup.set(group, []);
    byGroup.get(group).push(entry);
  }
  const pics = new Map();
  for (const [group, entries] of byGroup) for (const [id, pic] of groupPictures(group, entries)) if (!pics.has(id)) pics.set(id, pic);
  const cards = items.map(({ entry, group }) => ({ entry, group, pic: pics.get(entry.id) ?? null }));
  return picturesOnly ? cards.filter(c => c.pic) : cards;
}

export default function ThemeCards({ items, speakOn, onAnswer, title }) {
  const pictured = useMemo(() => makeCards(items, true).length, [items]);
  const [picturesOnly, setPicturesOnly] = useState(pictured >= 4);
  const [deck, setDeck] = useState(() => shuffle(makeCards(items, pictured >= 4)));
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [hint, setHint] = useState(false);
  const [tally, setTally] = useState({ known: 0, again: 0 });

  const restart = (only = picturesOnly) => {
    setDeck(shuffle(makeCards(items, only)));
    setI(0);
    setFlipped(false);
    setHint(false);
    setTally({ known: 0, again: 0 });
  };

  const card = deck[i];
  const done = i >= deck.length;

  const flip = () => {
    if (flipped) return;
    setFlipped(true);
    if (speakOn) speak(sayWord(card.entry));
  };

  const mark = known => {
    onAnswer?.(card.entry, known);
    setTally(t => ({ known: t.known + (known ? 1 : 0), again: t.again + (known ? 0 : 1) }));
    // "Again" puts the card back a few places on.
    if (!known) {
      const next = [...deck];
      const at = Math.min(next.length, i + 4);
      next.splice(at, 0, card);
      setDeck(next);
    }
    setI(i + 1);
    setFlipped(false);
    setHint(false);
  };

  return (
    <section className="df-cards">
      <header className="df-cards-head">
        <p className="df-eyebrow">Bildkarten · {title}</p>
        <div className="df-row">
          {pictured > 0 && pictured < items.length && (
            <button
              type="button"
              className="df-btn is-small"
              aria-pressed={picturesOnly}
              onClick={() => {
                setPicturesOnly(!picturesOnly);
                restart(!picturesOnly);
              }}
            >
              {picturesOnly ? `Pictures only (${pictured})` : `All words (${items.length})`}
            </button>
          )}
          <button type="button" className="df-btn is-small" onClick={() => restart()}>
            <Shuffle size={15} /> Shuffle
          </button>
        </div>
      </header>

      {done ? (
        <div className="df-card df-cards-done">
          <h3>Durch! Deck finished.</h3>
          <p className="df-muted">
            {tally.known} known · {tally.again} to see again
          </p>
          <button type="button" className="df-btn is-primary" onClick={() => restart()}>
            <RotateCcw size={16} /> Go again
          </button>
        </div>
      ) : (
        <>
          <div className="df-cards-progress" aria-hidden="true">
            <i style={{ width: `${(i / deck.length) * 100}%` }} />
          </div>
          <p className="df-muted df-small">
            Card {i + 1} of {deck.length} · {tally.known} known
          </p>
          <div
            className={`df-flash ${flipped ? "is-open" : ""}`}
            role="button"
            tabIndex={0}
            aria-label={flipped ? sayWord(card.entry) : "Tap to reveal the word"}
            onClick={flip}
            onKeyDown={e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip())}
          >
            <div className="df-flash-front">
              {card.pic ? (
                <Picture pic={card.pic} label="What is this in German?" className="is-big" />
              ) : (
                <p className="df-flash-cue">{card.entry.en}</p>
              )}
              {!flipped && (
                <p className="df-flash-tap">
                  {card.pic ? "What's this in German? Say it with der, die or das, then tap." : "Say it in German, then tap."}
                </p>
              )}
            </div>
            {flipped && (
              <div className={`df-flash-back ${card.entry.noun ? "" : "is-other"}`}>
                <p className="df-tw-meta">
                  <LevelBadge level={card.entry.level} /> <span>{wordFacts(card.entry)}</span>
                </p>
                <p className="df-flash-word">
                  <WordHead entry={card.entry} big />
                  <button
                    type="button"
                    className="df-say"
                    onClick={e => {
                      e.stopPropagation();
                      speak(sayWord(card.entry));
                    }}
                    aria-label="Listen"
                  >
                    <Volume2 size={16} />
                  </button>
                </p>
                <p className="df-tw-en">{card.entry.en}</p>
                <Sentences list={sentencesFor(card.entry, card.group).slice(0, 2)} />
              </div>
            )}
          </div>
          {flipped ? (
            <div className="df-flash-actions">
              <button type="button" className="df-btn is-again" onClick={() => mark(false)}>
                <RotateCcw size={16} /> Nochmal
              </button>
              <button type="button" className="df-btn is-primary" onClick={() => mark(true)}>
                <Check size={16} /> Gewusst
              </button>
            </div>
          ) : (
            <div className="df-flash-actions">
              {card.pic && (
                <button type="button" className="df-btn" onClick={() => setHint(true)} disabled={hint}>
                  <Lightbulb size={16} /> {hint ? card.entry.en : "Hint"}
                </button>
              )}
              <button type="button" className="df-btn is-primary" onClick={flip}>
                Show the word
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
