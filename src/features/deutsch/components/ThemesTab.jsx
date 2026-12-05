// Themen: learn words by topic. Pick a theme, then a group (a room, the
// days of the week…), and see its words, tap through its picture, or run
// picture flashcards.

import { useState } from "react";
import { ArrowLeft, Image, Layers, List, Play, Volume2 } from "lucide-react";

import { LEVELS } from "../data/nouns";
import { themes, themeById, themeEntries, groupEntries, ARTICLE, sayWord } from "../model/themes";
import { groupPictures } from "../model/themePictures";
import { KNOWN } from "../model/progress";
import { speak } from "../model/speech";
import { LevelBadge } from "./ExerciseKit";
import ThemeWord, { Sentences } from "./ThemeWord";
import ThemeScene from "./ThemeScene";
import ThemeCards from "./ThemeCards";
import ItemPicker from "./ItemPicker";
import { entryItems, isOn, wordItemId } from "../model/items";
import { useItems } from "../state/exercise";

const VIEWS = [
  { id: "words", name: "Wörter", en: "Words", icon: List },
  { id: "bild", name: "Bild", en: "Picture", icon: Image },
  { id: "karten", name: "Bildkarten", en: "Flashcards", icon: Layers },
];

function knownShare(entries, words) {
  const nouns = entries.filter(e => e.noun);
  if (!nouns.length) return null;
  return nouns.filter(e => (words[e.id]?.s ?? 0) >= KNOWN).length / nouns.length;
}

