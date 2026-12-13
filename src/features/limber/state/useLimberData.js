import { useCallback, useEffect, useState } from "react";

import { useAccountSync } from "../../../lib/useAccountSync";
import { cleanResult, emptyData, loadData, MAX_RESULTS, normalizeData, saveData, STORAGE_KEY } from "./limberStore";

const stamp = d => ({ ...d, updatedAt: new Date().toISOString() });

export function useLimberData() {
  const [data, setData] = useState(loadData);

  useEffect(() => saveData(data), [data]);

  // Keep two open tabs in step.
  useEffect(() => {
    const onStorage = e => {
      if (e.key !== STORAGE_KEY || e.newValue === null) return;
      try {
        setData(normalizeData(JSON.parse(e.newValue)));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const change = useCallback(fn => setData(d => stamp(normalizeData(fn(d)))), []);

  const setPrefs = useCallback(p => change(d => ({ ...d, prefs: { ...d.prefs, ...p } })), [change]);

  const logRoutine = useCallback((day, routineId, minutes) =>
    change(d => {
      const e = d.log[day] ?? { routines: [], minutes: 0 };
      if (e.routines.includes(routineId)) return d;
      return { ...d, log: { ...d.log, [day]: { routines: [...e.routines, routineId], minutes: e.minutes + minutes } } };
    }), [change]);

  const unlogRoutine = useCallback((day, routineId) =>
    change(d => {
      const e = d.log[day];
      if (!e) return d;
      const log = { ...d.log };
      const routines = e.routines.filter(r => r !== routineId);
      if (routines.length) log[day] = { ...e, routines };
      else delete log[day];
      return { ...d, log };
    }), [change]);

  const addResult = useCallback(r => {
    const clean = cleanResult({ ...r, id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}` });
    if (!clean) return null;
    change(d => ({ ...d, results: [clean, ...d.results].slice(0, MAX_RESULTS) }));
    return clean;
  }, [change]);

  const deleteResult = useCallback(id => change(d => ({ ...d, results: d.results.filter(r => r.id !== id) })), [change]);

  const syncStatus = useAccountSync("limber_user_data", data, doc => setData(normalizeData(doc)), emptyData());

  return { data, syncStatus, setPrefs, logRoutine, unlogRoutine, addResult, deleteResult };
}
