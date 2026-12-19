import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Send } from "lucide-react";

import Avatar from "../../impostor/components/Avatar.jsx";
import { sfx } from "../../impostor/components/fx.js";
import { LIMITS, TIMING } from "../model/config.js";
import { Faces, PlayerChip, RoundTag, Timer } from "./bits.jsx";
import { colorHex, pts } from "./util.js";

const answerTotal = (room) => (room.round.kind === "finale" && room.settings.answerSec ? Math.min(room.settings.answerSec, TIMING.finaleAnswerSec) : room.settings.answerSec);

function Head({ game, room, total, label, children }) {
  return (
    <div className="wit-head">
      <div className="wit-head-text">
        <RoundTag round={room.round} />
        {children}
      </div>
      <Timer endsAt={room.endsAt} total={total} serverNow={game.serverNow} paused={room.paused} pausedLeft={room.pausedLeft} label={label} />
    </div>
  );
}

// ---------------------------------------------------------------- intro

export function Intro({ room }) {
  useEffect(() => {
    sfx.deal();
  }, []);
  const r = room.round;
  return (
    <div className="wit-intro wit-enter">
      <div className="wit-curtain" aria-hidden="true" />
      <span className="wit-intro-kicker">{r.kind === "finale" ? "The finale" : `Round ${r.n}`}</span>
      <h2 className="wit-intro-mult">×{r.mult} points</h2>
      <p className="wit-muted">
        {r.kind === "finale"
          ? "Everyone gets the same prompt. Then everyone votes for their favorite answer."
          : r.playing
            ? "You'll get two prompts. Someone else got each one too. Be funnier."
            : "You joined mid-game: you'll vote this round and get prompts next round."}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- answer

export function Answer({ game, room }) {
  const r = room.round;
  const mine = r.mine ?? [];
  const firstOpen = mine.find((m) => !m.answer)?.i ?? null;
  const [editing, setEditing] = useState(null);
  const open = editing ?? firstOpen;
  const doneCount = mine.filter((m) => m.answer).length;
  return (
    <div className="wit-stack wit-enter">
      <Head game={game} room={room} total={answerTotal(room)} label="answer">
        <span className="wit-muted">
          {r.playing ? `${doneCount} of ${mine.length} answered` : "Watching this round"}
        </span>
      </Head>
      {!r.playing && (
        <div className="wit-card wit-center">
          <p>
            <b>You joined mid-game.</b>
          </p>
          <p className="wit-muted">The others are writing. You'll vote on every matchup, and get prompts next round.</p>
        </div>
      )}
      {mine.map((m, k) =>
        m.i === open ? (
          <AnswerCard key={m.i} game={game} m={m} n={k + 1} of={mine.length} onSent={() => setEditing(null)} />
        ) : (
          <div key={m.i} className={`wit-card wit-prompt-mini ${m.answer ? "is-done" : ""}`}>
            <span className="wit-label">
              {m.answer ? <Check size={14} /> : null} Prompt {k + 1}
            </span>
            <p className="wit-prompt-small">{m.text}</p>
            {m.answer ? (
              <div className="wit-row-between">
                <p className="wit-my-answer">“{m.answer}”</p>
                <button className="wit-btn wit-btn-ghost wit-btn-sm" onClick={() => setEditing(m.i)}>
                  <Pencil size={16} /> Change
                </button>
              </div>
            ) : (
              <p className="wit-muted">Up next.</p>
            )}
          </div>
        ),
      )}
      {r.playing && doneCount === mine.length && editing == null && (
        <p className="wit-note wit-center">All done. Waiting for the others… You can change an answer until time's up.</p>
      )}
      <Typing room={room} />
    </div>
  );
}

function AnswerCard({ game, m, n, of, onSent }) {
  const [text, setText] = useState(m.answer || "");
  const [sending, setSending] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
  }, []);
  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    const ok = await game.send({ type: "answer", prompt: m.i, text });
    setSending(false);
    if (ok) {
      sfx.submit();
      onSent();
    }
  };
  return (
    <form className="wit-card wit-prompt-card" onSubmit={submit}>
      <span className="wit-label">
        Prompt {n} of {of}
      </span>
      <p className="wit-prompt">{m.text}</p>
      <textarea
        ref={ref}
        className="wit-input wit-input-xl"
        rows={2}
        value={text}
        maxLength={LIMITS.answer}
        placeholder="Your answer…"
        enterKeyHint="send"
        onChange={(e) => setText(e.target.value.replace(/\n/g, " "))}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit(e);
        }}
      />
      <div className="wit-row-between">
        <span className="wit-muted wit-small">
          {text.length}/{LIMITS.answer}
        </span>
        <button className="wit-btn wit-btn-primary" disabled={!text.trim() || sending}>
          <Send size={18} /> {m.answer ? "Save" : "Send"}
        </button>
      </div>
    </form>
  );
}

