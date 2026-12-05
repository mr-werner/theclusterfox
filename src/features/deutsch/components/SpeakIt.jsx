import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Eye, Mic, MicOff, Volume2, X } from "lucide-react";

import { wordMatch } from "../model/answers";
import { canListen, canSpeak, listen, speak } from "../model/speech";
import { dealer, textPool } from "../model/tools";
import { LevelBadge, Shell, Verdict, WordDiff } from "./ExerciseKit";
import { levelsBetween, useAdvance, useItems, useRun } from "../state/exercise";
import { toolItems } from "../model/items";

const PASS = 0.8;

/** How much of target (or one of its alternatives) the transcripts cover. */
function bestMatch(transcripts, item) {
  let best = { share: 0, words: wordMatch("", item.de), target: item.de };
  for (const t of transcripts) {
    for (const target of [item.de, ...(item.alts ?? [])]) {
      const words = wordMatch(t, target);
      const counted = words.filter(w => /[\p{L}\d]/u.test(w.w));
      const share = counted.length ? counted.filter(w => w.ok).length / counted.length : 0;
      if (share > best.share) best = { share, words, target, heard: t };
    }
  }
  return best;
}

/**
 * Speaking: read the German aloud (read) or see the English and say the
 * German (say). The browser's speech recognition checks each word.
 * Without it, the learner says it, hears the model and marks themselves.
 */
