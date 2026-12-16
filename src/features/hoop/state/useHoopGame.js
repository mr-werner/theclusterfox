import { useCallback, useEffect, useRef, useState } from "react";

// This phone's side of a HoopFox challenge: who you are, which game the link
// points at, polling the server about once a second, and sending moves.

const PLAYER_KEY = "hoopfox-player-v1";
const RECENT_KEY = "hoopfox-recent-v1";
export const NAME_KEY = "hoopfox-name-v1";
const API = "/api/apps/hoop";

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

/** Games this phone played lately, newest first: [{ code, vs, at }]. */
export const recentGames = () => (Array.isArray(read(RECENT_KEY)) ? read(RECENT_KEY) : []);
function remember(game) {
  if (!game || game.me < 0) return;
  const others = game.players.filter((p) => !p.you).map((p) => p.name);
  const vs = others.length ? others.join(", ") : null;
  const list = recentGames().filter((g) => g.code !== game.code);
  list.unshift({ code: game.code, vs, at: Date.now() });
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
    const error = new Error(data?.error || "Couldn't reach the challenge. Check your connection.");
    error.status = res.status;
    throw error;
  }
  return data;
}

export function useHoopGame(code) {
  const [game, setGame] = useState(null);
  const [error, setError] = useState(null);
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);
  const version = useRef(null);

  const take = useCallback((data) => {
    if (data?.game) {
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
      timer = setTimeout(poll, document.visibilityState === "visible" ? 900 : 5000);
    }
    poll();
    const wake = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        poll();
      }
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [code, take]);

  const create = useCallback(
    async ({ name, mode }) => {
      setBusy(true);
      setError(null);
      try {
        const data = await call("POST", { op: "create", player: playerId(), name, mode });
        take(data);
        return data.game.code;
      } catch (e) {
        setError(e.message);
        return null;
      } finally {
        setBusy(false);
      }
    },
    [take],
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

  // Shots go one after another, in order, so the server sees them as they
  // were taken even if the network bunches them up. A shot that can't get
  // through is tried twice more.
  const queue = useRef(Promise.resolve());
  const shoot = useCallback(
    (at, swipe) => {
      queue.current = queue.current.then(async () => {
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const data = await call("POST", { game: code, player: playerId(), op: "act", action: { type: "shot", at, swipe } });
            take(data);
            return;
          } catch (e) {
            if (e.status && e.status < 500) {
              setError(e.message); // the server said no: nothing to retry
              return;
            }
            await new Promise((r) => setTimeout(r, 300));
          }
        }
      });
      return queue.current;
    },
    [code, take],
  );
  /** Wait for every shot to land on the server, then do `action`. */
  const after = useCallback((action) => (queue.current = queue.current.then(() => send(action))), [send]);

  return { game, error, setError, offline, busy, gone, create, join, send, shoot, after };
}
