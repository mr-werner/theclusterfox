import { useEffect } from "react";
import { Home, RotateCcw } from "lucide-react";

import Avatar from "../../impostor/components/Avatar.jsx";
import { sfx } from "../../impostor/components/fx.js";
import { Confetti } from "./bits.jsx";
import { colorHex, names } from "./util.js";

export default function Final({ game, room }) {
  const f = room.final;
  const isHost = room.hostId === room.me.id;
  const player = (id) => room.players.find((p) => p.id === id);
  const winners = f.winners.map(player).filter(Boolean);
  useEffect(() => {
    sfx.fanfare();
  }, []);
  const awards = [
    f.crowd && { icon: "📣", name: "Crowd favorite", who: f.crowd, why: `${player(f.crowd)?.name} got the most votes all game.` },
    f.sweeper && { icon: "🧹", name: "Clean sweeper", who: f.sweeper, why: "The most matchups where every voter agreed." },
  ].filter((a) => a && player(a.who));
  return (
    <div className="wit-stack wit-enter">
      {winners.length > 0 && <Confetti />}
      <section className="wit-card wit-winner wit-center">
        <span className="wit-label">{winners.length > 1 ? "It's a tie!" : "Tonight's headliner"}</span>
        <div className="wit-winner-avs">
          {winners.map((p) => (
            <Avatar key={p.id} avatar={p.avatar} color={p.color} size={96} />
          ))}
        </div>
        <h1>{winners.length ? names(winners.map((p) => p.name)) : "Nobody scored"}</h1>
        {winners[0] && <p className="wit-muted">{f.rows[0].score.toLocaleString()} points</p>}
      </section>

      {f.bestLine && player(f.bestLine.id) && (
        <section className="wit-card wit-best">
          <span className="wit-label">🎤 Line of the night</span>
          <p className="wit-prompt-small">{f.bestLine.prompt}</p>
          <p className="wit-best-text">“{f.bestLine.text}”</p>
          <p className="wit-muted">
            {player(f.bestLine.id).name}, with {f.bestLine.votes} {f.bestLine.votes === 1 ? "vote" : "votes"}
          </p>
        </section>
      )}

      {awards.length > 0 && (
        <section className="wit-awards">
          {awards.map((a) => (
            <div key={a.name} className="wit-card wit-award" style={{ "--pc": colorHex(player(a.who).color) }}>
              <span className="wit-award-icon">{a.icon}</span>
              <span className="wit-label">{a.name}</span>
              <b>{player(a.who).name}</b>
              <span className="wit-muted wit-small">{a.why}</span>
            </div>
          ))}
        </section>
      )}

      <section className="wit-card">
        <h2>Final scores</h2>
        <div className="wit-table-wrap">
          <table className="wit-table wit-final-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>Votes</th>
                <th>Wins</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {f.rows.map((r) => {
                const p = player(r.id);
                if (!p) return null;
                return (
                  <tr key={r.id} className={r.id === room.me.id ? "is-me" : ""}>
                    <td>{r.place}</td>
                    <td>
                      <span className="wit-inline-player">
                        <Avatar avatar={p.avatar} color={p.color} size={26} /> {p.name}
                      </span>
                    </td>
                    <td>{r.votes}</td>
                    <td>{r.wins}</td>
                    <td>
                      <b>{r.score.toLocaleString()}</b>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {isHost ? (
        <div className="wit-row wit-wrap">
          <button className="wit-btn wit-btn-primary wit-grow" onClick={() => game.send({ type: "playAgain" })}>
            <RotateCcw size={20} /> Play again
          </button>
          <button className="wit-btn wit-btn-ghost wit-grow" onClick={() => game.send({ type: "lobby" })}>
            <Home size={20} /> Back to the lobby
          </button>
        </div>
      ) : (
        <p className="wit-note wit-center">The host can start another game.</p>
      )}
    </div>
  );
}
