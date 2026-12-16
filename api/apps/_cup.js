import { randomInt } from "node:crypto";

import { sql } from "../plan/_db.js";
import { act, newGame, tick, view, GameError, GAME_CODE, cleanCode, cleanName } from "../../src/features/cup/model/game.js";

// /api/apps/cup — live CupFox games (db/migrations/025).
//   GET  ?game=&player=&v=      the game as this player sees it;
//                               { same: true } when nothing changed since v
//   POST { op: "create", player, name, wind }       a new game and its code
//   POST { op: "join"|"act", game, player, name, action }
//
// The invite link carries the game's code, which is long and random, so the
// link itself is the way in. Phones poll about once a second. Each move reads
// the game, applies it with the shared rules (the server decides where every
// ball lands), and writes it back only if nobody else wrote in between.

const ID = /^[A-Za-z0-9_-]{8,64}$/;
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const newCode = () => Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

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
  const rows = await db`select state, version from public.cup_games where code = ${code}`;
  if (!rows.length) throw new HttpError(404, "That game link has expired or isn't right. Start a new game.");
  return rows[0];
}

async function update(db, code, change) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await load(db, code);
    const next = change(row.state);
    if (!next) return { state: row.state, version: row.version };
    const done = await db`
      update public.cup_games set state = ${JSON.stringify(next)}::jsonb, version = version + 1, updated_at = now()
      where code = ${code} and version = ${row.version} returning version`;
    if (done.length) return { state: next, version: done[0].version };
    await new Promise((r) => setTimeout(r, 30 + Math.random() * 80));
  }
  throw new HttpError(409, "Two moves landed at once. Try that again.");
}

export default async function cup(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const db = sql();
  if (!db) return res.status(503).json({ error: "CupFox isn't set up on this server yet." });

  const input = req.method === "GET" ? req.query : readBody(req);
  const player = String(input.player ?? "");
  if (!ID.test(player)) return res.status(400).json({ error: "Reload the page and try again." });
  const send = ({ state, version }) => res.status(200).json({ version, now: Date.now(), game: view(state, player, Date.now()) });

  try {
    if (req.method === "POST" && input.op === "create") {
      const name = cleanName(input.name);
      if (!name) return res.status(400).json({ error: "Type your name." });
      // Old games go after two weeks; this keeps the table small.
      await db`delete from public.cup_games where updated_at < now() - interval '14 days'`;
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = newCode();
        const state = newGame({ code, hostId: player, hostName: name, now: Date.now(), seed: randomInt(1, 2 ** 31), wind: input.wind });
        const rows = await db`
          insert into public.cup_games (code, state) values (${code}, ${JSON.stringify(state)}::jsonb)
          on conflict (code) do nothing returning version`;
        if (rows.length) return send({ state, version: rows[0].version });
      }
      throw new HttpError(503, "Couldn't start a game. Try again.");
    }

    const code = cleanCode(input.game);
    if (!GAME_CODE.test(code)) return res.status(400).json({ error: "That game link isn't right." });

    if (req.method === "GET") {
      const since = Number(input.v);
      const now = Date.now();
      const result = await update(db, code, (state) => {
        const i = state.players.findIndex((p) => p?.id === player);
        // A throw waiting on the other player moves on once their time is up.
        const ticked = tick(state, now);
        // Note when each phone was last here, now and then, so the other
        // player can see if someone's gone quiet.
        if (i < 0 || now - (state.players[i].seen ?? 0) < 15000) return ticked;
        const s = ticked ?? structuredClone(state);
        s.players[i].seen = now;
        return s;
      });
      if (Number.isFinite(since) && since === result.version) return res.status(200).json({ same: true, version: result.version, now: Date.now() });
      return send(result);
    }

    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      return res.status(405).json({ error: "Use GET or POST." });
    }

    const action = input.op === "join" ? { type: "join", name: input.name } : input.action;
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
