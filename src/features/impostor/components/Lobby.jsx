import { useState } from "react";
import { Check, Copy, Play, QrCode, Share2, Trash2, UserRound } from "lucide-react";

import { CATEGORIES } from "../data/questions.js";
import { AGE_GROUPS, DIFFICULTY_INFO, LIMITS, MODES, OPTIONS, PLAYERS, SCORING } from "../model/config.js";
import { modeProblem } from "../model/game.js";
import { saveProfile } from "../state/useRoom.js";
import { PlayerChip, QR } from "./bits.jsx";
import { sfx } from "./fx.js";
import { inviteLink } from "./util.js";
import { HowToPlay, ProfilePicker } from "./Start.jsx";

const secLabel = (n) => (n ? `${n}s` : "∞");

export default function Lobby({ game, room, onPlayer }) {
  const me = room.me;
  const isHost = room.hostId === me.id;
  const notReady = room.players.filter((p) => !p.ready);
  const [editing, setEditing] = useState(false);

  return (
    <div className="imp-stack imp-enter">
      <Invite code={room.code} />

      <section className="imp-card">
        <div className="imp-row-between">
          <h2>
            Players <span className="imp-count">{room.players.length}/{PLAYERS.max}</span>
          </h2>
          <span className="imp-muted">{room.players.filter((p) => p.ready).length} ready</span>
        </div>
        <div className="imp-chips">
          {room.players.map((p) => (
            <PlayerChip
              key={p.id}
              p={p}
              me={me.id}
              hostId={room.hostId}
              extra={p.ready ? "✓ Ready" : p.connected ? "Not ready" : "Away"}
              onClick={isHost && p.id !== me.id ? () => onPlayer(p) : undefined}
            />
          ))}
        </div>
        {room.players.length < PLAYERS.min && (
          <p className="imp-muted">
            Waiting for {PLAYERS.min - room.players.length} more {PLAYERS.min - room.players.length === 1 ? "player" : "players"}. Share the code above.
          </p>
        )}
        {isHost && room.players.length > 1 && <p className="imp-muted">Tap a player to make them host or remove them.</p>}
        <div className="imp-row">
          <button
            className={`imp-btn imp-grow ${me.ready ? "imp-btn-ready" : "imp-btn-primary"}`}
            onClick={() => {
              sfx.tap();
              game.send({ type: "ready", ready: !me.ready });
            }}
          >
            <Check size={20} /> {me.ready ? "Ready!" : "I'm ready"}
          </button>
          <button className="imp-btn imp-btn-ghost" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
            <UserRound size={20} /> Edit me
          </button>
        </div>
        {editing && <EditMe game={game} room={room} onDone={() => setEditing(false)} />}
      </section>

      <Settings game={game} room={room} isHost={isHost} />
      {isHost && room.settings.customQuestions !== "off" && <CustomPairs game={game} room={room} />}
      <Rules />
      <HowToPlay />

      {isHost ? (
        <div className="imp-sticky">
          {room.startProblem && <p className="imp-note">{room.startProblem}</p>}
          <button
            className="imp-btn imp-btn-primary imp-btn-xl"
            disabled={Boolean(room.startProblem)}
            onClick={() => {
              sfx.tap();
              game.send({ type: "start" });
            }}
          >
            <Play size={22} /> {notReady.length && !room.startProblem ? `Start anyway (${notReady.length} not ready)` : "Start the game"}
          </button>
        </div>
      ) : (
        <p className="imp-note imp-center">Waiting for the host to start the game…</p>
      )}
    </div>
  );
}

function Invite({ code }) {
  const [showQR, setShowQR] = useState(() => window.matchMedia?.("(min-width: 760px)").matches);
  const [copied, setCopied] = useState(false);
  const link = inviteLink(code);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link:", link);
    }
  };
  const share = async () => {
    try {
      await navigator.share({ title: "The Impostor Answer", text: `Join my Impostor Answer room: ${code}`, url: link });
    } catch {
      // closed the share sheet
    }
  };
  return (
    <section className="imp-card imp-invite-card">
      <div className="imp-invite-top">
        <div>
          <span className="imp-label">Room code</span>
          <div className="imp-code-big" aria-label={code.split("").join(" ")}>
            {code}
          </div>
        </div>
        {showQR && (
          <div className="imp-qr-wrap">
            <QR text={link} size={148} />
          </div>
        )}
      </div>
      <p className="imp-muted">Friends open theclusterfox.com/impostor and type the code, or scan the QR code.</p>
      <div className="imp-row imp-wrap">
        {navigator.share && (
          <button className="imp-btn imp-btn-ghost imp-btn-sm" onClick={share}>
            <Share2 size={18} /> Invite
          </button>
        )}
        <button className="imp-btn imp-btn-ghost imp-btn-sm" onClick={copy}>
          <Copy size={18} /> {copied ? "Link copied" : "Copy link"}
        </button>
        <button className="imp-btn imp-btn-ghost imp-btn-sm" onClick={() => setShowQR((v) => !v)} aria-expanded={showQR}>
          <QrCode size={18} /> {showQR ? "Hide QR" : "QR code"}
        </button>
      </div>
    </section>
  );
}

