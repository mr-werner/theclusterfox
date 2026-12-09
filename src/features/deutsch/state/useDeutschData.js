import { useCallback, useEffect, useState } from "react";

import { useAccountSync } from "../../../lib/useAccountSync";
import { PASS_SCORE } from "../data/path.js";
import { emptyData, forgetMissed, setPlanStep, logTalk, setFav, loadData, setSaid, setStarred, normalizeData, recordAnswer, recordUnit, saveData, setItemsOff, setTrack, setTrackDone, STORAGE_KEY } from "./deutschStore";

const stamp = d => ({ ...d, updatedAt: new Date().toISOString() });

export function useDeutschData() {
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

  const change = useCallback(fn => setData(d => stamp(fn(d))), []);

  const answer = useCallback((q, correct, today) => change(d => recordAnswer(d, q, correct, today)), [change]);
  const finishUnit = useCallback((unitId, score, total, today) =>
    change(d => recordUnit(d, unitId, score, total, today, Math.ceil(total * (PASS_SCORE / 10)))), [change]);
  const markTrack = useCallback((track, isDone, today) => change(d => setTrackDone(d, track, isDone, today)), [change]);
  const goToTrack = useCallback(track => change(d => setTrack(d, track)), [change]);
  const setPrefs = useCallback(p => change(d => ({ ...d, prefs: { ...d.prefs, ...p } })), [change]);
  const setOff = useCallback((ids, isOff, today) => change(d => setItemsOff(d, ids, isOff, today)), [change]);
  const setStar = useCallback((ids, isStarred, today) => change(d => setStarred(d, ids, isStarred, today)), [change]);
  const forget = useCallback(keys => change(d => forgetMissed(d, keys)), [change]);
  const setMastered = useCallback((id, mastered, today) => change(d => setSaid(d, id, mastered, today)), [change]);
  const markStep = useCallback((day, id, done) => change(d => setPlanStep(d, day, id, done)), [change]);
  const addTalk = useCallback((day, minutes) => change(d => logTalk(d, day, minutes)), [change]);
  const toggleFav = useCallback((id, on, today) => change(d => setFav(d, id, on, today)), [change]);
  const resetAll = useCallback(() => change(() => emptyData()), [change]);

  const syncStatus = useAccountSync("deutsch_user_data", data, doc => setData(normalizeData(doc)), emptyData());

  return { data, syncStatus, answer, finishUnit, markTrack, goToTrack, setPrefs, setOff, setStar, forget, setMastered, markStep, addTalk, toggleFav, resetAll };
}
