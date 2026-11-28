// Following a real instrument note by note through the microphone.
//
//   const listen = createNoteListener();
//   // every mic frame (from startMic):
//   const struck = listen.update(frame, expectedMidis, { ignore, masked, quiet });
//
// A microphone hears a note for as long as it rings, so "is C sounding?" is
// the wrong question for play-along: a C you played a second ago is still
// sounding when the song asks for the next C. This listener only reports a
// note at the moment it is struck: its own energy jumps (a new key press, or
// the same key played again), or the whole sound gets a sharp attack and the
// pitch tracker agrees on the note. A note still ringing from before never
// counts twice.
//
// expected: the midis worth listening for right now. Only these are judged,
//   which keeps noise and overtones from turning into wrong notes.
// ignore: midis the app itself is playing through the speakers right now.
//   They're skipped, and have to die away before they can count for you.
// masked: overtones of a note the app has just started. Skipped while its
//   sound builds up; after that you only need to play over it.
// (selfSounds() below works both out from what the app is playing.)
// quiet: true while the app makes a sound of its own (a metronome click), so
//   that sound's attack isn't taken for a key press.
//
// Pure JS, no browser APIs: the tests feed it made-up audio.

const HISTORY = 10; // frames kept (~250 ms at 40 frames a second)
const BASE_FROM = 9; // energy "before" is the quietest of frames n-9 .. n-3
const BASE_TO = 3;
const RISE = 2.5; // a note's own energy must jump this much to be a new strike
const MIN_REL = 0.25; // and stand at least this high in the frame's spectrum
const ATTACK = 1.5; // a whole-sound attack: the last 25 ms this much louder
const ATTACK_FRAMES = 4; // an attack still counts for this many frames
const BUMP = 1.25; // a smaller attack: enough when a ringing key is struck again
const BUMP_FRAMES = 8; // ...and its own energy climbs back up within this many frames
const RESTRIKE = 1.15; // by this much over where it was just before
const CONFIRM = 2; // frames in a row a strike must hold before it counts
const CHANGE = 1.3; // across an attack, a struck note's own energy changes at least this much
const MIN_OWN = 0.08; // ...and stands at least this high on its own key
// Notes whose sound spills onto note m: the ones m is an overtone of (an
// octave, a twelfth, two octaves... below), and the octave above, which
// carries low notes and which the pitch tracker can't tell from m.
const RELATED = [-12, -19, -24, -28, -31, 12];

