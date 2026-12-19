import { randomInt } from "node:crypto";

import { sql } from "../plan/_db.js";
import { act, cleanCode, cleanName, newGame, tick, view, GameError, ROOM_ALPHABET, ROOM_CODE } from "../../src/features/impostor/model/game.js";
import { PRESENCE } from "../../src/features/impostor/model/config.js";

// /api/apps/impostor — The Impostor Answer rooms (db/migrations/029).
//   GET  ?room=&player=&v=     the room as this player sees it;
//                              { same: true } when nothing changed since v
//   POST { op: "create", player, name, avatar, color, account }
//   POST { op: "join"|"act", room, player, name, avatar, color, action }
//
// The server is the only one that knows who the impostor is and which
// question each phone got: view() trims the room down per player. Phones
// poll about once a second; the clock (tick) moves phases on during polls.

const ID = /^[A-Za-z0-9_-]{8,64}$/;
const newCode = () => Array.from({ length: 6 }, () => ROOM_ALPHABET[randomInt(ROOM_ALPHABET.length)]).join("");

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try {
    return JSON.parse(req.body || "{}");
  } catch {
    return {};
  }
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function load(db, code) {
  const rows = await db`select state, version from public.impostor_rooms where code = ${code}`;
  if (!rows.length) throw new HttpError(404, `There's no room with the code ${code}. Check it, or start a new room.`);
  return rows[0];
}

async function update(db, code, change) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await load(db, code);
    const next = change(row.state);
    if (!next) return { state: row.state, version: row.version };
    const done = await db`
      update public.impostor_rooms set state = ${JSON.stringify(next)}::jsonb, version = version + 1, updated_at = now()
      where code = ${code} and version = ${row.version} returning version`;
    if (done.length) return { state: next, version: done[0].version };
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 60));
  }
  throw new HttpError(409, "Lots of taps at once. Try that again.");
}

export default async function impostor(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const db = sql();
  if (!db) return res.status(503).json({ error: "The Impostor Answer isn't set up on this server yet." });

  const input = req.method === "GET" ? req.query : readBody(req);
  const player = String(input.player ?? "");
  if (!ID.test(player)) return res.status(400).json({ error: "Reload the page and try again." });
  const send = ({ state, version }) => res.status(200).json({ version, now: Date.now(), room: view(state, player, Date.now()) });

  try {
    if (req.method === "POST" && input.op === "create") {
      const name = cleanName(input.name);
      if (!name) return res.status(400).json({ error: "Type a nickname." });
      // Rooms nobody has touched in two days go; this keeps the table small.
      await db`delete from public.impostor_rooms where updated_at < now() - interval '2 days'`;
      for (let attempt = 0; attempt < 8; attempt++) {
        const code = newCode();
        const state = newGame({ code, hostId: player, hostName: name, avatar: input.avatar, color: input.color, account: input.account, now: Date.now() });
        const rows = await db`
          insert into public.impostor_rooms (code, state) values (${code}, ${JSON.stringify(state)}::jsonb)
          on conflict (code) do nothing returning version`;
        if (rows.length) return send({ state, version: rows[0].version });
      }
      throw new HttpError(503, "Couldn't make a room. Try again.");
    }

    const code = cleanCode(input.room);
    if (!ROOM_CODE.test(code)) return res.status(400).json({ error: "Room codes are 6 letters and numbers." });

    if (req.method === "GET") {
      const since = Number(input.v);
      const now = Date.now();
      const result = await update(db, code, (state) => {
        const s = structuredClone(state);
        const me = s.players.find((p) => p.id === player);
        // Note when each phone was last here, so everyone can see who's connected.
        let changed = false;
        if (me && now - (me.seen ?? 0) > PRESENCE.seenEveryMs) {
          me.seen = now;
          changed = true;
        }
        if (tick(s, now)) changed = true;
        return changed ? s : null;
      });
      // Who's connected changes with the clock alone, so send it all every few seconds anyway.
      const fresh = Number(input.full) === 1;
      if (Number.isFinite(since) && since === result.version && !fresh) return res.status(200).json({ same: true, version: result.version, now: Date.now() });
      return send(result);
    }

    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      return res.status(405).json({ error: "Use GET or POST." });
    }

    const action =
      input.op === "join"
        ? { type: "join", name: input.name, avatar: input.avatar, color: input.color, account: input.account }
        : input.action;
    if (!action || typeof action !== "object") return res.status(400).json({ error: "Unknown move." });
    const now = Date.now();
    const result = await update(db, code, (state) => act(state, player, action, { now }));
    return send(result);
  } catch (error) {
    if (error instanceof GameError) return res.status(400).json({ error: error.message });
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
    throw error;
  }
}
