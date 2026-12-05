import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import { LEVEL_IDS } from "../model/tools.js";

/** The learner's settings and a setter, shared by every exercise. */
export const DeutschPrefs = createContext({ prefs: { speak: true, rapid: false }, setPrefs: () => {} });
export const usePrefs = () => useContext(DeutschPrefs);

/**
 * The items the learner switched off (off: id → day), a setter
 * (setOff(ids, isOff)) and the missed list, shared by every practice.
 */
export const DeutschItems = createContext({ off: {}, setOff: () => {}, missed: {}, star: {}, setStar: () => {} });
export const useItems = () => useContext(DeutschItems);

/** Counts for one sitting: answered, right, run of right answers. */
export function useRun(onAnswer) {
  const [stats, setStats] = useState({ n: 0, ok: 0, run: 0, best: 0 });
  const record = useCallback(
    (q, ok) => {
      setStats(s => {
        const run = ok ? s.run + 1 : 0;
        return { n: s.n + 1, ok: s.ok + (ok ? 1 : 0), run, best: Math.max(s.best, run) };
      });
      onAnswer?.(q, ok);
    },
    [onAnswer],
  );
  return [stats, record];
}

/**
 * Moves on after an answer: straight away in Rapid mode when right,
 * otherwise when the learner clicks Next or presses Enter.
 */
export function useAdvance(next, { answered, ok, delay = 380 }) {
  const { prefs } = usePrefs();
  const timer = useRef(null);
  useEffect(() => {
    if (answered && ok && prefs.rapid) timer.current = setTimeout(next, delay);
    return () => clearTimeout(timer.current);
  }, [answered, ok, prefs.rapid, next, delay]);
  useEffect(() => {
    if (!answered) return undefined;
    const onKey = e => {
      if (e.key !== "Enter" || e.repeat) return;
      e.preventDefault();
      next();
    };
    // Let the Enter that submitted the answer finish first.
    const t = setTimeout(() => window.addEventListener("keydown", onKey), 60);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [answered, next]);
}

export const levelsBetween = (min, max) => LEVEL_IDS.slice(LEVEL_IDS.indexOf(min), LEVEL_IDS.indexOf(max) + 1);

