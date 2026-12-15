// KeysFox: songs add up, arrangements thin out, the engine judges fairly.
import assert from 'node:assert/strict';
import { SONGS, songById, CATEGORIES, NEW_SONGS, isNewSong } from '../data/songs.js';
import { buildWritten, draftOf, blankDraft } from '../model/compose.js';
import { arrange, barCount, barAt, fromImport, keyRange, songBeats, LEVELS } from '../model/song.js';
import { Engine, starsFor } from '../model/engine.js';
import { layoutStaff } from '../model/notation.js';
import { barIndexAt, barPosAt, dragAnchor, lastBar, loopBeats, loopFromBars, loopFromBeats } from '../model/loop.js';
import { planItems, launchTargets } from '../model/planLink.js';
import { normalizeData, addRun, emptyData } from '../state/keysStore.js';
import { parseMidi, writeMidi } from '../../../lib/music/midi.js';

assert(SONGS.length >= 15);
assert.equal(new Set(SONGS.map(s => s.id)).size, SONGS.length);
const cats = new Set(CATEGORIES.map(c => c.id));
for (const s of SONGS) {
  assert(s.tags.every(t => cats.has(t)), `${s.id} categories`);
  assert(s.notes.length > 10, `${s.id} has notes`);
  for (const h of ['R', 'L']) assert(s.notes.some(n => n.hand === h), `${s.id} ${h} hand`);
  const ends = ['R', 'L'].map(h => Math.max(...s.notes.filter(n => n.hand === h).map(n => n.t + n.d)));
  assert(Math.abs(ends[0] - ends[1]) <= 1, `${s.id} hands end together (${ends})`);
  const [lo, hi] = keyRange(s);
  assert(s.notes.every(n => n.midi >= lo && n.midi <= hi));
  assert(barCount(s) >= 4);
  // Each level is playable, and easier levels have fewer notes.
  const counts = LEVELS.map(l => arrange(s, l.id).notes.length);
  assert(counts[0] <= counts[1] && counts[1] <= counts[2], `${s.id} levels ${counts}`);
  assert(counts[0] > 0);
  const easy = arrange(s, 'easy');
  const onsetsR = new Map();
  for (const n of easy.notes.filter(n => n.hand === 'R')) onsetsR.set(n.t, (onsetsR.get(n.t) ?? 0) + 1);
  assert([...onsetsR.values()].every(c => c === 1), `${s.id} easy right hand is one note at a time`);
  // Sheet music lays out without throwing and puts every note somewhere.
  for (const hand of ['R', 'L']) {
    const staff = layoutStaff(s, hand);
    assert(staff.heads.length >= s.notes.filter(n => n.hand === hand).length, `${s.id} ${hand} heads`);
    assert(staff.heads.every(h => Number.isFinite(h.pos) && Number.isFinite(h.x)));
  }
}
assert.equal(barAt(songById.get('happy-birthday'), 0.5), 0, 'pickup bar');
assert.equal(barAt(songById.get('happy-birthday'), 1), 1);

