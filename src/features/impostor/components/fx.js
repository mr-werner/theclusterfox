// Optional sounds and buzzes, made on the fly so nothing downloads. Both can
// be turned off, and both stay off until the first tap (phones require it).
import { read, write } from "../state/useRoom.js";

const PREFS_KEY = "impostor-fx-v1";
let prefs = { sound: true, vibrate: true, ...(typeof window !== "undefined" ? read(PREFS_KEY) : null) };
const listeners = new Set();

export const getPrefs = () => prefs;
export function setPrefs(next) {
  prefs = { ...prefs, ...next };
  write(PREFS_KEY, prefs);
  for (const fn of listeners) fn(prefs);
}
export function onPrefs(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

let ctx = null;
export function unlockSound() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq, start, length, type = "sine", gain = 0.18, slideTo = null) {
  if (!ctx || !prefs.sound) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  const t0 = ctx.currentTime + start;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + length);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + length + 0.05);
}

export function buzz(pattern) {
  if (!prefs.vibrate) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // no vibration here
  }
}

export const sfx = {
  tap() {
    tone(660, 0, 0.06, "triangle", 0.08);
  },
  tick() {
    tone(1200, 0, 0.05, "square", 0.05);
  },
  deal() {
    for (let i = 0; i < 4; i++) tone(300 + i * 90, i * 0.09, 0.08, "triangle", 0.1);
    buzz(30);
  },
  submit() {
    tone(520, 0, 0.09, "sine", 0.14);
    tone(780, 0.08, 0.14, "sine", 0.14);
    buzz(20);
  },
  phase() {
    tone(392, 0, 0.16, "triangle", 0.14);
    tone(587, 0.12, 0.2, "triangle", 0.14);
    buzz([25, 40, 25]);
  },
  timeUp() {
    tone(220, 0, 0.35, "sawtooth", 0.12, 140);
    buzz([120, 60, 120]);
  },
  drumroll() {
    for (let i = 0; i < 18; i++) tone(110 + (i % 2) * 8, i * 0.09, 0.07, "triangle", 0.06 + i * 0.006);
  },
  good() {
    tone(523, 0, 0.14, "square", 0.1);
    tone(659, 0.12, 0.14, "square", 0.1);
    tone(784, 0.24, 0.3, "square", 0.1);
    buzz([60, 40, 160]);
  },
  bad() {
    tone(392, 0, 0.18, "sawtooth", 0.09, 330);
    tone(311, 0.18, 0.4, "sawtooth", 0.09, 262);
    buzz([200]);
  },
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.3, "triangle", 0.14));
    tone(1046, 0.6, 0.6, "triangle", 0.14);
    buzz([80, 60, 80, 60, 200]);
  },
};
