import { useState } from "react";
import { DoorOpen, Plus } from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import Avatar from "../../impostor/components/Avatar.jsx";
import { sfx, unlockSound } from "../../impostor/components/fx.js";
import { AVATARS, COLORS, LIMITS, PLAYERS, SCORING } from "../model/config.js";
import { cleanCode } from "../model/game.js";
import { savedProfile, saveProfile } from "../state/useRoom.js";
import { Emblem } from "./bits.jsx";

/** Nickname, fox look and color. Used on the start screen and in the lobby. */
export function ProfilePicker({ value, onChange, takenColors = [] }) {
  return (
    <div className="wit-profile">
      <label className="wit-field">
        <span className="wit-label">Nickname</span>
        <input
          className="wit-input"
          value={value.name}
          maxLength={LIMITS.name}
          autoComplete="nickname"
          placeholder="What should we call you?"
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </label>
      <div className="wit-field">
        <span className="wit-label">Look</span>
        <div className="wit-avatar-grid" role="radiogroup" aria-label="Pick a look">
          {AVATARS.map((a) => (
            <button
              key={a.id}
              type="button"
              role="radio"
              aria-checked={value.avatar === a.id}
              aria-label={a.name}
              title={a.name}
              className={`wit-pick ${value.avatar === a.id ? "is-on" : ""}`}
              onClick={() => onChange({ ...value, avatar: a.id })}
            >
              <Avatar avatar={a.id} color={value.color} size={44} />
            </button>
          ))}
        </div>
      </div>
      <div className="wit-field">
        <span className="wit-label">Color</span>
        <div className="wit-color-grid" role="radiogroup" aria-label="Pick a color">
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
                className={`wit-swatch ${value.color === c.id ? "is-on" : ""}`}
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
    <div className="wit-start wit-enter">
      <header className="wit-hero">
        <Emblem size={116} />
        <h1>WitFox</h1>
        <p className="wit-tagline">Two answers walk on stage. The room picks one.</p>
      </header>

      {linkRoom && (
        <div className="wit-card wit-invite">
          <span className="wit-label">You're invited to room</span>
          <span className="wit-code-big">{cleanCode(linkRoom)}</span>
        </div>
      )}

      <section className="wit-card">
        <ProfilePicker value={shown} onChange={setProfile} />
        {user && <p className="wit-muted">Playing as your ClusterFox account. You can still pick any nickname.</p>}
      </section>

      <section className="wit-card">
        <label className="wit-field">
          <span className="wit-label">Room code</span>
          <input
            className="wit-input wit-code-input"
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
        <button className="wit-btn wit-btn-primary" disabled={game.busy || code.length !== 6} onClick={() => go("join")}>
          <DoorOpen size={20} /> Join room
        </button>
        <div className="wit-or">
          <span>or</span>
        </div>
        <button className="wit-btn wit-btn-ghost" disabled={game.busy} onClick={() => go("create")}>
          <Plus size={20} /> Create a private room
        </button>
      </section>

      <HowToPlay />
      <p className="wit-muted wit-center">
        {PLAYERS.min}–{PLAYERS.max} players, best with {PLAYERS.ideal[0]}–{PLAYERS.ideal[1]}. Everyone plays on their own phone. No sign-up needed.
      </p>
    </div>
  );
}

export function HowToPlay({ open = false }) {
  return (
    <details className="wit-card wit-how" open={open}>
      <summary>How to play</summary>
      <ol className="wit-steps">
        <li>
          <b>Answer two prompts.</b> Each round your phone gives you two prompts, like "A terrible name for a food truck". Type the funniest
          answer you can think of before time runs out.
        </li>
        <li>
          <b>Face off.</b> Every prompt went to two players. Their answers go head to head, without names.
        </li>
        <li>
          <b>Vote.</b> Everyone else taps the answer they like better. Then the names come out.
        </li>
        <li>
          <b>Score.</b> {SCORING.vote} points per vote, a bonus for winning, and a bigger one if every voter picked you. Points go up
          every round (×2 in round 2), and the finale, where everyone answers the same prompt, counts the most.
        </li>
      </ol>
    </details>
  );
}