export function createNoteListener() {
  const hist = []; // per frame: Float32Array(128) of note energies
  const fired = new Map(); // midi -> { frame, at, peak, faded, with } for the last time it counted (at: the strike's frame; with: the notes listened for alongside it)
  const pending = new Map(); // midi -> frames in a row it has looked struck
  let n = 0;
  let floor = null;
  let lastAttack = -Infinity;
  let lastBump = -Infinity;
  let sounding = new Set();

  const contrast = (E, m) => {
    const c = (j) => (E[j] ?? 0) - ((E[j - 1] ?? 0) + (E[j + 1] ?? 0)) / 2;
    return m < 48 ? Math.max(c(m), c(m + 12) * 0.9) : c(m);
  };
  // Something already counted is ringing on note m's key: that key itself,
  // or an overtone of a lower note.
  const busy = (m, others = false) => {
    for (const d of others ? [-12, -19, -24, -28, -31] : [0, -12, -19, -24, -28, -31]) {
      const r = fired.get(m + d);
      if (r && !r.faded) return true;
    }
    return false;
  };
  const energyOf = (E, m) => (m < 48 ? Math.max(E[m] ?? 0, (E[m + 12] ?? 0) * 0.9) : E[m] ?? 0);

  function update(frame, expected = [], { ignore, masked, quiet = false } = {}) {
    n++;
    const struck = [];
    const s = frame?.spectrum;
    if (!s) {
      pending.clear();
      sounding = new Set();
      return struck;
    }
    const peak = frame.peak ?? 1;
    const E = new Float32Array(128);
    for (let i = 0; i < 128; i++) E[i] = s[i] * peak;

    // Noise floor: drops to quiet moments quickly and climbs only very
    // slowly (over a minute or so), so a noisy room raises the bar but a long
    // run of notes ringing into each other doesn't.
    const level = frame.level ?? 0;
    floor = floor == null ? Math.min(level, 0.01) : level < floor ? floor * 0.7 + level * 0.3 : floor + (level - floor) * 0.0004;
    const loud = level > Math.max(0.005, floor * 2);
    if (!quiet && loud && (frame.attack ?? 1) >= ATTACK) lastAttack = n;
    if (!quiet && loud && (frame.attack ?? 1) >= BUMP && n - lastBump > 2) lastBump = n;

    const want = [...new Set(expected)];
    const wantSet = new Set(want);
    let heldOver = false;
    for (const f of fired.values()) if (!f.faded && !f.self) heldOver = true;
    const next = new Set();
    for (const m of want) {
      if (ignore?.has(m)) {
        // Treat it like a strike someone else made: it has to die away (or
        // be struck again) before it can count for you.
        pending.delete(m);
        if (present(frame, m, 2)) {
          const e = energyOf(E, m);
          const f = fired.get(m);
          if (!f || f.faded || f.frame < n - 1) fired.set(m, { frame: n, at: n, peak: Math.max(e, f && !f.faded ? f.peak : 0), faded: false, with: NONE, self: true });
          else f.frame = n;
        }
        continue;
      }
      if (masked?.has(m)) {
        pending.delete(m);
        continue;
      }
      // While a note already counted still rings, the pitch tracker's one
      // pitch says little against this one: it names the ringing note, or
      // what the two make together (E2 ringing under a new B2 reads as E1).
      // Without that check, a low note has to peak on its own key instead,
      // or the ringing note's spill onto the key next door would pass.
      const local = !heldOver || m >= 48 || (s[m] ?? 0) >= Math.max(s[m - 1] ?? 0, s[m + 1] ?? 0);
      if (!loud || !local || !present(frame, m, heldOver ? 2 : want.length, ignore)) {
        pending.delete(m);
        continue;
      }
      next.add(m);
      const f = fired.get(m);
      // The last strike that could be sounding on this note: its own, or a
      // related note's (C4 just struck puts energy on C5 and makes the pitch
      // tracker say "C"), unless the two were asked for together as a chord.
      // Nothing that happened up to then can count as a strike of this note.
      let last = f ? f.frame : -Infinity;
      let rel = null; // the related note, while its own sound is still building up
      for (const d of RELATED) {
        const r = fired.get(m + d);
        if (!r || n - r.at > HISTORY || r.with.has(m)) continue;
        if (r.at > last) last = r.at;
        if (!rel || r.at > rel.at) rel = { midi: m + d, at: r.at };
      }
      // A loudness attack belongs to whatever key made it: once that key has
      // counted, the same attack can't count again for a note that wasn't
      // asked for alongside it (G struck while C still rings is not a C).
      let taken = last;
      for (const [k, r] of fired) if (k !== m && !r.self && n - r.at <= HISTORY && !r.with.has(m) && r.at > taken) taken = r.at;
      // While it builds up, so does its spill onto this note, so a strike of
      // this note shows as a rise against it rather than on its own.
      // A low note is heard on its octave above as well, unless something
      // else is ringing there (that key, or an overtone of a lower note:
      // E2 rings on B3, where B2 would be heard): then only its own key
      // tells whether it was struck.
      const own = m < 48 && busy(m + 12) ? (h) => h[m] ?? 0 : (h) => energyOf(h, m);
      const against = (h) => (rel ? own(h) / Math.max(energyOf(h, rel.midi), 1e-12) : own(h));
      // Energy before the strike, never looking back past the last time this
      // note counted, so one strike can't count again as it rings on.
      let base = Infinity;
      const from = Math.max(n - BASE_FROM, last + 1);
      for (let k = from; k <= n - BASE_TO; k++) {
        const h = hist[hist.length - (n - k)];
        if (h) base = Math.min(base, against(h));
      }
      const now = energyOf(E, m);
      // A rise only counts once the last strike of this key has died away;
      // until then its energy is still building up in the long window.
      // A quick repeat shows up as a fresh attack instead.
      // The note has to stand out on its own key too: a rise in a near-empty
      // bin under a louder note an octave up is leakage, not a strike.
      let rose = (!f || f.faded) && base !== Infinity && against(E) > base * RISE + 1e-9 && own(s) >= MIN_REL;
      // Struck again while still ringing: a bump in loudness, then this
      // note's energy climbing back up from where it was just before.
      if (!rose && n - lastBump <= BUMP_FRAMES && lastBump > taken + 2) {
        // Measured against the keys either side, so the broadband knock of
        // some other key landing on this note's bins doesn't count.
        const before = hist[hist.length - (n - (lastBump - 1))];
        if (before && contrast(E, m) > contrast(before, m) * RESTRIKE + 1e-12) rose = true;
      }
      // A loudness attack, and the pitch tracker names this note (or its
      // octave). That can be another key landing while this note, or the one
      // an octave away, still rings (E2 ringing, any key struck, and the
      // tracker still says "E"), so then this note's own key must show the
      // strike as well: really there, and changed across the attack. Changed
      // either way: E3 lands on the same frequency as E2's overtone and can
      // as easily cancel it as add to it. (Not needed when it's this key
      // struck again: a restruck string rings about as loud as it already was.)
      let attacked = n - lastAttack <= ATTACK_FRAMES && lastAttack > taken + 1 && pitchAgrees(frame, m);
      const borrowed = busy(m, true) || (frame.midi !== m && fired.get(frame.midi)?.faded === false);
      if (attacked && borrowed) {
        const before = hist[hist.length - (n - (lastAttack - 1))];
        const was = own(before ?? E);
        const changed = own(E) > was * CHANGE + 1e-12 || own(E) * CHANGE < was - 1e-12;
        if (!before || !changed || own(s) < MIN_OWN) attacked = false;
      }
      if (rose || attacked) {
        const c = (pending.get(m) ?? 0) + 1;
        if (c >= CONFIRM) {
          struck.push(m);
          fired.set(m, { frame: n, at: n, peak: now, faded: false, with: wantSet });
          pending.delete(m);
        } else pending.set(m, c);
      } else if (pending.has(m)) {
        // It was rising last frame: let the energy keep building one more frame.
        const c = pending.get(m) + 1;
        if (c >= CONFIRM && now > 0) {
          struck.push(m);
          fired.set(m, { frame: n, at: n, peak: now, faded: false, with: wantSet });
          pending.delete(m);
        } else pending.set(m, c);
      }
    }
    for (const m of pending.keys()) if (!want.includes(m)) pending.delete(m);
    for (const [m, f] of fired) {
      const e = energyOf(E, m);
      if (e > f.peak) f.peak = e;
      else if (e < f.peak * 0.25) f.faded = true;
    }

    hist.push(E);
    if (hist.length > HISTORY) hist.shift();
    sounding = next;
    return struck;
  }

  return {
    update,
    /** Expected notes heard in the last frame (struck or still ringing). */
    get sounding() {
      return sounding;
    },
    reset() {
      hist.length = 0;
      fired.clear();
      pending.clear();
      lastAttack = -Infinity;
      lastBump = -Infinity;
      sounding = new Set();
    },
  };
}

