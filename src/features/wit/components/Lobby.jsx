import { useState } from "react";
import { Check, Copy, Play, QrCode, Share2, Trash2, UserRound } from "lucide-react";

import { sfx } from "../../impostor/components/fx.js";
import { AGE_GROUPS, LIMITS, OPTIONS, PLAYERS, SCORING } from "../model/config.js";
import { saveProfile } from "../state/useRoom.js";
import { PlayerChip, QR } from "./bits.jsx";
import { inviteLink } from "./util.js";
import { HowToPlay, ProfilePicker } from "./Start.jsx";

const secLabel = (n) => (n ? `${n}s` : "∞");

export default function Lobby({ game, room, onPlayer }) {
  const me = room.me;
  const isHost = room.hostId === me.id;
  const notReady = room.players.filter((p) => !p.ready);
  const [editing, setEditing] = useState(false);

  return (
    <div className="wit-stack wit-enter">
      <Invite code={room.code} />

      <section className="wit-card">
        <div className="wit-row-between">
          <h2>
            Players <span className="wit-count">{room.players.length}/{PLAYERS.max}</span>
          </h2>
          <span className="wit-muted">{room.players.filter((p) => p.ready).length} ready</span>
        </div>
        <div className="wit-chips">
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
          <p className="wit-muted">
            Waiting for {PLAYERS.min - room.players.length} more {PLAYERS.min - room.players.length === 1 ? "player" : "players"}. Share the code above.
          </p>
        )}
        {isHost && room.players.length > 1 && <p className="wit-muted">Tap a player to make them host or remove them.</p>}
        <div className="wit-row">
          <button
            className={`wit-btn wit-grow ${me.ready ? "wit-btn-ready" : "wit-btn-primary"}`}
            onClick={() => {
              sfx.tap();
              game.send({ type: "ready", ready: !me.ready });
            }}
          >
            <Check size={20} /> {me.ready ? "Ready!" : "I'm ready"}
          </button>
          <button className="wit-btn wit-btn-ghost" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
            <UserRound size={20} /> Edit me
          </button>
        </div>
        {editing && <EditMe game={game} room={room} onDone={() => setEditing(false)} />}
      </section>

      <Settings game={game} room={room} isHost={isHost} />
      {isHost && room.settings.customPrompts !== "off" && <CustomPrompts game={game} room={room} />}
      <Rules />
      <HowToPlay />

      {isHost ? (
        <div className="wit-sticky">
          {room.startProblem && <p className="wit-note">{room.startProblem}</p>}
          <button
            className="wit-btn wit-btn-primary wit-btn-xl"
            disabled={Boolean(room.startProblem)}
            onClick={() => {
              sfx.tap();
              game.send({ type: "start" });
            }}
          >
            <Play size={22} /> {notReady.length && !room.startProblem ? `Start anyway (${notReady.length} not ready)` : "Start the show"}
          </button>
        </div>
      ) : (
        <p className="wit-note wit-center">Waiting for the host to start the game…</p>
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
      await navigator.share({ title: "WitFox", text: `Join my WitFox room: ${code}`, url: link });
    } catch {
      // closed the share sheet
    }
  };
  return (
    <section className="wit-card wit-invite-card">
      <div className="wit-invite-top">
        <div>
          <span className="wit-label">Room code</span>
          <div className="wit-code-big" aria-label={code.split("").join(" ")}>
            {code}
          </div>
        </div>
        {showQR && (
          <div className="wit-qr-wrap">
            <QR text={link} size={148} />
          </div>
        )}
      </div>
      <p className="wit-muted">Friends open theclusterfox.com/wit and type the code, or scan the QR code.</p>
      <div className="wit-row wit-wrap">
        {navigator.share && (
          <button className="wit-btn wit-btn-ghost wit-btn-sm" onClick={share}>
            <Share2 size={18} /> Invite
          </button>
        )}
        <button className="wit-btn wit-btn-ghost wit-btn-sm" onClick={copy}>
          <Copy size={18} /> {copied ? "Link copied" : "Copy link"}
        </button>
        <button className="wit-btn wit-btn-ghost wit-btn-sm" onClick={() => setShowQR((v) => !v)} aria-expanded={showQR}>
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
    <form
      className="wit-stack-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await game.send({ type: "profile", ...value })) {
          saveProfile(value);
          onDone();
        }
      }}
    >
      <ProfilePicker value={value} onChange={setValue} takenColors={taken} />
      <button className="wit-btn wit-btn-primary">Save</button>
    </form>
  );
}

