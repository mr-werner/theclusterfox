import { useEffect, useState } from "react";
import { ArrowRight, Flag } from "lucide-react";

import { TIMING } from "../model/config.js";
import Avatar from "./Avatar.jsx";
import { Timer } from "./bits.jsx";
import { colorHex, names } from "./util.js";
import { reducedMotion, sfx } from "./fx.js";

// The reveal runs in three beats: the votes land, a drumroll, then the
// impostor is unmasked. Tapping skips straight to the end.
// The page remounts this for every round, so it always starts at the top.
function useReveal() {
  const quick = reducedMotion();
  const [stage, setStage] = useState(quick ? 3 : 0);
  useEffect(() => {
    if (quick) return undefined;
    const t = [
      setTimeout(() => setStage(1), 1200),
      setTimeout(() => setStage(2), 2600),
      setTimeout(() => setStage(3), Math.min(TIMING.revealMs, 5200)),
    ];
    return () => t.forEach(clearTimeout);
  }, [quick]);
  return [stage, () => setStage(3)];
}

export default function Results({ game, room }) {
  const r = room.round;
  const isHost = room.hostId === room.me.id;
  const [stage, skip] = useReveal();
  const byId = Object.fromEntries(room.players.map((p) => [p.id, p]));
  const who = (id) => byId[id] ?? { id, name: "Someone who left", avatar: "sleuth", color: "slate" };
  const result = r.result;
  const imIn = r.impostorIds?.includes(room.me.id);

  useEffect(() => {
    if (r.cancelled) return;
    if (stage === 2) sfx.drumroll();
    if (stage === 3 && result) {
      const anyEscaped = result.impostors.some((x) => !x.caught);
      // A happy sting when the round went your way.
      const wentMyWay = imIn ? anyEscaped : !anyEscaped;
      (wentMyWay ? sfx.good : sfx.bad)();
    }
  }, [stage, r.cancelled, result, imIn]);

  const nextButton = isHost && (
    <div className="imp-sticky">
      <button className="imp-btn imp-btn-primary imp-btn-xl" onClick={() => game.send({ type: "next" })}>
        {r.last ? (
          <>
            <Flag size={20} /> See final results
          </>
        ) : (
          <>
            Next round <ArrowRight size={20} />
          </>
        )}
      </button>
    </div>
  );

  if (r.cancelled) {
    return (
      <div className="imp-stack imp-enter">
        <div className="imp-card imp-center">
          <span className="imp-stamp">Case closed</span>
          <p>{r.cancelled}</p>
        </div>
        {nextButton}
        {!isHost && <p className="imp-note imp-center">Waiting for the host…</p>}
      </div>
    );
  }

  const impostorNames = r.impostorIds.map((id) => who(id).name);
  const myPoints = result.points[room.me.id];
  const ranked = room.players.slice().sort((a, b) => b.score - a.score);

  return (
    <div className="imp-stack imp-enter" onClick={stage < 3 ? skip : undefined}>
      {/* the unmasking */}
      <section className={`imp-reveal stage-${stage}`} aria-live="polite">
        {stage < 2 && (
          <>
            <span className="imp-label">The votes are in</span>
            <div className="imp-vote-board">
              {r.answers.map((a, i) => {
                const p = who(a.id);
                const count = result.tally[a.id] ?? 0;
                return (
                  <div key={a.id} className="imp-vote-col" style={{ "--pc": colorHex(p.color), "--d": `${i * 90}ms` }}>
                    <span className="imp-vote-bar" style={{ height: stage >= 1 ? `${12 + count * 26}px` : "6px" }}>
                      {stage >= 1 && count > 0 && <b>{count}</b>}
                    </span>
                    <Avatar avatar={p.avatar} color={p.color} size={36} />
                  </div>
                );
              })}
            </div>
          </>
        )}
        {stage === 2 && (
          <div className="imp-drumroll">
            <span className="imp-mag" aria-hidden="true">
              🔍
            </span>
            <p>{r.impostorIds.length > 1 ? "The impostors were…" : "The impostor was…"}</p>
          </div>
        )}
        {stage === 3 && (
          <div className="imp-unmask">
            <div className="imp-unmask-avatars">
              {r.impostorIds.map((id) => {
                const p = who(id);
                return (
                  <span key={id} className="imp-unmask-av" style={{ "--pc": colorHex(p.color) }}>
                    <Avatar avatar={p.avatar} color={p.color} size={92} />
                  </span>
                );
              })}
            </div>
            <h2>{impostorNames.length > 1 ? `${names(impostorNames)} were the impostors!` : `${impostorNames[0]} was the impostor!`}</h2>
            <div className="imp-verdicts">
              {result.impostors.map((x) => (
                <span key={x.id} className={`imp-stamp ${x.caught ? "is-caught" : "is-escaped"}`}>
                  {result.impostors.length > 1 ? `${who(x.id).name}: ` : ""}
                  {x.caught ? "Caught" : "Got away"}
                </span>
              ))}
            </div>
            {myPoints != null && (
              <p className="imp-my-points">
                You earned <b>{myPoints}</b> {myPoints === 1 ? "point" : "points"} this round
              </p>
            )}
          </div>
        )}
        {stage < 3 && <span className="imp-tap-skip">Tap to skip</span>}
      </section>

      {stage === 3 && (
        <>
          <section className="imp-card imp-qpair">
            <div>
              <span className="imp-label">Everyone's question</span>
              <p>{r.majority}</p>
            </div>
            <div className="imp-qpair-imp">
              <span className="imp-label">{r.impostorIds.length > 1 ? "The impostors' question" : "The impostor's question"}</span>
              <p>{r.impostorQuestion ?? "No question at all! They only peeked at a few answers."}</p>
            </div>
          </section>

          <section className="imp-card">
            <h2>Who said what, and who voted for whom</h2>
            <ul className="imp-result-rows">
              {r.answers.map((a, i) => {
                const p = who(a.id);
                const target = r.votes[a.id];
                const imp = r.impostorIds.includes(a.id);
                const pts = result.points[a.id] ?? 0;
                return (
                  <li key={a.id} className={imp ? "is-impostor" : ""} style={{ "--pc": colorHex(p.color), "--d": `${i * 80}ms` }}>
                    <Avatar avatar={p.avatar} color={p.color} size={40} />
                    <div className="imp-result-body">
                      <span className="imp-answer-name">
                        {p.name} {imp && <span className="imp-badge">Impostor</span>}
                      </span>
                      <span className={`imp-answer-text ${a.text ? "" : "is-blank"}`}>{a.text ?? "No answer in time"}</span>
                      <span className="imp-muted imp-small">
                        {target ? (
                          <>
                            Voted for {who(target).name} {!imp && (r.impostorIds.includes(target) ? "✅" : "❌")}
                          </>
                        ) : (
                          "Didn't vote"
                        )}
                      </span>
                    </div>
                    <span className={`imp-points ${pts ? "is-plus" : ""}`}>+{pts}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="imp-card">
            <div className="imp-row-between">
              <h2>Leaderboard</h2>
              <span className="imp-muted">
                After round {r.n}
                {room.rounds ? ` of ${room.rounds}` : ""}
              </span>
            </div>
            <ol className="imp-board">
              {ranked.map((p, i) => (
                <li key={p.id} style={{ "--pc": colorHex(p.color) }} className={p.id === room.me.id ? "is-me" : ""}>
                  <span className="imp-rank">{i + 1}</span>
                  <Avatar avatar={p.avatar} color={p.color} size={32} />
                  <span className="imp-grow">{p.name}</span>
                  {result.points[p.id] > 0 && <span className="imp-delta">+{result.points[p.id]}</span>}
                  <b>{p.score}</b>
                </li>
              ))}
            </ol>
          </section>

          {room.endsAt && !room.paused && (
            <div className="imp-row imp-center-row">
              <Timer endsAt={room.endsAt} total={room.settings.autoNextSec + TIMING.revealMs / 1000} serverNow={game.serverNow} size={44} label="the next round" />
              <span className="imp-muted">{r.last ? "Final results coming up" : "Next round starts soon"}</span>
            </div>
          )}
          {nextButton}
          {!isHost && !room.endsAt && <p className="imp-note imp-center">Waiting for the host to {r.last ? "show the final results" : "start the next round"}…</p>}
        </>
      )}
    </div>
  );
}