function EditMe({ game, room, onDone }) {
  const [value, setValue] = useState({ name: room.me.name, avatar: room.me.avatar, color: room.me.color });
  const taken = room.players.filter((p) => p.id !== room.me.id).map((p) => p.color);
  return (
    <div className="imp-sub">
      <ProfilePicker value={value} onChange={setValue} takenColors={taken} />
      <button
        className="imp-btn imp-btn-primary"
        onClick={async () => {
          if (await game.send({ type: "profile", ...value })) {
            saveProfile(value);
            onDone();
          }
        }}
      >
        Save
      </button>
    </div>
  );
}

function Seg({ label, value, options, render = (o) => o, onPick, disabled }) {
  return (
    <div className="imp-field">
      <span className="imp-label">{label}</span>
      <div className="imp-seg" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={String(o)} type="button" role="radio" aria-checked={value === o} className={value === o ? "is-on" : ""} disabled={disabled} onClick={() => onPick(o)}>
            {render(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Settings({ game, room, isHost }) {
  const s = room.settings;
  const set = (patch) => {
    sfx.tap();
    game.send({ type: "settings", ...patch });
  };
  const n = room.players.length;
  const cats = s.categories.includes("random") ? [] : s.categories;

  if (!isHost) {
    return (
      <section className="imp-card">
        <h2>Game settings</h2>
        <dl className="imp-summary">
          <dt>Mode</dt>
          <dd>{MODES[s.mode]?.name}</dd>
          <dt>Rounds</dt>
          <dd>{s.rounds || "Unlimited"}</dd>
          <dt>Timers</dt>
          <dd>
            Answer {secLabel(s.answerSec)} · Talk {secLabel(s.discussSec)} · Vote {secLabel(s.voteSec)}
          </dd>
          <dt>Difficulty</dt>
          <dd>{DIFFICULTY_INFO[s.difficulty].name}</dd>
          <dt>Ages</dt>
          <dd>
            {AGE_GROUPS[s.ageGroup].name} ({AGE_GROUPS[s.ageGroup].blurb})
          </dd>
          <dt>Topics</dt>
          <dd>{cats.length ? cats.map((c) => CATEGORIES.find((x) => x.id === c)?.name).join(", ") : "Random (all topics)"}</dd>
          {s.customQuestions !== "off" && (
            <>
              <dt>Custom</dt>
              <dd>
                {room.customPairs.length} host question {room.customPairs.length === 1 ? "pair" : "pairs"} ({s.customQuestions === "only" ? "only these" : "mixed in"})
              </dd>
            </>
          )}
        </dl>
      </section>
    );
  }

  const toggleCat = (id) => {
    if (id === "random") return set({ categories: ["random"] });
    const next = cats.includes(id) ? cats.filter((c) => c !== id) : [...cats, id];
    set({ categories: next.length ? next : ["random"] });
  };

  return (
    <section className="imp-card">
      <h2>Game settings</h2>

      <div className="imp-field">
        <span className="imp-label">Mode</span>
        <div className="imp-modes">
          {Object.entries(MODES).map(([id, m]) => {
            const problem = modeProblem(id, n);
            return (
              <button key={id} type="button" className={`imp-mode ${s.mode === id ? "is-on" : ""}`} aria-pressed={s.mode === id} onClick={() => set({ mode: id })}>
                <b>{m.name}</b>
                <span>{m.blurb}</span>
                {problem && <em>{problem}</em>}
              </button>
            );
          })}
        </div>
      </div>

      {s.mode === "custom" && (
        <div className="imp-sub">
          <Seg
            label="Impostors"
            value={s.custom.impostors}
            options={[1, 2, 3]}
            onPick={(v) => set({ custom: { impostors: v } })}
          />
          <p className="imp-muted">Capped so impostors are always fewer than half the players.</p>
          <Seg
            label="Impostors get"
            value={s.custom.gets}
            options={["question", "answers"]}
            render={(o) => (o === "question" ? "A related question" : "No question, a peek")}
            onPick={(v) => set({ custom: { gets: v } })}
          />
          <Seg
            label="Do impostors know?"
            value={s.custom.gets === "answers" ? true : s.custom.knows}
            options={[false, true]}
            render={(o) => (o ? "Yes, they're told" : "No, it's a secret")}
            disabled={s.custom.gets === "answers"}
            onPick={(v) => set({ custom: { knows: v } })}
          />
        </div>
      )}

      <Seg label="Rounds" value={s.rounds} options={OPTIONS.rounds} render={(o) => (o ? o : "∞")} onPick={(v) => set({ rounds: v })} />
      <Seg label="Answer timer" value={s.answerSec} options={OPTIONS.answerSec} render={secLabel} onPick={(v) => set({ answerSec: v })} />
      <Seg label="Discussion timer" value={s.discussSec} options={OPTIONS.discussSec} render={secLabel} onPick={(v) => set({ discussSec: v })} />
      <Seg label="Voting timer" value={s.voteSec} options={OPTIONS.voteSec} render={secLabel} onPick={(v) => set({ voteSec: v })} />
      <Seg
        label="Next round starts"
        value={s.autoNextSec}
        options={OPTIONS.autoNextSec}
        render={(o) => (o ? `After ${o}s` : "When host taps")}
        onPick={(v) => set({ autoNextSec: v })}
      />
      <Seg
        label="Difficulty"
        value={s.difficulty}
        options={OPTIONS.difficulty}
        render={(o) => DIFFICULTY_INFO[o].name}
        onPick={(v) => set({ difficulty: v })}
      />
      <p className="imp-muted">{DIFFICULTY_INFO[s.difficulty].blurb}</p>
      <Seg label="Ages" value={s.ageGroup} options={OPTIONS.ageGroup} render={(o) => AGE_GROUPS[o].name} onPick={(v) => set({ ageGroup: v })} />
      <p className="imp-muted">{AGE_GROUPS[s.ageGroup].blurb}</p>

      <div className="imp-field">
        <span className="imp-label">Topics (pick any)</span>
        <div className="imp-tags">
          <button type="button" className={`imp-tag ${!cats.length ? "is-on" : ""}`} aria-pressed={!cats.length} onClick={() => toggleCat("random")}>
            🎲 Random
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={`imp-tag ${cats.includes(c.id) ? "is-on" : ""}`} aria-pressed={cats.includes(c.id)} onClick={() => toggleCat(c.id)}>
              {c.emoji} {c.name}
            </button>
          ))}
        </div>
      </div>

      <Seg
        label="Your own questions"
        value={s.customQuestions}
        options={OPTIONS.customQuestions}
        render={(o) => ({ off: "Off", mix: "Mix in", only: "Only mine" })[o]}
        onPick={(v) => {
          if (v === "only" && !room.customPairs.length) {
            set({ customQuestions: "mix" });
            game.setError("Add a pair below, then pick Only mine.");
            return;
          }
          set({ customQuestions: v });
        }}
      />
    </section>
  );
}

function CustomPairs({ game, room }) {
  const [majority, setMajority] = useState("");
  const [impostor, setImpostor] = useState("");
  const add = async (e) => {
    e.preventDefault();
    if (await game.send({ type: "addPair", majority, impostor })) {
      setMajority("");
      setImpostor("");
    }
  };
  return (
    <section className="imp-card">
      <h2>Your question pairs</h2>
      <p className="imp-muted">Only you can see these until they're played. Make the two questions close, so answers could fit either.</p>
      <form className="imp-stack-sm" onSubmit={add}>
        <label className="imp-field">
          <span className="imp-label">Everyone's question</span>
          <input className="imp-input" value={majority} maxLength={LIMITS.question} onChange={(e) => setMajority(e.target.value)} placeholder="What would you bring to a picnic?" />
        </label>
        <label className="imp-field">
          <span className="imp-label">Impostor's question</span>
          <input className="imp-input" value={impostor} maxLength={LIMITS.question} onChange={(e) => setImpostor(e.target.value)} placeholder="What would you bring to a potluck?" />
        </label>
        <button className="imp-btn imp-btn-primary" disabled={!majority.trim() || !impostor.trim()}>
          Add pair
        </button>
      </form>
      {room.customPairs.length > 0 && (
        <ul className="imp-pairs">
          {room.customPairs.map((q) => (
            <li key={q.id}>
              <div>
                <span>{q.majority}</span>
                <span className="imp-muted">Impostor: {q.impostor}</span>
              </div>
              <button className="imp-icon-btn" aria-label="Remove this pair" onClick={() => game.send({ type: "removePair", id: q.id })}>
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Rules() {
  return (
    <details className="imp-card imp-how">
      <summary>Scoring</summary>
      <table className="imp-table">
        <tbody>
          <tr>
            <td>You vote for the impostor</td>
            <td>+{SCORING.correctVote}</td>
          </tr>
          <tr>
            <td>You vote for someone innocent</td>
            <td>{SCORING.wrongVote ? `+${SCORING.wrongVote}` : "0"}</td>
          </tr>
          <tr>
            <td>Impostor gets votes from fewer than half the other players</td>
            <td>+{SCORING.impostorEscapes}</td>
          </tr>
          <tr>
            <td>…and nobody voted for them at all</td>
            <td>+{SCORING.impostorNoVotes} more</td>
          </tr>
          <tr>
            <td>Impostor gets votes from half or more</td>
            <td>{SCORING.impostorCaught ? `+${SCORING.impostorCaught}` : "0"}</td>
          </tr>
        </tbody>
      </table>
      <p className="imp-muted">
        Only votes from players who weren't an impostor count, and the impostor's own vote never scores. A missed vote counts as no accusation. A
        missing answer just shows as blank, for everyone the same way.
      </p>
    </details>
  );
}