function Typing({ room }) {
  const r = room.round;
  if (!r.waiting) return null;
  return (
    <div className="wit-card wit-typing">
      <span className="wit-label">Still writing</span>
      {r.waiting.length ? <Faces ids={r.waiting} players={room.players} /> : <span className="wit-muted">Nobody. Here we go!</span>}
      {r.done.length > 0 && (
        <>
          <span className="wit-label">Done</span>
          <Faces ids={r.done} players={room.players} size={26} />
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- vote

export function Vote({ game, room }) {
  const m = room.round.matchup;
  const finale = room.round.kind === "finale";
  const [picked, setPicked] = useState(m.myVote);
  useEffect(() => {
    sfx.phase();
  }, []);
  const vote = async (key) => {
    if (!m.canVote) return;
    sfx.tap();
    setPicked(key);
    if (!(await game.send({ type: "vote", slot: key }))) setPicked(m.myVote);
  };
  const chosen = picked ?? m.myVote;
  return (
    <div className="wit-stack wit-enter">
      <Head game={game} room={room} total={room.settings.voteSec} label="vote">
        <span className="wit-muted">{finale ? "Pick your favorite" : `Matchup ${m.no} of ${room.round.matchups}`}</span>
      </Head>
      <p className="wit-prompt wit-prompt-stage">{m.prompt}</p>
      <ul className={`wit-versus ${finale ? "is-many" : ""}`}>
        {m.answers.map((a, k) => (
          <li key={a.key} style={{ "--d": `${k * 0.15}s` }}>
            {!finale && k === 1 && (
              <span className="wit-vs" aria-hidden="true">
                VS
              </span>
            )}
            <button
              type="button"
              className={`wit-answer ${chosen === a.key ? "is-picked" : ""} ${a.mine ? "is-mine" : ""}`}
              disabled={!m.canVote || a.mine}
              aria-pressed={chosen === a.key}
              onClick={() => vote(a.key)}
            >
              <span className="wit-answer-text">{a.text}</span>
              {a.mine && <span className="wit-answer-tag">Yours</span>}
              {chosen === a.key && <span className="wit-answer-tag is-pick">Your vote</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="wit-note wit-center">
        {m.iWrote && !finale
          ? "One of these is yours! Sit tight and look innocent."
          : !m.canVote
            ? "Watching this one."
            : chosen
              ? "Vote in. You can still switch."
              : finale
                ? "Tap the answer you like best (not your own)."
                : "Tap the answer you like better."}
        <span className="wit-muted">
          {m.voted} of {m.voters} voted
        </span>
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- reveal

const OUTCOME = {
  jinx: { title: "Jinx!", sub: "Same answer. Nobody scores." },
  default: { title: "Won by default", sub: "The other player didn't answer." },
  tie: { title: "It's a tie", sub: "Points for every vote, no win bonus." },
};

export function Reveal({ game, room }) {
  const m = room.round.matchup;
  const me = room.me.id;
  const finale = room.round.kind === "finale";
  const player = (id) => room.players.find((p) => p.id === id);
  useEffect(() => {
    sfx.drumroll();
    const t = setTimeout(() => {
      if (m.winners?.includes(me)) sfx.good();
      else if (m.authors?.includes(me) && m.outcome === "win") sfx.bad();
      else sfx.phase();
    }, 1700);
    return () => clearTimeout(t);
  }, [m, me]);
  const banner = m.sweep ? { title: "Clean sweep!", sub: `${player(m.sweep)?.name ?? "They"} got every vote.` } : OUTCOME[m.outcome];
  const list = finale ? m.answers.slice().sort((a, b) => b.votes - a.votes) : m.answers;
  const maxVotes = Math.max(1, ...m.answers.map((a) => a.votes ?? 0));
  return (
    <div className="wit-stack wit-enter">
      <Head game={game} room={room} total={room.settings.revealSec} label="the next one">
        <span className="wit-muted">{finale ? "Finale results" : `Matchup ${m.no} of ${room.round.matchups}`}</span>
      </Head>
      <p className="wit-prompt wit-prompt-stage">{m.prompt}</p>
      <ul className={`wit-versus is-reveal ${finale ? "is-many" : ""}`}>
        {list.map((a, k) => {
          const p = player(a.author);
          const won = m.winners?.includes(a.author);
          return (
            <li key={a.key} style={{ "--d": `${k * 0.12}s` }}>
              <div className={`wit-answer is-result ${won ? "is-winner" : ""}`} style={{ "--pc": colorHex(p?.color) }}>
                <span className={`wit-answer-text ${a.text ? "" : "is-blank"}`}>{a.text ?? "No answer"}</span>
                <div className="wit-bar" aria-hidden="true">
                  <span style={{ width: `${((a.votes ?? 0) / maxVotes) * 100}%` }} />
                </div>
                <div className="wit-author">
                  {p ? <PlayerChip p={p} me={me} hostId={room.hostId} size={34} extra={`${a.votes} ${a.votes === 1 ? "vote" : "votes"}`} /> : <span className="wit-muted">Left the game</span>}
                  <span className={`wit-points ${a.points ? "" : "is-zero"}`}>{pts(a.points)}</span>
                </div>
                {a.voters?.length > 0 && <Faces ids={a.voters} players={room.players} size={24} />}
                {won && !finale && m.outcome === "win" && <span className="wit-stamp">Winner</span>}
                {won && finale && <span className="wit-stamp">Top answer</span>}
              </div>
            </li>
          );
        })}
      </ul>
      {banner && (
        <div className="wit-banner-big">
          <b>{banner.title}</b>
          <span>{banner.sub}</span>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- scores

export function Scores({ game, room }) {
  const isHost = room.hostId === room.me.id;
  const delta = room.round.delta ?? {};
  const rows = room.players.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return (
    <div className="wit-stack wit-enter">
      <div className="wit-head">
        <div className="wit-head-text">
          <span className="wit-round-tag">After round {room.round.n}</span>
          <h2>Scores</h2>
        </div>
        <Timer endsAt={room.endsAt} total={TIMING.scoresMs / 1000} serverNow={game.serverNow} paused={room.paused} pausedLeft={room.pausedLeft} label="the next round" />
      </div>
      <ol className="wit-board">
        {rows.map((p, i) => (
          <li key={p.id} style={{ "--d": `${i * 0.07}s`, "--pc": colorHex(p.color) }} className={p.id === room.me.id ? "is-me" : ""}>
            <span className="wit-rank">{i + 1}</span>
            <Avatar avatar={p.avatar} color={p.color} size={36} />
            <span className="wit-board-name">{p.name}</span>
            {delta[p.id] ? <span className="wit-delta">{pts(delta[p.id])}</span> : null}
            <b className="wit-board-score">{p.score.toLocaleString()}</b>
          </li>
        ))}
      </ol>
      {isHost ? (
        <button className="wit-btn wit-btn-primary wit-btn-xl" onClick={() => game.send({ type: "skip" })}>
          {room.round.n + 1 === room.totalRounds && room.settings.finale ? "On to the finale" : "Next round"}
        </button>
      ) : (
        <p className="wit-note wit-center">The next round starts soon.</p>
      )}
    </div>
  );
}
