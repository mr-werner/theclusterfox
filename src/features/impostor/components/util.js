import { useEffect, useState } from "react";

import { COLORS } from "../model/config.js";

export const colorHex = (id) => COLORS.find((c) => c.id === id)?.hex ?? COLORS[0].hex;

export const inviteLink = (code) => `${window.location.origin}/impostor?room=${code}`;

export function names(list) {
  return list.length <= 2 ? list.join(" and ") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
}

/** Seconds left on the server's clock, refreshed a few times a second. */
export function useSecondsLeft(endsAt, serverNow) {
  const [, setBeat] = useState(0);
  useEffect(() => {
    if (!endsAt) return undefined;
    const id = setInterval(() => setBeat((b) => b + 1), 200);
    return () => clearInterval(id);
  }, [endsAt]);
  return endsAt ? Math.max(0, (endsAt - serverNow()) / 1000) : null;
}
