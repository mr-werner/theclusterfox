import { useEffect, useRef, useState } from "react";
import { Check, Eye, MessagesSquare, Pencil, Send, Vote as VoteIcon } from "lucide-react";

import { CATEGORIES } from "../data/questions.js";
import { LIMITS, TIMING } from "../model/config.js";
import Avatar from "./Avatar.jsx";
import { colorHex } from "./util.js";
import { PlayerChip, Timer } from "./bits.jsx";
import { sfx } from "./fx.js";

const catName = (id) => (id === "custom" ? "Host's question" : (CATEGORIES.find((c) => c.id === id)?.name ?? ""));
const catEmoji = (id) => CATEGORIES.find((c) => c.id === id)?.emoji ?? "✍️";

function CaseHeader({ room, children }) {
  return (
    <div className="imp-case-head">
      <span className="imp-stamp-sm">
        Case {room.round.n}
        {room.rounds ? ` of ${room.rounds}` : ""}
      </span>
      <span className="imp-muted">
        {catEmoji(room.round.category)} {catName(room.round.category)}
      </span>
      {children}
    </div>
  );
}

function Watching() {
  return (
    <div className="imp-card imp-center">
      <p>
        <b>You joined mid-round.</b>
      </p>
      <p className="imp-muted">You'll be dealt in next round. You can watch along until then.</p>
    </div>
  );
}

export function Deal({ room }) {
  useEffect(() => {
    sfx.deal();
  }, []);
  return (
    <div className="imp-deal imp-enter">
      <div className="imp-cards" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="imp-card-fly" style={{ "--i": i }}>
            ?
          </span>
        ))}
      </div>
      <h2>Dealing the questions…</h2>
      <p className="imp-muted">
        Case {room.round.n}. Keep your screen to yourself.
        {room.round.impostors > 1 && ` There are ${room.round.impostors} impostors this round.`}
      </p>
    </div>
  );
}

export function Answer({ game, room }) {
  const r = room.round;
  const [text, setText] = useState(r.myAnswer || "");
  const [editing, setEditing] = useState(!r.myAnswer);
  const input = useRef(null);
  useEffect(() => {
    if (editing) input.current?.focus({ preventScroll: true });
  }, [editing]);

  if (!r.playing) return <Watching />;
    const peeking = r.gets === "answers";
  const waitingToPeek = peeking && !r.peekOpen && !r.peek?.length;
  const submit = async (e) => {
    e?.preventDefault();
    if (!text.trim()) return;
    if (await game.send({ type: "answer", text })) {
      sfx.submit();
      setEditing(false);
    }
  };
  const total = r.peekOpen && r.peekEndsAt ? TIMING.impostorPeekSec : room.settings.answerSec;

  return (
    <div className="imp-stack imp-enter">
      <CaseHeader room={room}>
        <Timer endsAt={room.endsAt} total={total} serverNow={game.serverNow} paused={room.paused} pausedLeft={room.pausedLeft} label="answer" />
      </CaseHeader>

      {r.role === "impostor" && (
        <div className="imp-role imp-role-impostor">
          <span className="imp-stamp">Impostor</span>
          <p>
            {r.gets === "answers"
              ? "You get no question. The first few answers from the others pop up here the moment they're sent. Make up your own that blends in: you can't reuse one you see."
              : "You don't know everyone else's question. Here's a related one as a hint. Answer so you blend in."}
          </p>
        </div>
      )}
      {r.role === "crew" && (
        <div className="imp-role imp-role-crew">
          <p>
            You're <b>not</b> the impostor this round. Answer honestly, then sniff them out.
          </p>
        </div>
      )}

      {waitingToPeek ? (
        <div className="imp-question-card is-mystery">
          <span className="imp-label">
            <Eye size={14} /> Listening in…
          </span>
          <p className="imp-question">Waiting for the first answer…</p>
          <p className="imp-muted">The first {TIMING.peekCount} answers show up here the moment they're sent.</p>
        </div>
      ) : peeking ? (
        <div className="imp-question-card is-mystery">
          <span className="imp-label">
            <Eye size={14} /> {r.peek.length >= TIMING.peekCount || r.peekOpen ? "Their answers" : "Answers coming in…"}
          </span>
          {r.peek.length ? (
            <ul className="imp-peek">
              {r.peek.map((a, i) => (
                <li key={i} className="imp-peek-new">
                  “{a}”
                </li>
              ))}
            </ul>
          ) : (
            <p className="imp-question">Nobody answered. Make something up!</p>
          )}
          {!r.peekOpen && r.peek.length < TIMING.peekCount && (
            <p className="imp-muted">
              {r.peek.length} of {TIMING.peekCount} shown. More appear as they come in. You can answer any time.
            </p>
          )}
        </div>
      ) : (
        <div className="imp-question-card">
          <span className="imp-label">{r.role === "impostor" ? "Your hint" : "Your question"}</span>
          <p className="imp-question">{r.question}</p>
        </div>
      )}

      {!waitingToPeek &&
        (editing ? (
          <form className="imp-answer-form" onSubmit={submit}>
            <input
              ref={input}
              className="imp-input imp-input-xl"
              value={text}
              maxLength={LIMITS.answer}
              enterKeyHint="send"
              autoComplete="off"
              placeholder="Your answer"
              aria-label="Your answer"
              onChange={(e) => setText(e.target.value)}
            />
            {game.error && (
              <p className="imp-error" role="alert">
                {game.error}
              </p>
            )}
            <button className="imp-btn imp-btn-primary imp-btn-xl" disabled={!text.trim()}>
              <Send size={20} /> {r.myAnswer ? "Update answer" : "Submit"}
            </button>
          </form>
        ) : (
          <div className="imp-card imp-submitted">
            <span className="imp-label">
              <Check size={14} /> Your answer is in
            </span>
            <p className="imp-answer-big">“{r.myAnswer || text}”</p>
            <button className="imp-btn imp-btn-ghost imp-btn-sm" onClick={() => setEditing(true)}>
              <Pencil size={16} /> Change it
            </button>
          </div>
        ))}

      <Progress done={r.submitted} total={r.players} label="answered" />
    </div>
  );
}