// Playing a song perfectly in both modes.
for (const id of ['twinkle', 'fur-elise', 'prelude-c']) {
  const song = songById.get(id);
  for (const mode of ['wait', 'play']) {
    const eng = new Engine(song, { mode, hands: 'both' });
    let guard = 0;
    const dt = 1 / 120;
    while (!eng.finished && guard++ < 200000) {
      eng.tick(dt);
      for (const n of eng.expected()) if (Math.abs(n.t - eng.beat) < 0.02 || (mode === 'wait' && eng.waiting)) eng.press(n.midi);
    }
    assert(eng.finished, `${id} ${mode} finishes`);
    const st = eng.stats();
    assert.equal(st.hit, st.total, `${id} ${mode}: all ${st.total} hit (missed ${st.missed})`);
    assert.equal(starsFor(st), 3);
  }
}
// Not playing in play mode misses everything; the other hand plays itself.
{
  const eng = new Engine(songById.get('mary'), { mode: 'play', hands: 'R' });
  let autos = 0;
  while (!eng.finished) for (const e of eng.tick(0.02)) if (e.type === 'auto') autos++;
  assert.equal(autos, songById.get('mary').notes.filter(n => n.hand === 'L').length);
  assert.equal(eng.stats().hit, 0);
  assert.equal(eng.stats().missed, eng.stats().total);
}
// Wait mode never moves past an unplayed note, and wrong keys count.
{
  const eng = new Engine(songById.get('twinkle'), { mode: 'wait', hands: 'R' });
  for (let i = 0; i < 600; i++) eng.tick(0.02);
  assert.equal(eng.beat, 0, 'waits on the first note');
  assert.equal(eng.press(61).type, 'wrong');
  assert.equal(eng.press(60).type, 'hit');
  for (let i = 0; i < 100; i++) eng.tick(0.02);
  assert.equal(eng.beat, 1);
}
// Wait mode with the microphone: it listens for the next note even before the
// song reaches it, because a mic only hears a key at the moment it's struck.
{
  const eng = new Engine(songById.get('twinkle'), { mode: 'wait', hands: 'R', countIn: 0 });
  eng.tick(0.01);
  assert.equal(eng.press(60, { fromMic: true }).type, 'hit');
  // Twinkle repeats C: the next C is listened for right away...
  assert.deepEqual(eng.listenFor().map(n => n.midi), [60]);
  // ...but a computer key pressed this early is still too early.
  assert.equal(eng.expected().length, 0);
  assert.equal(eng.press(60, { fromMic: true }).type, 'hit', 'played a little early, heard');
  assert.equal(eng.wrong, 0);
}
// Piano tuning is kept and cleaned up.
assert.equal(normalizeData({ settings: { tuning: -37 } }).settings.tuning, -37);
assert.equal(normalizeData({ settings: { tuning: 900 } }).settings.tuning, 0);
assert.equal(normalizeData({}).settings.tuning, 0);
// Looping bars.
{
  const eng = new Engine(songById.get('ode-to-joy'), { mode: 'play', loop: { a: 4, b: 8 }, countIn: 0 });
  let loops = 0;
  for (let i = 0; i < 500 && loops < 2; i++) for (const e of eng.tick(0.05)) if (e.type === 'loop') loops++;
  assert.equal(loops, 2);
  assert(eng.beat >= 4 && eng.beat < 8);
}

// Dragging across bars to pick a loop.
{
  const ode = arrange(songById.get('ode-to-joy'), 'medium'); // 4/4, no pickup
  assert(!ode.pickup);
  assert.deepEqual(loopFromBars(ode, 2, 5), { a: 3, b: 6 }, 'bar indexes to bar numbers');
  assert.deepEqual(loopFromBars(ode, 5, 2), { a: 3, b: 6 }, 'dragging right to left');
  assert.deepEqual(loopFromBars(ode, 3, 3), { a: 4, b: 4 }, 'a single bar');
  assert.deepEqual(loopFromBeats(ode, 4.5, 15.9), { a: 2, b: 4 }, 'every bar the drag touched');
  assert.deepEqual(loopFromBeats(ode, -3, 9999), { a: 1, b: lastBar(ode) }, 'kept inside the song');
  assert.deepEqual(loopBeats(ode, { a: 2, b: 4 }), { a: 4, b: 16 });
  assert.equal(barIndexAt(ode, 7.99), 1);
  // The engine plays exactly the bars picked.
  const eng = new Engine(ode, { mode: 'play', loop: loopBeats(ode, loopFromBeats(ode, 9, 4)), countIn: 0 });
  assert.equal(eng.beat, 4);
  let looped = false;
  for (let i = 0; i < 400 && !looped; i++) for (const e of eng.tick(0.05)) if (e.type === 'loop') looped = true;
  assert(looped && eng.beat >= 4 && eng.beat < 12);

  // With a loop set, a drag moves the nearer end; past the other end, they swap.
  const loop = { a: 5, b: 7 }; // bar indexes 4..6, edges at 4 and 7
  const drag = (pos, to) => loopFromBars(ode, dragAnchor(ode, loop, pos), to);
  assert.deepEqual(drag(6.8, 9), { a: 5, b: 10 }, 'grab near the right end, move it right');
  assert.deepEqual(drag(6.5, 5), { a: 5, b: 6 }, 'or pull it in');
  assert.deepEqual(drag(4.2, 1), { a: 2, b: 7 }, 'grab near the left end, move it left');
  assert.deepEqual(drag(4.2, 11), { a: 7, b: 12 }, 'drag the left end past the right: they swap');
  assert.deepEqual(drag(6.9, 0), { a: 1, b: 5 }, 'and the other way');
  assert.deepEqual(drag(9.5, 12), { a: 5, b: 13 }, 'pressing past the loop still takes the nearer end');
  assert.equal(dragAnchor(ode, null, 3.7), 3, 'no loop: a new one starts where you press');
  assert.equal(barPosAt(ode, 10), 2.5);

  const withPickup = SONGS.find(s => s.pickup);
  const p = arrange(withPickup, 'medium');
  const bar = p.timeSig[0] * (4 / p.timeSig[1]);
  assert.deepEqual(loopFromBars(p, 0, 2), { a: 1, b: 2 }, 'a pickup bar is never looped on its own');
  assert.deepEqual(loopBeats(p, { a: 1, b: 2 }), { a: p.pickup, b: p.pickup + 2 * bar });
  assert.equal(barIndexAt(p, p.pickup + bar * 1.5), 2);
  assert.equal(lastBar(p), barCount(p) - 1);
}

