// Little sounds made on the fly, so nothing has to download. Phones only
// allow sound after a tap, so the first touch in the game unlocks it.
let ctx = null;

export function unlockSound() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq, start, length, type = "sine", gain = 0.2, slide = null) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  const t0 = ctx.currentTime + start;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + length);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + length);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + length + 0.05);
}

export const whooshSound = () => tone(500, 0, 0.25, "triangle", 0.05, 160);
export const rimSound = () => {
  tone(2400, 0, 0.12, "triangle", 0.1);
  tone(3100, 0.01, 0.08, "sine", 0.05);
};
export const bounceSound = () => tone(330, 0, 0.07, "square", 0.06, 180);
export function plopSound() {
  tone(220, 0, 0.18, "sine", 0.3, 90);
  tone(640, 0.04, 0.12, "triangle", 0.08, 300);
  try {
    navigator.vibrate?.(40);
  } catch {
    // no vibration here
  }
}
export function winSound() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, "triangle", 0.15));
}
export const turnSound = () => tone(880, 0, 0.1, "sine", 0.08);
export function gulpSound() {
  tone(180, 0, 0.12, "sine", 0.2, 120);
  tone(160, 0.16, 0.12, "sine", 0.2, 110);
}