function Progress({ done, total, label }) {
  return (
    <div className="imp-progress" aria-label={`${done} of ${total} ${label}`}>
      <div className="imp-progress-bar">
        <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
      <span className="imp-muted">
        {done} of {total} {label}
      </span>
    </div>
  );
}

function AnswerList({ room, selectable, selected, onPick }) {
  const byId = Object.fromEntries(room.players.map((p) => [p.id, p]));
  return (
    <ul className="imp-answers">
      {room.round.answers.map((a, i) => {
        const p = byId[a.id] ?? { id: a.id, name: "Left the game", avatar: "sleuth", color: "slate" };
        const mine = a.id === room.me.id;
        const canPick = selectable && !mine;
        const Tag = canPick ? "button" : "div";
        return (
          <li key={a.id} style={{ "--pc": colorHex(p.color), "--d": `${i * 70}ms` }}>
            <Tag
              className={`imp-answer ${selected === a.id ? "is-selected" : ""} ${canPick ? "is-button" : ""} ${mine ? "is-mine" : ""}`}
              onClick={canPick ? () => onPick(a.id) : undefined}
              type={canPick ? "button" : undefined}
              aria-pressed={canPick ? selected === a.id : undefined}
            >
              <Avatar avatar={p.avatar} color={p.color} size={46} />
              <span className="imp-answer-body">
                <span className="imp-answer-name">
                  {p.name}
                  {mine && <span className="imp-you">you</span>}
                </span>
                <span className={`imp-answer-text ${a.text ? "" : "is-blank"}`}>{a.text ?? "No answer in time"}</span>
              </span>
              {selected === a.id && <span className="imp-pick-mark">🔍</span>}
            </Tag>
          </li>
        );
      })}
    </ul>
  );
}

export function Discuss({ game, room }) {
  const r = room.round;
  const isHost = room.hostId === room.me.id;
  useEffect(() => {
    sfx.phase();
  }, []);
  return (
    <div className="imp-stack imp-enter">
      <CaseHeader room={room}>
        <Timer endsAt={room.endsAt} total={room.settings.discussSec} serverNow={game.serverNow} paused={room.paused} pausedLeft={room.pausedLeft} label="discuss" />
      </CaseHeader>
      <div className="imp-question-card">
        <span className="imp-label">Everyone's question was</span>
        <p className="imp-question">{r.majority}</p>
        <p className="imp-muted">
          {r.impostors > 1 ? `${r.impostors} players` : "One player"} answered a different question. Which answers don't quite fit?
        </p>
      </div>
      <AnswerList room={room} />
      <div className="imp-card imp-center">
        <p className="imp-muted">
          <MessagesSquare size={16} /> Talk it over out loud or on your call. Ask people to explain their answers.
        </p>
        {r.playing && (
          <button
            className={`imp-btn imp-btn-xl ${r.iAmReady ? "imp-btn-ready" : "imp-btn-primary"}`}
            disabled={r.iAmReady}
            onClick={() => {
              sfx.tap();
              game.send({ type: "readyToVote" });
            }}
          >
            <VoteIcon size={20} /> {r.iAmReady ? "Ready to vote" : "I'm ready to vote"}
          </button>
        )}
        <Progress done={r.readyToVote} total={r.answers.length} label="ready to vote" />
        {isHost && (
          <button className="imp-btn imp-btn-ghost" onClick={() => game.send({ type: "skip" })}>
            End discussion now
          </button>
        )}
      </div>
    </div>
  );
}

export function Vote({ game, room }) {
  const r = room.round;
  const [pending, setPending] = useState(null);
  useEffect(() => {
    sfx.phase();
  }, []);
  const choice = pending ?? r.myVote;
  const pick = async (id) => {
    sfx.tap();
    setPending(id);
    if (!(await game.send({ type: "vote", target: id }))) setPending(null);
  };
  return (
    <div className="imp-stack imp-enter">
      <CaseHeader room={room}>
        <Timer endsAt={room.endsAt} total={room.settings.voteSec} serverNow={game.serverNow} paused={room.paused} pausedLeft={room.pausedLeft} label="vote" />
      </CaseHeader>
      <div className="imp-question-card">
        <span className="imp-label">Secret vote</span>
        <p className="imp-question">{r.playing ? "Who had the different question?" : "Everyone's voting…"}</p>
        <p className="imp-muted">
          {r.role === "impostor"
            ? "You're the impostor, but you have to vote too. Pick someone to keep your cover."
            : r.playing
              ? "Tap a player. You can change your vote until everyone has voted."
              : `The question was: ${r.majority}`}
        </p>
      </div>
      {r.playing ? <AnswerList room={room} selectable selected={choice} onPick={pick} /> : <AnswerList room={room} />}
      <Progress done={r.voted} total={r.answers.length} label="voted" />
      {room.hostId === room.me.id && (
        <button className="imp-btn imp-btn-ghost" onClick={() => game.send({ type: "skip" })}>
          Close voting now
        </button>
      )}
    </div>
  );
}

export { PlayerChip };
