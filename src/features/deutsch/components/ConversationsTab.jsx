import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Beer, BedDouble, Briefcase, Check, Coffee, Croissant, Dumbbell, Eye, House, Landmark, Lightbulb, Mail, MapPin, Mic, PartyPopper, Phone, Pill, Play,
  RotateCcw, Scissors, Shirt, ShoppingCart, Square, Stethoscope, TrainFront, UtensilsCrossed, Volume2, X,
} from "lucide-react";

import { CONVERSATIONS, PLACES, conversationsById, placeById } from "../data/conversations";
import { LEVEL_IDS } from "../model/tools";
import { convoTool } from "../model/plan";
import { canListen, heardShare, listen, speak, speakThen } from "../model/speech";

const ICONS = { Croissant, Coffee, UtensilsCrossed, ShoppingCart, TrainFront, MapPin, Stethoscope, Pill, BedDouble, Shirt, House, Briefcase, Landmark, Mail, Scissors, Dumbbell, PartyPopper, Beer, Phone };
const levelIndex = l => LEVEL_IDS.indexOf(l);

/** How often a conversation has been role-played, from the tool stats. */
const practiced = (data, id) => data.tools?.[convoTool(id)] ?? null;

export default function ConversationsTab({ data, store, today, convoId, placeId, level, onOpen }) {
  const convo = conversationsById.get(convoId);
  if (convo) return <Conversation key={convo.id} convo={convo} data={data} store={store} today={today} onBack={() => onOpen({ place: convo.place })} />;
  return <Places data={data} today={today} placeId={placeId} level={level} onOpen={onOpen} />;
}