function ThemeGrid({ data, onOpen }) {
  return (
    <div className="df-themes">
      <section className="df-card df-themes-intro">
        <h2>Themen</h2>
        <p className="df-muted">
          Learn words a topic at a time: each comes with its gender, its level, sentences you'll actually hear, a picture to tap through, and picture flashcards.
        </p>
      </section>
      <ul className="df-theme-grid">
        {themes.map(t => {
          const entries = themeEntries(t);
          const share = knownShare(entries, data.words);
          const levels = LEVELS.filter(l => entries.some(e => e.level === l));
          return (
            <li key={t.id}>
              <button type="button" onClick={() => onOpen({ theme: t.id })}>
                <span className="df-theme-icon" aria-hidden="true">
                  {t.icon}
                </span>
                <span className="df-theme-body">
                  <b>{t.de}</b>
                  <small>{t.en}</small>
                  <small className="df-theme-groups">{t.groups.map(g => g.de).join(" · ")}</small>
                </span>
                <span className="df-theme-meta">
                  <span>{entries.length} words</span>
                  <span>
                    {levels[0]}
                    {levels.length > 1 ? `–${levels[levels.length - 1]}` : ""}
                  </span>
                  {share !== null && (
                    <span className="df-theme-known" title={`${Math.round(share * 100)}% of the nouns known`}>
                      <i style={{ width: `${Math.round(share * 100)}%` }} />
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function WordRow({ entry, pic, words, open, onOpen }) {
  const art = entry.noun ? ARTICLE[entry.gender] : null;
  const s = entry.noun ? words[entry.id]?.s ?? 0 : null;
  return (
    <li className={art ? `is-${art}` : "is-other"}>
      <button type="button" onClick={() => onOpen(entry.id)} aria-pressed={open}>
        <span className="df-tr-pic" aria-hidden="true">
          {pic?.kind === "emoji" ? pic.emoji : pic ? "📍" : ""}
        </span>
        <span className="df-tr-word">
          <span>
            {art && <span className={`df-art is-${art}`}>{art}</span>} <b>{entry.de}</b>
            {entry.noun && entry.plural && entry.gender !== "pl" && <small className="df-tr-pl"> · die {entry.plural}</small>}
          </span>
          <small>{entry.en}</small>
        </span>
        <span className="df-tr-side">
          <LevelBadge level={entry.level} />
          {s !== null && (
            <span className="df-dots" aria-label={`Strength ${s} of 5`}>
              {[1, 2, 3, 4, 5].map(i => (
                <i key={i} className={i <= s ? "is-on" : ""} />
              ))}
            </span>
          )}
        </span>
      </button>
      <button type="button" className="df-say" onClick={() => speak(sayWord(entry))} aria-label={`Listen: ${sayWord(entry)}`}>
        <Volume2 size={14} />
      </button>
    </li>
  );
}

function GroupWords({ group, level, words, onTheme, onPractice, theme }) {
  const [open, setOpen] = useState(null);
  const entries = groupEntries(group).filter(e => !level || e.level === level);
  const nouns = entries.filter(e => e.noun);
  const others = entries.filter(e => !e.noun);
  const openEntry = entries.find(e => e.id === open);
  const pics = groupPictures(group, groupEntries(group));
  return (
    <section className="df-tgroup">
      <header className="df-tgroup-head">
        <div>
          <h3>{group.de}</h3>
          <p className="df-muted df-small">
            {group.en} · {entries.length} words
          </p>
        </div>
        {nouns.some(e => e.gender !== "pl") && (
          <button type="button" className="df-btn is-small" onClick={() => onPractice({ kind: "gender", ids: nouns.filter(n => n.gender !== "pl").map(n => n.id) }, `der, die, das: ${theme.en}, ${group.en}`)}>
            <Play size={15} /> Gender drill
          </button>
        )}
      </header>
      {openEntry && <ThemeWord entry={openEntry} group={group} sceneId={group.scene} onClose={() => setOpen(null)} onTheme={onTheme} />}
      {nouns.length > 0 && (
        <ul className="df-trows">
          {nouns.map(e => (
            <WordRow key={e.id} entry={e} pic={pics.get(e.id)} words={words} open={open === e.id} onOpen={id => setOpen(open === id ? null : id)} />
          ))}
        </ul>
      )}
      {others.length > 0 && (
        <>
          <h4 className="df-tgroup-sub">Verbs, adjectives and phrases</h4>
          <ul className="df-trows">
            {others.map(e => (
              <WordRow key={e.id} entry={e} pic={pics.get(e.id)} words={words} open={open === e.id} onOpen={id => setOpen(open === id ? null : id)} />
            ))}
          </ul>
        </>
      )}
      {entries.length === 0 && <p className="df-muted">No {level} words in this group.</p>}
      {group.say.length > 0 && (
        <>
          <h4 className="df-tgroup-sub">Sätze, die du oft hörst · sentences you'll often hear</h4>
          <Sentences list={group.say} />
        </>
      )}
    </section>
  );
}

export default function ThemesTab({ data, store, today, themeId, groupId, view, onOpen, onPractice }) {
  const theme = themeById.get(themeId);
  const [level, setLevel] = useState(null);
  const { off } = useItems();
  const speakOn = data.prefs.speak;

  const group = theme ? (groupId === "all" ? null : theme.groups.find(g => g.id === groupId) ?? theme.groups[0]) : null;
  const groupsShown = theme ? (group ? [group] : theme.groups) : [];
  const v = VIEWS.some(x => x.id === view) ? view : "words";
  const scened = group ? group.scene : null;

  const cardItems = (() => {
    const seen = new Set();
    const out = [];
    for (const g of groupsShown) {
      for (const entry of groupEntries(g)) {
        if (seen.has(entry.id) || (level && entry.level !== level)) continue;
        seen.add(entry.id);
        out.push({ entry, group: g });
      }
    }
    return out;
  })();

  if (!theme) return <ThemeGrid data={data} onOpen={onOpen} />;

  const answer = (entry, known) => {
    store.answer(
      {
        key: `card:${entry.id}`,
        item: wordItemId(entry),
        kind: "card",
        skill: "card",
        nounId: entry.noun ? entry.id : undefined,
        tool: `cards:${theme.id}`,
        prompt: entry.en,
        answer: sayWord(entry),
        say: sayWord(entry),
        gloss: theme.en,
        level: entry.level,
      },
      known,
      today,
    );
  };
  const onCards = cardItems.filter(c => isOn(off, wordItemId(c.entry)));
  const items = entryItems(cardItems.map(c => c.entry));
  const go = next => onOpen({ theme: theme.id, group: group ? group.id : "all", view: v, ...next });
  const openTheme = id => onOpen({ theme: id });

  return (
    <div className="df-themes">
      <section className="df-card df-theme-head">
        <button type="button" className="df-link df-back-link" onClick={() => onOpen({})}>
          <ArrowLeft size={15} /> All topics
        </button>
        <div className="df-theme-title">
          <span className="df-theme-icon" aria-hidden="true">
            {theme.icon}
          </span>
          <div>
            <h2>{theme.de}</h2>
            <p className="df-muted">
              {theme.en} · {theme.blurb}
            </p>
          </div>
        </div>
        {theme.tip && <p className="df-theme-tip">{theme.tip}</p>}
        <div className="df-chips df-theme-groups-chips" role="group" aria-label="Group">
          {theme.groups.map(g => (
            <button key={g.id} type="button" aria-pressed={group?.id === g.id} onClick={() => go({ group: g.id, view: v === "bild" && !g.scene ? "words" : v })}>
              {g.de}
            </button>
          ))}
          {theme.groups.length > 1 && (
            <button type="button" aria-pressed={!group} onClick={() => go({ group: "all", view: v === "bild" ? "words" : v })}>
              Alle · all
            </button>
          )}
        </div>
        <div className="df-theme-views" role="tablist" aria-label="View">
          {VIEWS.map(x => {
            const off = x.id === "bild" && !scened;
            return (
              <button key={x.id} type="button" role="tab" aria-selected={v === x.id} disabled={off} title={off ? "This group has no picture" : x.en} onClick={() => go({ view: x.id })}>
                <x.icon size={16} aria-hidden="true" /> {x.name} <small>{x.en}</small>
              </button>
            );
          })}
        </div>
        {v !== "bild" && (
          <div className="df-chips df-level-chips" role="group" aria-label="Level">
            <button type="button" aria-pressed={!level} onClick={() => setLevel(null)}>
              All levels
            </button>
            {LEVELS.filter(l => groupsShown.some(g => groupEntries(g).some(e => e.level === l))).map(l => (
              <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>
                {l}
              </button>
            ))}
          </div>
        )}
      </section>

      {v !== "bild" && <ItemPicker items={items} title={`Words in ${group ? group.de : theme.de}${level ? ` (${level})` : ""}`} noun="words" />}
      {v === "words" && groupsShown.map(g => <GroupWords key={g.id} group={g} theme={theme} level={level} words={data.words} onTheme={openTheme} onPractice={onPractice} />)}
      {v === "bild" && scened && (
        <section className="df-card df-scene-card">
          <h3>
            {group.de} <small className="df-muted">{group.en}</small>
          </h3>
          <ThemeScene key={group.scene} sceneId={group.scene} group={group} speakOn={speakOn} onTheme={openTheme} />
        </section>
      )}
      {v === "karten" &&
        (onCards.length ? (
          <ThemeCards key={`${theme.id}:${group?.id ?? "all"}:${level ?? ""}:${onCards.length}`} items={onCards} speakOn={speakOn} onAnswer={answer} title={group ? `${theme.de}: ${group.de}` : theme.de} />
        ) : (
          <p className="df-muted">{cardItems.length ? "Every word here is turned off. Tick some in the list above." : "No words at this level here."}</p>
        ))}
    </div>
  );
}
