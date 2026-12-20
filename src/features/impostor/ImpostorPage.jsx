import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Crown, FastForward, Pause, Play, RotateCcw, Square, UserMinus, Users, Vibrate, VibrateOff, Volume2, VolumeX, Wifi, WifiOff, X } from "lucide-react";

import AppBar from "../../components/AppBar";
import { savedProfile, useRoom } from "./state/useRoom";
import Start from "./components/Start";
import Lobby from "./components/Lobby";
import { Answer, Deal, Discuss, Vote } from "./components/Round";
import Results from "./components/Results";
import Final from "./components/Final";
import { PlayerChip } from "./components/bits";
import { buzz, getPrefs, onPrefs, setPrefs, sfx, unlockSound } from "./components/fx";
import "./impostor.css";
import "./identity.css";

export default function ImpostorPage() {
  const game = useRoom();
  const { session, room, error, setError, offline } = game;
  const [params] = useSearchParams();
  const [sheet, setSheet] = useState(null); // a player the host tapped, or "players"
  useWakeLock(Boolean(session));
  usePhaseBuzz(room);

  // The first tap anywhere unlocks sound on phones.
  useEffect(() => {
    const once = () => unlockSound();
    window.addEventListener("pointerdown", once, { once: true });
    return () => window.removeEventListener("pointerdown", once);
  }, []);

  const inRoom = session && room;
  // While you're typing an answer, its form shows the error right under it.
  const answerFormShowsError = room?.phase === "answer" && room.round?.playing && !room.round?.myAnswer;
  const removed = inRoom && !room.me;
  const phaseKey = room ? `${room.game}-${room.phase}-${room.round?.n ?? 0}` : "start";

  return (
    <div className="imp">
      <AppBar appId="impostor" />
      <main className="imp-wrap">
        {offline && (
          <p className="imp-banner" role="status">
            <WifiOff size={16} /> Connection lost. Reconnecting…
          </p>
        )}
        {error && !answerFormShowsError && (
          <p className="imp-error" role="alert" onClick={() => setError(null)}>
            {error}
          </p>
        )}
        {room?.hostNote && room.hostId === room.me?.id && <p className="imp-banner is-info">The host went quiet, so you're the host now.</p>}
        {!session && <Start game={game} linkRoom={params.get("room") || ""} />}
        {session && !room && <p className="imp-muted imp-center imp-pad">Joining room {session.room}…</p>}
        {removed && (
          <div className="imp-card imp-center">
            <p>You're not in room {room.code} any more.</p>
            <button className="imp-btn imp-btn-primary" onClick={() => game.enter("join", { room: room.code, ...savedProfile() })}>
              Join again
            </button>
            <button className="imp-link" onClick={game.leaveLocal}>
              Pick another room
            </button>
          </div>
        )}
        {inRoom && room.me && (
          <>
            {room.paused && <p className="imp-banner is-info">⏸ The host paused the game.</p>}
            <HostBar game={game} room={room} onPlayers={() => setSheet("players")} />
            <div key={phaseKey} className="imp-phase">
              {room.phase === "lobby" && <Lobby game={game} room={room} onPlayer={(p) => setSheet(p)} />}
              {room.phase === "deal" && <Deal room={room} />}
              {room.phase === "answer" && <Answer game={game} room={room} />}
              {room.phase === "discuss" && <Discuss game={game} room={room} />}
              {room.phase === "vote" && <Vote game={game} room={room} />}
              {room.phase === "results" && <Results game={game} room={room} />}
              {room.phase === "final" && <Final game={game} room={room} />}
            </div>
            <RoomFooter game={game} room={room} offline={offline} />
          </>
        )}
      </main>
      {inRoom && room.me && sheet && <PlayerSheet game={game} room={room} sheet={sheet} onClose={() => setSheet(null)} />}
    </div>
  );
}

const SKIP_LABEL = { deal: "Skip ahead", answer: "End answering", discuss: "Start voting", vote: "Close voting" };

function HostBar({ game, room, onPlayers }) {
  if (room.hostId !== room.me.id || room.phase === "lobby") return null;
  const live = ["deal", "answer", "discuss", "vote", "results"].includes(room.phase);
  return (
    <div className="imp-hostbar" role="toolbar" aria-label="Host controls">
      <span className="imp-hostbar-tag">
        <Crown size={14} /> Host
      </span>
      {live &&
        (room.paused ? (
          <button className="imp-hb-btn" onClick={() => game.send({ type: "resume" })}>
            <Play size={16} /> Resume
          </button>
        ) : (
          <button className="imp-hb-btn" onClick={() => game.send({ type: "pause" })}>
            <Pause size={16} /> Pause
          </button>
        ))}
      {SKIP_LABEL[room.phase] && (
        <button className="imp-hb-btn" onClick={() => game.send({ type: "skip" })}>
          <FastForward size={16} /> {SKIP_LABEL[room.phase]}
        </button>
      )}
      <button className="imp-hb-btn" onClick={onPlayers}>
        <Users size={16} /> Players
      </button>
      {live && (
        <button
          className="imp-hb-btn"
          onClick={() => {
            if (window.confirm("End the game now and show the final results?")) game.send({ type: "end" });
          }}
        >
          <Square size={16} /> End
        </button>
      )}
      <button
        className="imp-hb-btn"
        onClick={() => {
          if (window.confirm("Restart? Scores go back to zero and everyone returns to the lobby.")) game.send({ type: "restart" });
        }}
      >
        <RotateCcw size={16} /> Restart
      </button>
    </div>
  );
}

function PlayerSheet({ game, room, sheet, onClose }) {
  const isHost = room.hostId === room.me.id;
  const list = sheet === "players" ? room.players : room.players.filter((p) => p.id === sheet.id);
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="imp-sheet-back" onClick={onClose}>
      <div className="imp-sheet" role="dialog" aria-modal="true" aria-label="Players" onClick={(e) => e.stopPropagation()}>
        <div className="imp-row-between">
          <h2>{sheet === "players" ? "Players" : sheet.name}</h2>
          <button className="imp-icon-btn" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <ul className="imp-sheet-list">
          {list.map((p) => (
            <li key={p.id}>
              <PlayerChip p={p} me={room.me.id} hostId={room.hostId} extra={`${p.score} pts${p.connected ? "" : " · away"}`} />
              {isHost && p.id !== room.me.id && (
                <span className="imp-row">
                  <button
                    className="imp-btn imp-btn-ghost imp-btn-sm"
                    onClick={async () => {
                      if (window.confirm(`Make ${p.name} the host?`) && (await game.send({ type: "makeHost", playerId: p.id }))) onClose();
                    }}
                  >
                    <Crown size={16} /> Make host
                  </button>
                  <button
                    className="imp-btn imp-btn-danger imp-btn-sm"
                    onClick={async () => {
                      if (window.confirm(`Remove ${p.name} from the room?`) && (await game.send({ type: "kick", playerId: p.id }))) onClose();
                    }}
                  >
                    <UserMinus size={16} /> Remove
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function RoomFooter({ game, room, offline }) {
  const [prefs, setLocal] = useState(getPrefs);
  useEffect(() => onPrefs(setLocal), []);
  const isHost = room.hostId === room.me.id;
  const host = room.players.find((p) => p.id === room.hostId);
  return (
    <footer className="imp-foot">
      <span className={`imp-conn ${offline ? "is-off" : "is-on"}`}>
        {offline ? <WifiOff size={14} /> : <Wifi size={14} />} {offline ? "Offline" : "Connected"}
      </span>
      <span>
        Room <b>{room.code}</b> · {room.players.length} {room.players.length === 1 ? "player" : "players"}
        {isHost ? " · you're the host" : ""}
      </span>
      <span className="imp-row">
        <button className="imp-icon-btn" aria-pressed={prefs.sound} aria-label={prefs.sound ? "Turn sound off" : "Turn sound on"} onClick={() => setPrefs({ sound: !prefs.sound })}>
          {prefs.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        {"vibrate" in navigator && (
          <button className="imp-icon-btn" aria-pressed={prefs.vibrate} aria-label={prefs.vibrate ? "Turn vibration off" : "Turn vibration on"} onClick={() => setPrefs({ vibrate: !prefs.vibrate })}>
            {prefs.vibrate ? <Vibrate size={18} /> : <VibrateOff size={18} />}
          </button>
        )}
      </span>
      {!isHost && host && !host.connected && (
        <button className="imp-link" onClick={() => game.send({ type: "makeHost" })}>
          The host's phone went quiet. Take over hosting
        </button>
      )}
      <button
        className="imp-link"
        onClick={() => {
          if (window.confirm("Leave this room?")) game.leave();
        }}
      >
        Leave room
      </button>
    </footer>
  );
}

// A little buzz when the game moves on, and a "time's up" when answering ends.
function usePhaseBuzz(room) {
  const last = useRef(null);
  useEffect(() => {
    if (!room) return;
    const key = `${room.phase}-${room.round?.n ?? 0}`;
    if (last.current && last.current !== key) {
      if (last.current.startsWith("answer") && room.phase === "discuss") sfx.timeUp();
      else buzz(30);
    }
    last.current = key;
  }, [room]);
}

// Keep the screen on while a game is going.
function useWakeLock(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    let lock = null;
    let gone = false;
    const get = async () => {
      try {
        if (document.visibilityState === "visible") lock = await navigator.wakeLock.request("screen");
        if (gone) lock?.release();
      } catch {
        // Not allowed here: the screen just sleeps as usual.
      }
    };
    get();
    document.addEventListener("visibilitychange", get);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", get);
      lock?.release().catch(() => {});
    };
  }, [on]);
}