function Places({ data, today, placeId, level, onOpen }) {
  const place = placeById.get(placeId);
  const fits = c => !level || c.level === level;
  const list = CONVERSATIONS.filter(c => (!place || c.place === place.id) && fits(c));
  const done = CONVERSATIONS.filter(c => practiced(data, c.id)).length;
  return (
    <div className="df-convos">
      <section className="df-card df-sounds-intro">
        <div>
          <h2>Gespräche: practice the conversations you'll really have</h2>
          <p className="df-muted">
            Pick a place, pick a role, and play it through out loud. The app speaks the other person; you answer from the English, then check yourself. Each one comes with the little things natives say that textbooks skip. {done > 0 && <b>You've practiced {done} of {CONVERSATIONS.length}.</b>}
          </p>
        </div>
      </section>

      <div className="df-chips df-level-chips" role="group" aria-label="Level">
        <button type="button" aria-pressed={!level} onClick={() => onOpen({ place: placeId })}>All levels</button>
        {["A1", "A2", "B1", "B2"].map(l => (
          <button key={l} type="button" aria-pressed={level === l} onClick={() => onOpen({ place: placeId, level: l })}>{l}</button>
        ))}
      </div>

      <div className="df-places" role="group" aria-label="Places">
        <button type="button" className="df-place" aria-pressed={!place} onClick={() => onOpen({ level })}>
          <MapPin size={20} aria-hidden="true" />
          <b>Everywhere</b>
          <small>{CONVERSATIONS.filter(fits).length} conversations</small>
        </button>
        {PLACES.map(p => {
          const Icon = ICONS[p.icon] ?? MapPin;
          const here = CONVERSATIONS.filter(c => c.place === p.id);
          const n = here.filter(fits).length;
          const levels = [...new Set(here.map(c => c.level))].sort((a, b) => levelIndex(a) - levelIndex(b));
          return (
            <button key={p.id} type="button" className="df-place" aria-pressed={place?.id === p.id} onClick={() => onOpen({ place: p.id, level })} disabled={!n}>
              <Icon size={20} aria-hidden="true" />
              <b lang="de">{p.name}</b>
              <small>{p.en} · {levels.join(", ")}</small>
            </button>
          );
        })}
      </div>

      <section className="df-convo-list">
        {list.map(c => {
          const p = placeById.get(c.place);
          const Icon = ICONS[p.icon] ?? MapPin;
          const stat = practiced(data, c.id);
          return (
            <button key={c.id} type="button" className="df-card df-convo-card" onClick={() => onOpen({ convo: c.id })}>
              <span className="df-convo-icon"><Icon size={18} aria-hidden="true" /></span>
              <span className="df-convo-body">
                <b>{c.title}</b>
                <small>
                  <span lang="de">{p.name}</span> · {c.roles.a[1]} and {c.roles.b[1]} · {c.lines.length} lines
                </small>
                <small className="df-convo-first" lang="de">“{c.lines[0][1]}”</small>
              </span>
              <span className="df-convo-meta">
                <span className="df-level-chip">{c.level}</span>
                {stat && <small className="df-convo-done"><Check size={13} aria-hidden="true" /> {stat.d === today ? "today" : `${stat.n} lines`}</small>}
              </span>
            </button>
          );
        })}
        {!list.length && <p className="df-muted">Nothing at this level here yet. Try another level.</p>}
      </section>
    </div>
  );
}

function Conversation({ convo, data, store, today, onBack }) {
  const place = placeById.get(convo.place);
  const Icon = ICONS[place.icon] ?? MapPin;
  const [mode, setMode] = useState("read");
  const [me, setMe] = useState("a");
  const [showEn, setShowEn] = useState(true);
  const [slow, setSlow] = useState(false);
  const rate = slow ? 0.78 : 0.95;
  const stat = practiced(data, convo.id);
  const other = me === "a" ? "b" : "a";

  return (
    <div className="df-convo">
      <button type="button" className="df-link df-back" onClick={onBack}>
        <ArrowLeft size={16} aria-hidden="true" /> All conversations
      </button>
      <section className="df-card df-convo-head">
        <span className="df-convo-icon is-big"><Icon size={24} aria-hidden="true" /></span>
        <div>
          <p className="df-eyebrow" lang="de">{place.name} · {place.en}</p>
          <h2>{convo.title}</h2>
          <p className="df-muted">
            {convo.roles.a[0]} ({convo.roles.a[1]}) and {convo.roles.b[0]} ({convo.roles.b[1]}) · {convo.level}
            {stat ? ` · practiced, ${Math.round((stat.ok / Math.max(1, stat.n)) * 100)}% of lines said right` : ""}
          </p>
        </div>
      </section>

      <div className="df-row df-convo-controls">
        <div className="df-chips is-tabs" role="tablist" aria-label="Mode">
          <button type="button" role="tab" aria-selected={mode === "read"} aria-pressed={mode === "read"} onClick={() => setMode("read")}>
            Read and listen
          </button>
          <button type="button" role="tab" aria-selected={mode === "play"} aria-pressed={mode === "play"} onClick={() => setMode("play")}>
            Role-play
          </button>
        </div>
        <div className="df-chips" role="group" aria-label="Your role">
          <span className="df-muted">I'm</span>
          {["a", "b"].map(r => (
            <button key={r} type="button" aria-pressed={me === r} onClick={() => setMe(r)} lang="de">
              {convo.roles[r][0]}
            </button>
          ))}
        </div>
        <div className="df-chips" role="group" aria-label="Options">
          <button type="button" aria-pressed={showEn} onClick={() => setShowEn(!showEn)}>English</button>
          <button type="button" aria-pressed={slow} onClick={() => setSlow(!slow)}>Slow voice</button>
        </div>
      </div>

      {mode === "read" ? (
        <ReadThrough convo={convo} me={me} showEn={showEn} rate={rate} />
      ) : (
        <RolePlay key={`${me}`} convo={convo} me={me} other={other} showEn={showEn} rate={rate} onAnswer={ok => store.answer({ skill: "speak", kind: "convo", tool: convoTool(convo.id) }, ok, today)} />
      )}

      {convo.tips?.length > 0 && (
        <section className="df-card df-convo-tips">
          <h3><Lightbulb size={16} aria-hidden="true" /> How natives say it</h3>
          <ul>
            {convo.tips.map(t => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Bubble({ convo, line, me, showEn, rate, playing, onSay, children }) {
  const [role, de, en] = line;
  return (
    <li className={`df-bubble ${role === me ? "is-me" : ""} ${playing ? "is-playing" : ""}`}>
      <small className="df-bubble-who" lang="de">{convo.roles[role][0]}</small>
      <button type="button" className="df-bubble-text" onClick={() => (onSay ? onSay() : speak(de, rate))} title="Listen" lang="de">
        {de} <Volume2 size={14} aria-hidden="true" />
      </button>
      {showEn && <small className="df-bubble-en">{en}</small>}
      {children}
    </li>
  );
}

function ReadThrough({ convo, me, showEn, rate }) {
  const [at, setAt] = useState(-1);
  const stop = useRef(null);
  useEffect(() => () => stop.current?.(), []);
  // Called from the tap itself, so phones allow the sound.
  const playFrom = i => {
    stop.current?.();
    if (i >= convo.lines.length) {
      setAt(-1);
      return;
    }
    setAt(i);
    stop.current = speakThen(convo.lines[i][1], () => playFrom(i + 1), rate);
  };
  const halt = () => {
    stop.current?.();
    setAt(-1);
  };
  return (
    <section className="df-card">
      <div className="df-row">
        {at < 0 ? (
          <button type="button" className="df-btn is-primary" onClick={() => playFrom(0)}>
            <Play size={16} aria-hidden="true" /> Play the whole conversation
          </button>
        ) : (
          <button type="button" className="df-btn" onClick={halt}>
            <Square size={14} aria-hidden="true" /> Stop
          </button>
        )}
        <small className="df-muted">Tap any line to hear it. Then shadow it: pause after each line and say it with the same rhythm.</small>
      </div>
      <ol className="df-bubbles">
        {convo.lines.map((line, i) => (
          <Bubble
            key={i}
            convo={convo}
            line={line}
            me={me}
            showEn={showEn}
            rate={rate}
            playing={i === at}
            onSay={() => {
              halt();
              speak(line[1], rate);
            }}
          />
        ))}
      </ol>
    </section>
  );
}

function RolePlay({ convo, me, other, showEn, rate, onAnswer }) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [results, setResults] = useState({});
  const [revealed, setRevealed] = useState(false);
  const [hint, setHint] = useState(false);
  const [heard, setHeard] = useState(null);
  const [listening, setListening] = useState(false);
  const [talking, setTalking] = useState(false);
  const stopSpeak = useRef(null);
  const stopListen = useRef(null);
  const endRef = useRef(null);
  const lines = convo.lines;
  const done = i >= lines.length;
  const line = lines[i];
  const mine = line?.[0] === me;

  useEffect(() => () => {
    stopSpeak.current?.();
    stopListen.current?.();
  }, []);

  useEffect(() => {
    if (started) endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [i, revealed, started]);

  // Moves to line n. The other person's lines are spoken straight away,
  // from the tap that got us here (phones only play sound started by a
  // tap), and move on by themselves when the voice finishes.
  const goTo = n => {
    stopSpeak.current?.();
    setI(n);
    setRevealed(false);
    setHint(false);
    setHeard(null);
    const next = lines[n];
    if (!next || next[0] === me) {
      setTalking(false);
      return;
    }
    setTalking(true);
    stopSpeak.current = speakThen(next[1], () => goTo(n + 1), rate);
  };
  const start = () => {
    setStarted(true);
    setResults({});
    goTo(0);
  };
  const say = text => {
    stopSpeak.current?.();
    setTalking(false);
    speak(text, rate);
  };

  const grade = ok => {
    onAnswer(ok);
    setResults(r => ({ ...r, [i]: ok }));
    goTo(i + 1);
  };
  const reveal = () => {
    setRevealed(true);
    say(line[1]);
  };
  const record = () => {
    if (listening) {
      stopListen.current?.();
      return;
    }
    stopSpeak.current?.();
    setHeard(null);
    setListening(true);
    let last = [];
    stopListen.current = listen({
      onText: alts => {
        last = alts;
        setHeard({ text: alts[0], share: heardShare(alts, line[1]) });
      },
      onEnd: () => {
        setListening(false);
        if (last.length) setRevealed(true);
      },
      onError: () => setListening(false),
    });
  };

  const mineCount = lines.filter(l => l[0] === me).length;
  const right = Object.values(results).filter(Boolean).length;
  const firstWords = line ? line[1].split(" ").slice(0, 2).join(" ") + " …" : "";

  return (
    <section className="df-card">
      <p className="df-muted">
        You're <b lang="de">{convo.roles[me][0]}</b> ({convo.roles[me][1]}). The app plays <span lang="de">{convo.roles[other][0]}</span>. When it's your turn, say your line out loud, then check it. Tap any line to hear it again.
      </p>
      {!started ? (
        <button type="button" className="df-btn is-primary df-convo-start" onClick={start}>
          <Play size={16} aria-hidden="true" /> Start the conversation
        </button>
      ) : (
        <ol className="df-bubbles">
          {lines.slice(0, Math.min(i, lines.length)).map((l, k) => (
            <Bubble key={k} convo={convo} line={l} me={me} showEn={showEn} rate={rate} onSay={() => say(l[1])}>
              {l[0] === me && results[k] !== undefined && (
                <small className={`df-bubble-mark ${results[k] ? "is-ok" : "is-miss"}`}>{results[k] ? <Check size={12} /> : <X size={12} />}</small>
              )}
            </Bubble>
          ))}
          {!done && !mine && (
            <Bubble convo={convo} line={line} me={me} showEn={showEn} rate={rate} playing={talking} onSay={() => goTo(i)}>
              <div className="df-row df-turn-actions">
                <button type="button" className="df-btn is-small is-ghost" onClick={() => goTo(i + 1)}>
                  Next <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </Bubble>
          )}
          {!done && mine && (
            <li className="df-bubble is-me is-turn">
              <small className="df-bubble-who">Your turn: say this in German</small>
              <span className="df-bubble-prompt">{line[2]}</span>
              {hint && !revealed && <span className="df-bubble-hint" lang="de">{firstWords}</span>}
              {heard && (
                <small className="df-bubble-heard">
                  Heard: “{heard.text}” {heard.share > 0 && `· ${Math.round(heard.share * 100)}% of the words`}
                </small>
              )}
              {revealed && (
                <button type="button" className="df-bubble-text" onClick={() => say(line[1])} lang="de">
                  {line[1]} <Volume2 size={14} aria-hidden="true" />
                </button>
              )}
              <div className="df-row df-turn-actions">
                {canListen() && (
                  <button type="button" className={`df-btn ${listening ? "is-recording" : "is-primary"}`} onClick={record}>
                    <Mic size={16} aria-hidden="true" /> {listening ? "Stop" : heard ? "Say it again" : "Say it"}
                  </button>
                )}
                {!revealed && !hint && (
                  <button type="button" className="df-btn is-ghost" onClick={() => setHint(true)}>
                    Hint
                  </button>
                )}
                {!revealed ? (
                  <button type="button" className="df-btn" onClick={reveal}>
                    <Eye size={16} aria-hidden="true" /> Show the German
                  </button>
                ) : (
                  <>
                    <button type="button" className="df-btn is-ok" onClick={() => grade(true)}>
                      <Check size={16} aria-hidden="true" /> I said it
                    </button>
                    <button type="button" className="df-btn is-ghost" onClick={() => grade(false)}>
                      <X size={16} aria-hidden="true" /> Not yet
                    </button>
                  </>
                )}
              </div>
            </li>
          )}
        </ol>
      )}
      <div ref={endRef} />
      {started && done && (
        <div className="df-convo-done-box">
          <h3>Geschafft! {right} of {mineCount} lines on your own.</h3>
          <p className="df-muted">{right === mineCount ? "Try it at normal speed without the English next, or switch roles." : "Play it again: the second run is where it sticks."}</p>
          <button type="button" className="df-btn is-primary" onClick={start}>
            <RotateCcw size={16} aria-hidden="true" /> Again
          </button>
        </div>
      )}
    </section>
  );
}