// Importing a MIDI file.
{
  const notes = [];
  for (let i = 0; i < 16; i++) notes.push({ midi: 72 + (i % 5), beat: i * 0.5, beats: 0.5 });
  for (let i = 0; i < 4; i++) notes.push({ midi: 48, beat: i * 2, beats: 2 });
  const song = fromImport(parseMidi(writeMidi(notes, { bpm: 96 })), { title: 'Test' });
  assert.equal(song.bpm, 96);
  assert.equal(song.notes.filter(n => n.hand === 'L').length, 4);
  assert.equal(song.notes.filter(n => n.hand === 'R').length, 16);
  assert.equal(songBeats(song), 8);
}

// Saved data and TaskFox.
{
  let data = emptyData();
  data = addRun(data, { songId: 'twinkle', level: 'easy', hands: 'R', mode: 'wait', speed: 0.75, accuracy: 92, stars: 2, seconds: 95, day: '2026-11-10' });
  data = addRun(data, { songId: 'twinkle', level: 'easy', hands: 'R', mode: 'play', speed: 1, accuracy: 97, stars: 3, seconds: 60, day: '2026-11-10' });
  data = normalizeData(JSON.parse(JSON.stringify(data)));
  assert.equal(data.best['twinkle:easy:R'].stars, 3);
  const items = planItems(data, '2026-11-01', '2026-11-30');
  assert.equal(items.length, 1);
  assert.equal(items[0].day, '2026-11-10');
  assert(items[0].href.startsWith('/piano?song=twinkle'));
  assert.deepEqual(planItems(null, '2026-11-01', '2026-11-30'), []);
  for (const junk of [{}, 'x', 42, [], { history: 'x' }]) normalizeData(junk);
  const targets = launchTargets();
  assert(targets.length >= SONGS.length);
}

// New songs carry the day they were added and show as new for a month.
assert(NEW_SONGS.length >= 1);
for (const s of SONGS) if (s.added) assert(/^\d{4}-\d{2}-\d{2}$/.test(s.added), `${s.id} added day`);
assert(isNewSong({ added: '2026-12-15' }, new Date('2026-12-20T12:00:00')));
assert(!isNewSong({ added: '2026-12-15' }, new Date('2027-02-01T12:00:00')));

// Writing your own song.
{
  const draft = { ...blankDraft(), title: 'Mine', right: 'E4/1 D4 C4 D4 | E4 E4 E4/2 |', left: '[C3 G3]/4 | [C3 G3] |' };
  const { song, problems, bars } = buildWritten(draft, { now: 1 });
  assert.deepEqual(problems, []);
  assert.equal(song.source, 'written');
  assert.equal(song.notes.length, 7 + 4);
  assert.deepEqual(bars, { R: 2, L: 2 });
  assert.deepEqual(draftOf(song).right, draft.right);
  for (const l of LEVELS) assert(arrange(song, l.id).notes.length > 0);
  // Saved and loaded again (JSON), then edited: keeps its id.
  const again = buildWritten({ ...draftOf(JSON.parse(JSON.stringify(song))), title: 'Mine 2' });
  assert.equal(again.song.id, song.id);
  assert.equal(again.song.title, 'Mine 2');
  // A bar that doesn't add up, a bad note and an empty song are caught.
  assert(buildWritten({ ...draft, right: 'C4/1 D4 E4 | C4/4 |' }).problems.length);
  assert(buildWritten({ ...draft, right: 'Q4/1' }).problems.length);
  assert(buildWritten(blankDraft()).problems.length);
  assert.equal(buildWritten({ ...draft, timeSig: [3, 4], right: 'C4/1 D4 E4 | F4/3 |', left: '' }).song.timeSig[0], 3);
}

console.log('keysfox ok');
