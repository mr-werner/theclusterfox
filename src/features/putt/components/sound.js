// Little course sounds made on the fly, so nothing has to download. Phones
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

/** The putter meeting the ball; a harder stroke clicks louder. */
export function puttSound(power = 0.5) {
  burst({ length: 0.05, freq: 2600, q: 2, gain: 0.12 + power * 0.25 });
  tone(1250, 0, 0.06, 0.04 + power * 0.06, "square");
}

/** What the ball does on the way: a wall, a post, a pinball bumper… */
export function eventSound(kind, s = 1) {
  if (kind === "wall" || kind === "post") {
    burst({ length: 0.07, freq: kind === "post" ? 1500 : 900, q: 1.5, gain: 0.05 + s * 0.3 });
  } else if (kind === "bumper") {
    tone(520, 0, 0.12, 0.14, "square");
    tone(780, 0.04, 0.14, 0.1, "square");
  } else if (kind === "cup") {
    // The rattle and plunk of the cup.
    burst({ length: 0.06, freq: 1800, q: 3, gain: 0.2 });
    burst({ start: 0.07, length: 0.05, freq: 1500, q: 3, gain: 0.16 });
    tone(196, 0.13, 0.22, 0.22, "sine");
  } else if (kind === "lip") {
    burst({ length: 0.05, freq: 2200, q: 3, gain: 0.12 });
  } else if (kind === "splash") {
    burst({ length: 0.6, freq: 900, q: 0.6, gain: 0.3 });
    burst({ start: 0.05, length: 0.4, freq: 2400, q: 0.8, gain: 0.12 });
  } else if (kind === "fall") {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    const t0 = ctx.currentTime;
    o.frequency.setValueAtTime(900, t0);
    o.frequency.exponentialRampToValueAtTime(120, t0 + 0.8);
    g.gain.setValueAtTime(0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.85);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + 0.9);
  } else if (kind === "portal") {
    [880, 1320, 1760].forEach((f, i) => tone(f, i * 0.04, 0.12, 0.06, "sine"));
  } else if (kind === "jump") {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const t0 = ctx.currentTime;
    o.frequency.setValueAtTime(220, t0);
    o.frequency.exponentialRampToValueAtTime(880, t0 + 0.25);
    g.gain.setValueAtTime(0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + 0.35);
  } else if (kind === "land") {
    burst({ length: 0.08, freq: 300, q: 1, gain: 0.1 + s * 0.2, type: "lowpass" });
  }
}

/** A little fanfare when a ball drops; bigger for a hole in one. */
export function cheerSound(big) {
  const notes = big ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
  notes.forEach((f, i) => tone(f, i * 0.09, 0.25));
}

/** A soft pop when a chat message comes in. */
export function chatSound() {
  tone(880, 0, 0.08, 0.05, "sine");
}
