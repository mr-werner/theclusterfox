import { useEffect } from "react";
import { DoorOpen, RotateCcw } from "lucide-react";

import Avatar from "./Avatar.jsx";
import { Confetti } from "./bits.jsx";
import { colorHex, names } from "./util.js";
import { sfx } from "./fx.js";

export default function Final({ game, room }) {
  const f = room.final;
  const isHost = room.hostId === room.me.id;
  const byId = Object.fromEntries(room.players.map((p) => [p.id, p]));
  const winners = f.winners.map((id) => byId[id]).filter(Boolean);
  useEffect(() => {
    sfx.fanfare();
  }, []);

  const award = (id, title, why) => {
    const p = byId[id];
    if (!p) return null;
    return (
      <div className="imp-award" style={{ "--pc": colorHex(p.color) }}>
        <Avatar avatar={p.avatar} color={p.color} size={52} />
        <div>
          <span className="imp-label">{title}</span>
          <b>{p.name}</b>
          <span className="imp-muted imp-small">{why(room.stats[id])}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="imp-stack imp-enter">
      <Confetti />
      <section className="imp-winner">
        <span className="imp-stamp">Case closed</span>
        <div className="imp-winner-avs">
          {winners.map((p) => (
            <span key={p.id} className="imp-winner-av" style={{ "--pc": colorHex(p.color) }}>
              <Avatar avatar={p.avatar} color={p.color} size={110} />
              <span className="imp-crown" aria-hidden="true">
                👑
              </span>
            </span>
          ))}
        </div>
        <h1>{winners.length > 1 ? `${names(winners.map((p) => p.name))} tie for the win!` : `${winners[0]?.name ?? "Nobody"} wins!`}</h1>
        <p className="imp-muted">
          {winners[0]?.score ?? 0} points after {f.rounds} {f.rounds === 1 ? "round" : "rounds"}
        </p>
      </section>

      <div className="imp-awards">
        {f.detective && award(f.detective, "Best detective", (s) => `${s.correct} correct ${s.correct === 1 ? "accusation" : "accusations"}`)}
        {f.convincing && award(f.convincing, "Most convincing impostor", (s) => `Got away ${s.escapes} of ${s.impostor} ${s.impostor === 1 ? "time" : "times"}`)}
      </div>

      <section className="imp-card">
        <h2>Final rankings</h2>
        <div className="imp-table-wrap">
          <table className="imp-table imp-final-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th title="Total points">Points</th>
                <th title="Correct accusations">🔍</th>
                <th title="Rounds as impostor that they got away with">🎭</th>
              </tr>
            </thead>
            <tbody>
              {f.rows.map((row) => {
                const p = byId[row.id];
                return (
                  <tr key={row.id} className={row.id === room.me.id ? "is-me" : ""}>
                    <td>{row.place}</td>
                    <td>
                      <span className="imp-inline-player">
                        <Avatar avatar={p.avatar} color={p.color} size={28} /> {p.name}
                      </span>
                    </td>
                    <td>
                      <b>{row.score}</b>
                    </td>
                    <td>{row.correct}</td>
                    <td>
                      {row.escapes}/{row.impostor}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="imp-muted imp-small">🔍 correct accusations · 🎭 impostor rounds they got away with</p>
      </section>

      {isHost ? (
        <div className="imp-sticky imp-row">
          <button className="imp-btn imp-btn-primary imp-grow" onClick={() => game.send({ type: "playAgain" })}>
            <RotateCcw size={20} /> Play again
          </button>
          <button className="imp-btn imp-btn-ghost imp-grow" onClick={() => game.send({ type: "lobby" })}>
            <DoorOpen size={20} /> Back to lobby
          </button>
        </div>
      ) : (
        <p className="imp-note imp-center">The host can start another game or head back to the lobby.</p>
      )}
    </div>
  );
}