function Seg({ label, value, options, onPick, disabled, show = (v) => v }) {
  return (
    <div className="wit-field">
      <span className="wit-label">{label}</span>
      <div className="wit-seg" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={String(o)} type="button" role="radio" aria-checked={value === o} className={value === o ? "is-on" : ""} disabled={disabled} onClick={() => onPick(o)}>
            {show(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

function Settings({ game, room, isHost }) {
  const s = room.settings;
  const set = (patch) => game.send({ type: "settings", ...patch });
  if (!isHost) {
    return (
      <section className="wit-card">
        <h2>Game</h2>
        <ul className="wit-summary">
          <li>
            {s.rounds} head-to-head {s.rounds === 1 ? "round" : "rounds"}
            {s.finale ? " + the finale" : ""}
          </li>
          <li>
            {secLabel(s.answerSec)} to answer · {secLabel(s.voteSec)} to vote
          </li>
          <li>Prompts: {AGE_GROUPS[s.ageGroup].name}{s.customPrompts === "only" ? " · host's own only" : s.customPrompts === "mix" ? " + host's own" : ""}</li>
        </ul>
      </section>
    );
  }
  return (
    <section className="wit-card">
      <h2>Game settings</h2>
      <Seg label="Head-to-head rounds" value={s.rounds} options={OPTIONS.rounds} onPick={(v) => set({ rounds: v })} />
      <Seg label="Finale" value={s.finale} options={[true, false]} show={(v) => (v ? "On" : "Off")} onPick={(v) => set({ finale: v })} />
      <p className="wit-muted">In the finale everyone answers the same prompt and votes for their favorite, for the most points of the game.</p>
      <Seg label="Time to answer" value={s.answerSec} options={OPTIONS.answerSec} show={secLabel} onPick={(v) => set({ answerSec: v })} />
      <Seg label="Time to vote" value={s.voteSec} options={OPTIONS.voteSec} show={secLabel} onPick={(v) => set({ voteSec: v })} />
      <Seg
        label="Show each result for"
        value={s.revealSec}
        options={OPTIONS.revealSec}
        show={(v) => (v ? `${v}s` : "Host taps")}
        onPick={(v) => set({ revealSec: v })}
      />
      <Seg label="Prompts for" value={s.ageGroup} options={OPTIONS.ageGroup} show={(v) => `${AGE_GROUPS[v].name} · ${AGE_GROUPS[v].blurb}`} onPick={(v) => set({ ageGroup: v })} />
      <Seg
        label="Your own prompts"
        value={s.customPrompts}
        options={OPTIONS.customPrompts}
        show={(v) => ({ off: "Off", mix: "Mix them in", only: "Only mine" })[v]}
        onPick={(v) => set({ customPrompts: v })}
      />
    </section>
  );
}

function CustomPrompts({ game, room }) {
  const [text, setText] = useState("");
  return (
    <section className="wit-card">
      <h2>
        Your prompts <span className="wit-count">{room.customPrompts.length}</span>
      </h2>
      <p className="wit-muted">Write prompts about your own crowd: inside jokes, your town, your office. Nobody sees them until they come up.</p>
      <form
        className="wit-row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await game.send({ type: "addPrompt", text })) setText("");
        }}
      >
        <input className="wit-input wit-grow" value={text} maxLength={LIMITS.prompt} onChange={(e) => setText(e.target.value)} placeholder="The real reason Sam is always late" />
        <button className="wit-btn wit-btn-primary" disabled={!text.trim()}>
          Add
        </button>
      </form>
      {room.customPrompts.length > 0 && (
        <ul className="wit-list">
          {room.customPrompts.map((p) => (
            <li key={p.id}>
              <span>{p.text}</span>
              <button className="wit-icon-btn" aria-label="Remove this prompt" onClick={() => game.send({ type: "removePrompt", id: p.id })}>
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
    <details className="wit-card wit-how">
      <summary>Scoring</summary>
      <table className="wit-table">
        <tbody>
          <tr>
            <td>Each vote for your answer</td>
            <td>+{SCORING.vote}</td>
          </tr>
          <tr>
            <td>More votes than the other answer</td>
            <td>+{SCORING.win}</td>
          </tr>
          <tr>
            <td>Clean sweep: every voter picked you (2 or more voters)</td>
            <td>+{SCORING.sweep} more</td>
          </tr>
          <tr>
            <td>The other player didn't answer</td>
            <td>+{SCORING.byDefault}</td>
          </tr>
          <tr>
            <td>Jinx: you both wrote the same thing</td>
            <td>0</td>
          </tr>
        </tbody>
      </table>
      <p className="wit-muted">
        Everything is multiplied by the round number: ×1 in round 1, ×2 in round 2, and so on. The finale counts one more than the last round,
        and the most-voted answer there gets the win bonus.
      </p>
    </details>
  );
}
