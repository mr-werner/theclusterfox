import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

import { LIMITS } from "../model/game.js";
import { colorOf } from "../model/colors.js";

const QUICK = ["🔥", "Nice!", "Ouch", "😂", "Let's go!", "🦊"];

// Everyone in the game can talk: golfers and anyone watching.
export default function Chat({ game, onSend, canChat = true }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const list = useRef(null);
  const count = game.chat.length;
  const lastN = game.chat.at(-1)?.n;

  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count, lastN]);

  async function say(message) {
    const clean = message.trim();
    if (!clean || sending) return;
    setSending(true);
    const ok = await onSend(clean);
    setSending(false);
    if (ok && message === text) setText("");
  }

  return (
    <div className="pf-chat">
      <ol className="pf-chat-list" ref={list} aria-live="polite">
        {game.chat.length === 0 && <li className="pf-muted pf-chat-empty">No messages yet. Say hi, talk some trash.</li>}
        {game.chat.map((m) => {
          const mine = game.players[m.seat]?.you;
          return (
            <li key={m.n} className={mine ? "is-mine" : ""}>
              <b style={{ color: colorOf(m.seat) }}>{mine ? "You" : m.name}</b>
              <span>{m.text}</span>
            </li>
          );
        })}
      </ol>
      {canChat ? (
        <>
          <div className="pf-quick">
            {QUICK.map((q) => (
              <button key={q} type="button" onClick={() => say(q)} disabled={sending}>
                {q}
              </button>
            ))}
          </div>
          <form
            className="pf-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              say(text);
            }}
          >
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={LIMITS.chat} placeholder="Message the course…" aria-label="Chat message" enterKeyHint="send" />
            <button className="pf-btn pf-btn--icon" disabled={!text.trim() || sending} aria-label="Send">
              <Send size={18} />
            </button>
          </form>
        </>
      ) : (
        <p className="pf-muted">Join the game to chat.</p>
      )}
    </div>
  );
}
