import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { act, newGame, view } from "../model/game.js";

// This phone's side of a PuttFox game: who you are, which game the link
// points at, polling the server a few times a second, and sending moves.
// Practice runs the same rules right here on the phone (useLocalGame).

const PLAYER_KEY = "puttfox-player-v1";
const RECENT_KEY = "puttfox-recent-v1";
export const NAME_KEY = "puttfox-name-v1";
const API = "/api/apps/putt";

export function read(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}
export function write(key, value) {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked: the game still works until the page reloads.
  }
}

let memoryPlayer = null;
export function playerId() {
  let id = read(PLAYER_KEY) || memoryPlayer;
  if (!id) {
    id = (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`).replace(/[^A-Za-z0-9_-]/g, "");
    write(PLAYER_KEY, id);
  }
  memoryPlayer = id;
  return id;
}

/** Games this phone played lately, newest first: [{ code, with, at }]. */
export const recentGames = () => (Array.isArray(read(RECENT_KEY)) ? read(RECENT_KEY) : []);
function remember(game) {
  if (!game || game.me < 0) return;
  const others = game.players.filter((p) => !p.you).map((p) => p.name);
  const list = recentGames().filter((g) => g.code !== game.code);
  const prev = recentGames().find((g) => g.code === game.code);
  const names = others.length ? others.join(", ") : null;
  if (prev && prev.with === names) return; // nothing new to save
  list.unshift({ code: game.code, with: names, at: Date.now() });
  write(RECENT_KEY, list.slice(0, 5));
}

async function call(method, body, query) {
  const url = method === "GET" ? `${API}?${new URLSearchParams(query)}` : API;
  const res = await fetch(url, {
    method,
    headers: method === "GET" ? undefined : { "Content-Type": "application/json" },
    body: method === "GET" ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // fall through
  }
  if (!res.ok) {
    const error = new Error(data?.error || "Couldn't reach the game. Check your connection.");
    error.status = res.status;
    throw error;
  }
  return data;
}

export function usePuttGame(code) {
  const [game, setGame] = useState(null);
  const [error, setError] = useState(null);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);
  const version = useRef(null);
  const kick = useRef(null);

  const take = useCallback((data) => {
    // Answers can cross on the network: never step back to an older game.
    if (data?.game && (version.current == null || data.version >= version.current)) {
      version.current = data.version;
      setGame(data.game);
      remember(data.game);
    }
  }, []);

  useEffect(() => {
    // The page remounts this hook for each game code, so state starts fresh.
    if (!code) return undefined;
    let stop = false;
    let timer = null;
    async function poll() {
      if (stop) return;
      clearTimeout(timer);
      try {
        const data = await call("GET", null, { game: code, player: playerId(), v: version.current ?? "" });
        if (stop) return;
        take(data);
        setOffline(false);
      } catch (e) {
        if (stop) return;
        if (e.status === 404 || e.status === 400) {
          setError(e.message);
          setGone(true);
          return;
        }
        setOffline(true);
      }
      clearTimeout(timer);
      timer = setTimeout(poll, document.visibilityState === "visible" ? 700 : 5000);
    }
    kick.current = poll;
    poll();
    const wake = () => {
      if (document.visibilityState === "visible") poll();
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [code, take]);

  const create = useCallback(
    async ({ name, course }) => {
      setBusy(true);
      setError(null);
      try {
        const data = await call("POST", { op: "create", player: playerId(), name, course });
        return data.game.code;
      } catch (e) {
        setError(e.message);
        return null;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const post = useCallback(
    async (body) => {
      setError(null);
      try {
        const data = await call("POST", { game: code, player: playerId(), ...body });
        take(data);
        return data.game;
      } catch (e) {
        setError(e.message);
        return null;
      }
    },
    [code, take],
  );

  const join = useCallback(
    async (name) => {
      setBusy(true);
      try {
        return await post({ op: "join", name });
      } finally {
        setBusy(false);
      }
    },
    [post],
  );
  const send = useCallback((action) => post({ op: "act", action }), [post]);

  // A putt is tried again if the network drops it; the putt number makes
  // sure the server only counts it once.
  const puttBall = useCallback(
    async (n, shot) => {
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const data = await call("POST", { game: code, player: playerId(), op: "act", action: { type: "putt", n, shot } });
          take(data);
          return data.game;
        } catch (e) {
          if (e.status && e.status < 500) {
            // Already counted (the first try got through): just catch up.
            if (/already taken/.test(e.message)) kick.current?.();
            else setError(e.message);
            return null;
          }
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
        }
      }
      setError("Couldn't send that putt. Check your connection.");
      return null;
    },
    [code, take],
  );

  return { game, error, setError, offline, busy, gone, create, join, send, puttBall, online: true };
}

/** Practice: the same game, one golfer, all on this phone. */
const ME = "practice-me";
export function useLocalGame(name, course) {
  const [state, setState] = useState(() => {
    const now = Date.now();
    return act(newGame({ code: "practice", hostId: ME, hostName: name || "You", now, course }), ME, { type: "start" }, { now });
  });
  const game = useMemo(() => view(state, ME), [state]);
  const send = useCallback(
    async (action) => {
      const next = act(state, ME, action, { now: Date.now() });
      setState(next);
      return view(next, ME);
    },
    [state],
  );
  const puttBall = useCallback((n, shot) => send({ type: "putt", n, shot }), [send]);
  return { game, error: null, setError: () => {}, offline: false, busy: false, gone: false, send, puttBall, online: false };
}