const NONE = new Set();

/** Is note m in this frame at all (struck now or ringing)? */
export function present(frame, m, groupSize = 1, ignore) {
  const s = frame.spectrum;
  const f = s[m] ?? 0;
  const h = s[m + 12] ?? 0;
  // Low piano notes have a weak fundamental; their octave overtone carries them.
  const rel = m < 48 ? Math.max(f, h * 0.9) : Math.max(f, h * 0.5);
  if (rel < MIN_REL) return false;
  // A note is a few sharp peaks; a knock, a click or a voice's hiss lifts
  // the whole spectrum. Ask for the note to stand well above the typical key.
  if (rel < 4 * spread(s)) return false;
  // The energy has to peak on this key, not leak from the one next door.
  if (m >= 48 && f < Math.max(s[m - 1] ?? 0, s[m + 1] ?? 0)) return false;
  // One note asked for, and the pitch tracker is sure it hears another: no.
  // (Unless the note itself dominates the spectrum: the tracker can lock onto
  // a ringing low note, or the app's own note, which may well be louder.)
  if (groupSize === 1 && f < 0.6 && frame.midi != null && !ignore?.has(frame.midi) && frame.clarity >= 0.8 && ((frame.midi - m) % 12 + 12) % 12 !== 0) return false;
  return true;
}

const spreads = new WeakMap();
/** The median energy across the keyboard's middle (C2 to E7) in this spectrum. */
function spread(s) {
  let v = spreads.get(s);
  if (v == null) {
    const a = Array.from(s.subarray(36, 101)).sort((x, y) => x - y);
    v = a[a.length >> 1];
    spreads.set(s, v);
  }
  return v;
}

/**
 * The pitch tracker names this note (or its octave). Only a single clear
 * pitch counts: when it can't name one (a chord, or notes ringing over each
 * other) the note has to show its own rise instead, because "the loudest
 * thing ringing" is not the same as "the key just struck".
 */
function pitchAgrees(frame, m) {
  return frame.midi != null && (frame.midi === m || frame.midi === m + 12 || frame.midi === m - 12);
}

/**
 * What to leave out while the app plays sounds of its own, for update():
 * each note it is playing (ignore), and, just after one starts, the
 * overtones the microphone picks up from it (masked).
 * sounds: [{ midi, at, until }] in ms; now in ms.
 */
export function selfSounds(sounds, now, { fresh = 400 } = {}) {
  const ignore = new Set();
  const masked = new Set();
  for (const x of sounds) {
    if (now > x.until) continue;
    ignore.add(x.midi);
    if (now - x.at < fresh) for (const k of [-12, 12, 19, 24, 28, 31]) masked.add(x.midi + k);
  }
  for (const m of ignore) masked.delete(m);
  return { ignore, masked };
}
