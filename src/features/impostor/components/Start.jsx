import { useState } from "react";
import { DoorOpen, Plus } from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import { AVATARS, COLORS, LIMITS, PLAYERS } from "../model/config.js";
import { cleanCode } from "../model/game.js";
import { savedProfile, saveProfile } from "../state/useRoom.js";
import Avatar from "./Avatar.jsx";
import { Emblem } from "./bits.jsx";
import { sfx, unlockSound } from "./fx.js";

/** Nickname, fox disguise and color. Used on the start screen and in the lobby. */
export function ProfilePicker({ value, onChange, takenColors = [] }) {
  return (
    <div className="imp-profile">
      <label className="imp-field">
        <span className="imp-label">Nickname</span>
        <input
          className="imp-input"
          value={value.name}
          maxLength={LIMITS.name}
          autoComplete="nickname"
          placeholder="What should we call you?"
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </label>
      <div className="imp-field">
        <span className="imp-label">Disguise</span>
        <div className="imp-avatar-grid" role="radiogroup" aria-label="Pick a disguise">
          {AVATARS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={value.avatar === a.id}
              aria-label={a.name}
              title={a.name}
              className={`imp-pick ${value.avatar === a.id ? "is-on" : ""}`}
              onClick={() => onChange({ ...value, avatar: a.id })}
            >
              <Avatar avatar={a.id} color={value.color} size={44} />
            </button>
          ))}
        </div>
      </div>
      <div className="imp-field">
        <span className="imp-label">Color</span>
        <div className="imp-color-grid" role="radiogroup" aria-label="Pick a color">
          {COLORS.map((c) => {
            const taken = takenColors.includes(c.id) && c.id !== value.color;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={value.color === c.id}
                aria-label={`${c.id}${taken ? " (taken)" : ""}`}
                disabled={taken}
                className={`imp-swatch ${value.color === c.id ? "is-on" : ""}`}
                style={{ background: c.hex }}
                onClick={() => onChange({ ...value, color: c.id })}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Start({ game, linkRoom }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(() => {
    const saved = savedProfile();
    return {
      name: saved.name ?? null, // null: not typed yet, so the account's name shows
      avatar: saved.avatar || AVATARS[Math.floor(Math.random() * AVATARS.length)].id,
      color: saved.color || COLORS[Math.floor(Math.random() * 8)].id,
    };
  });
  const [code, setCode] = useState(cleanCode(linkRoom));
  // Signed in to The ClusterFox: start from the account's first name.
  const shown = { ...profile, name: profile.name ?? (user?.name ? user.name.split(" ")[0].slice(0, LIMITS.name) : "") };
  const ready = shown.name.trim().length > 0;
  const go = async (op) => {
    unlockSound();
    sfx.tap();
    if (!ready) {
      game.setError("Type a nickname first.");
      return;
    }
    saveProfile(shown);
    await game.enter(op, { ...shown, room: op === "join" ? code : undefined, account: Boolean(user) });
  };

  return (
    <div className="imp-start imp-enter">
      <header className="imp-hero">
        <Emblem size={112} />
        <h1>The Impostor Answer</h1>
        <p className="imp-tagline">Everyone gets the same question. Almost.</p>
      </header>

      {linkRoom && (
        <div className="imp-card imp-invite">
          <span className="imp-label">You're invited to room</span>
          <span className="imp-code-big">{cleanCode(linkRoom)}</span>
        </div>
      )}

      <section className="imp-card">
        <ProfilePicker value={shown} onChange={setProfile} />
        {user && <p className="imp-muted">Playing as your ClusterFox account. You can still pick any nickname.</p>}
      </section>

      <section className="imp-card imp-join">
        <label className="imp-field">
          <span className="imp-label">Room code</span>
          <input
            className="imp-input imp-code-input"
            value={code}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            placeholder="ABC123"
            maxLength={6}
            onChange={(e) => setCode(cleanCode(e.target.value))}
            onKeyDown={(e) => e.key === "Enter" && code.length === 6 && go("join")}
          />
        </label>
        <button className="imp-btn imp-btn-primary" disabled={game.busy || code.length !== 6} onClick={() => go("join")}>
          <DoorOpen size={20} /> Join room
        </button>
        <div className="imp-or">
          <span>or</span>
        </div>
        <button className="imp-btn imp-btn-ghost" disabled={game.busy} onClick={() => go("create")}>
          <Plus size={20} /> Create a private room
        </button>
      </section>

      <HowToPlay />
      <p className="imp-muted imp-center">
        {PLAYERS.min}–{PLAYERS.max} players, best with {PLAYERS.ideal[0]}–{PLAYERS.ideal[1]}. Everyone plays on their own phone. No sign-up needed.
      </p>
    </div>
  );
}

export function HowToPlay({ open = false }) {
  return (
    <details className="imp-card imp-how" open={open}>
      <summary>How to play</summary>
      <ol className="imp-steps">
        <li>
          <b>Everyone gets a question.</b> All but one player get the same one. The <em>impostor</em> gets a different, closely
          related question, and doesn't know it.
        </li>
        <li>
          <b>Answer it.</b> Type a short answer before the clock runs out.
        </li>
        <li>
          <b>Read the answers.</b> Everyone sees the real question and all the answers. Talk it over: which answer doesn't quite fit?
        </li>
        <li>
          <b>Vote.</b> Secretly pick who you think had the other question. Then the truth comes out.
        </li>
      </ol>
    </details>
  );
}
