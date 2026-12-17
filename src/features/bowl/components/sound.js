// Little alley sounds made on the fly, so nothing has to download. Phones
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

function noiseBuffer() {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function burst({ start = 0, length, freq, q = 1, gain, type = "bandpass", loop = false }) {
  if (!ctx) return null;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  src.loop = loop;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  const t0 = ctx.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.02, length / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t0);
  src.stop(t0 + length + 0.05);
  return src;
}

function tone(freq, start, length, gain = 0.12, type = "triangle") {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  const t0 = ctx.currentTime + start;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + length);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + length + 0.05);
}

/** The low rumble of the ball going down the lane, for `seconds`. */
export function rollSound(seconds) {
  const src = burst({ length: seconds, freq: 140, q: 0.7, gain: 0.35, type: "lowpass", loop: true });
  return { stop: () => src?.stop?.() };
}

/** Pins clattering; louder the more of them go. */
export function crashSound(count = 1) {
  const g = Math.min(0.5, 0.12 + count * 0.04);
  burst({ length: 0.25, freq: 1800, q: 1.4, gain: g });
  burst({ start: 0.02, length: 0.4, freq: 700, q: 0.9, gain: g * 0.8 });
}

/** A little fanfare for a strike or spare. */
export function cheerSound(strike) {
  const notes = strike ? [523, 659, 784, 1047] : [523, 659, 784];
  notes.forEach((f, i) => tone(f, i * 0.09, 0.25));
}

/** A soft pop when a chat message comes in. */
export function chatSound() {
  tone(880, 0, 0.08, 0.05, "sine");
}
