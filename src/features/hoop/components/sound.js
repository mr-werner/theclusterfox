// Little arcade sounds made on the fly, so nothing has to download. Phones
// only allow sound after a tap, so the first touch unlocks it.
let ctx = null;
let noise = null;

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

// A short burst of filtered noise: the net.
function hiss(start, length, freq, gain) {
  if (!ctx) return;
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = 0.8;
  const g = ctx.createGain();
  const t0 = ctx.currentTime + start;
  g.gain.setValueAtTime(0.001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + length);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + length + 0.05);
}

export const swishSound = () => hiss(0, 0.32, 3200, 0.35);
export const rimSound = () => {
  tone(780, 0, 0.18, "square", 0.05);
  tone(1170, 0.005, 0.14, "triangle", 0.06);
};
export const boardSound = () => tone(140, 0, 0.12, "sine", 0.3, 90);
export const bounceSound = () => tone(110, 0, 0.1, "sine", 0.22, 70);
export const tickSound = () => tone(1320, 0, 0.06, "square", 0.05);
export function threeSound() {
  tone(660, 0, 0.12, "square", 0.06);
  tone(880, 0.12, 0.12, "square", 0.06);
  tone(1320, 0.24, 0.25, "square", 0.06);
}
export const buzzerSound = () => {
  tone(196, 0, 1.0, "sawtooth", 0.09);
  tone(201, 0, 1.0, "square", 0.05);
};
export function startSound() {
  tone(880, 0, 0.18, "square", 0.06);
}
export function cheerSound() {
  [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.3, "triangle", 0.12));
}