export default function SpeakIt({ tool, mode, initialLevel, onAnswer, onExit }) {
  const [level, setLevel] = useState(initialLevel ?? null);
  const { off } = useItems();
  const source = useMemo(() => dealer(textPool(level, off)), [level, off]);
  const items = useMemo(() => toolItems(tool, level), [tool, level]);
  const [item, setItem] = useState(() => source());
  const [heard, setHeard] = useState("");
  const [state, setState] = useState("idle"); // idle | listening
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [reveal, setReveal] = useState(false);
  const [stats, record] = useRun(onAnswer);
  const stop = useRef(null);
  const alts = useRef([]);
  const heardRef = useRef("");
  const supported = canListen();

  const load = useCallback(it => {
    stop.current?.();
    setItem(it);
    setHeard("");
    setState("idle");
    setResult(null);
    setError(null);
    setReveal(false);
    alts.current = [];
  }, []);
  const advance = useCallback(() => load(source()), [load, source]);
  const changeLevel = l => {
    setLevel(l);
    load(dealer(textPool(l, off))());
  };
  useEffect(() => () => stop.current?.(), []);

  useAdvance(advance, { answered: Boolean(result), ok: result?.ok, delay: 700 });

  if (!item) {
    return (
      <Shell title={tool.name} level={level} levels={levelsBetween(tool.min, tool.max)} onLevel={changeLevel} stats={stats} onExit={onExit} items={items} itemsTitle={`Everything in ${tool.name}`}>
        <p className="df-muted">Everything here is turned off. Tick some items in the full list below, then press Next.</p>
        <button type="button" className="df-btn is-primary" onClick={advance}>Next</button>
      </Shell>
    );
  }

  const finish = (ok, match) => {
    setResult({ ok, match });
    record({ key: `speak:${mode}:${item.id}`, item: item.item, kind: "speak", skill: "speak", tool: tool.id, level: item.level, show: { prompt: mode === "say" ? item.en : `Read aloud: ${item.de}`, answer: item.de, say: item.de, picked: match?.heard ?? undefined } }, ok);
  };

  const start = () => {
    setError(null);
    setHeard("");
    alts.current = [];
    heardRef.current = "";
    setState("listening");
    let failed = false;
    stop.current = listen({
      onText: (list, final) => {
        setHeard(list[0]);
        heardRef.current = list[0];
        if (final) alts.current = list;
      },
      onError: err => {
        failed = true;
        setError(err === "not-allowed" || err === "service-not-allowed" ? "The microphone is blocked. Allow it in the browser's site settings and try again." : err === "no-speech" ? "Didn't catch anything. Tap the mic and speak a little louder." : "Listening stopped. Tap the mic to try again.");
      },
      onEnd: () => {
        setState("idle");
        const said = alts.current.length ? alts.current : heardRef.current ? [heardRef.current] : [];
        if (failed && !said.length) return;
        if (!said.length) {
          setError("Didn't catch anything. Tap the mic and try again.");
          return;
        }
        const match = bestMatch(said, item);
        finish(match.share >= PASS, match);
      },
    });
  };

  const showGerman = mode === "read" || reveal || result;

  return (
    <Shell title={tool.name} subtitle={tool.blurb} level={level} levels={levelsBetween(tool.min, tool.max)} onLevel={changeLevel} stats={stats} onExit={onExit} items={items} itemsTitle={`Everything in ${tool.name}`}>
      <div className={`df-card df-q df-speak ${result ? (result.ok ? "is-right" : "is-wrong") : ""}`} key={item.id + stats.n}>
        <div className="df-q-tags">
          <LevelBadge level={item.level} />
          {item.source && <span className="df-cue">{item.source}</span>}
        </div>

        {mode === "say" && <p className="df-prompt is-en">{item.en}</p>}
        {showGerman ? (
          <p className={mode === "read" ? "df-prompt" : "df-answer-line"} lang="de">
            {mode === "say" ? <b>{item.de}</b> : item.de}
            <button type="button" className="df-icon-btn is-inline" onClick={() => speak(item.de)} aria-label="Hear it" disabled={!canSpeak()}>
              <Volume2 size={18} />
            </button>
          </p>
        ) : null}
        {mode === "read" && <p className="df-gloss">{item.en}</p>}

        {!result && (
          <div className="df-mic-row">
            {supported ? (
              <button type="button" className={`df-mic ${state === "listening" ? "is-on" : ""}`} onClick={state === "listening" ? () => stop.current?.() : start}>
                {state === "listening" ? <MicOff size={28} aria-hidden="true" /> : <Mic size={28} aria-hidden="true" />}
                <span>{state === "listening" ? "Listening… tap to stop" : "Tap and speak"}</span>
              </button>
            ) : (
              <div className="df-selfcheck">
                <p className="df-muted">This browser can't listen, so check yourself: say it out loud, then hear the model and be honest.</p>
                <div className="df-row">
                  <button type="button" className="df-btn" onClick={() => { setReveal(true); speak(item.de); }}>
                    <Volume2 size={16} aria-hidden="true" /> Hear the model
                  </button>
                  <button type="button" className="df-btn is-primary" onClick={() => finish(true, null)} disabled={!reveal && mode === "say"}>
                    <Check size={16} aria-hidden="true" /> I said it right
                  </button>
                  <button type="button" className="df-btn is-ghost" onClick={() => finish(false, null)} disabled={!reveal && mode === "say"}>
                    <X size={16} aria-hidden="true" /> Not yet
                  </button>
                </div>
              </div>
            )}
            {mode === "say" && supported && !reveal && (
              <button type="button" className="df-btn is-ghost" onClick={() => setReveal(true)}>
                <Eye size={16} aria-hidden="true" /> Peek at the German
              </button>
            )}
            {heard && <p className="df-heard">Heard: “{heard}”</p>}
            {error && <p className="df-note-line">{error}</p>}
          </div>
        )}

        {result && (
          <Verdict grade={result.ok ? "right" : "wrong"} title={result.ok ? "Gut gesagt!" : result.match ? "Some words didn't come through." : "Keep at it."} say={item.de} onNext={advance}>
            {result.match && (
              <>
                <WordDiff words={result.match.words} />
                <p className="df-muted">
                  Heard: “{result.match.heard ?? heard}” · {Math.round(result.match.share * 100)}% of the words
                </p>
              </>
            )}
            {!result.match && <p lang="de"><b>{item.de}</b></p>}
            {!result.ok && supported && (
              <button type="button" className="df-btn is-ghost" onClick={() => { setResult(null); setHeard(""); }}>
                <Mic size={16} aria-hidden="true" /> Try again
              </button>
            )}
          </Verdict>
        )}
      </div>
    </Shell>
  );
}
