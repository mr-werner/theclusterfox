// Built-in KeysFox songs. Every piece here is in the public domain
// (traditional, or written before 1929); the arrangements are KeysFox's own.
// Notation: see parseVoice in ../model/song.js.
import { makeSong, parseVoice } from "../model/song.js";
import { parseNote } from "../../../lib/music/theory.js";

export { isNewSong } from "../../../lib/music/newSongs.js";

export const CATEGORIES = [
  { id: "start", name: "Start here", blurb: "Warm-ups that teach where your hands go." },
  { id: "folk", name: "Songs everyone knows", blurb: "Folk tunes, hymns and holiday songs." },
  { id: "classical", name: "Classical", blurb: "Famous pieces, arranged to learn in steps." },
];

const repeat = (s, n) => Array.from({ length: n }, () => s).join(" ");

// Bach, Prelude in C (BWV 846): every bar is one chord, broken the same way.
function preludeInC() {
  const bars = [
    "C4 E4 G4 C5 E5", "C4 D4 A4 D5 F5", "B3 D4 G4 D5 F5", "C4 E4 G4 C5 E5",
    "C4 E4 A4 E5 A5", "C4 D4 F#4 A4 D5", "B3 D4 G4 D5 G5", "B3 C4 E4 G4 C5",
    "A3 C4 E4 G4 C5", "D3 A3 D4 F#4 C5", "G3 B3 D4 G4 B4", "G3 Bb3 E4 G4 C#5",
    "F3 A3 D4 A4 D5", "F3 Ab3 D4 F4 B4", "E3 G3 C4 G4 C5",
  ];
  const notes = [];
  bars.forEach((bar, i) => {
    const [n1, n2, n3, n4, n5] = bar.split(" ").map(parseNote);
    for (const half of [0, 2]) {
      const t = i * 4 + half;
      notes.push({ midi: n1, t, d: 2, hand: "L", vel: 0.6 });
      notes.push({ midi: n2, t: t + 0.25, d: 1.75, hand: "L", vel: 0.55 });
      [n3, n4, n5, n3, n4, n5].forEach((m, k) => notes.push({ midi: m, t: t + 0.5 + k * 0.25, d: 0.25, hand: "R", vel: 0.6 }));
    }
  });
  notes.push(...parseVoice("[C3 C4]/4", "L").map(n => ({ ...n, t: bars.length * 4 })));
  notes.push(...parseVoice("[E4 G4 C5]/4", "R").map(n => ({ ...n, t: bars.length * 4 })));
  return notes;
}

const furEliseBody = {
  R: "E5/.25 D#5 E5 B4 D5 C5 | A4/.5 r/.25 C4 E4 A4 | B4/.5 r/.25 E4 G#4 B4 | C5/.5 r/.25 E4 E5 D#5 | E5 D#5 E5 B4 D5 C5 | A4/.5 r/.25 C4 E4 A4 | B4/.5 r/.25 E4 C5 B4 |",
  L: "r/1.5 | A2/.25 E3 A3 r/.75 | E2/.25 E3 G#3 r/.75 | A2/.25 E3 A3 r/.75 | r/1.5 | A2/.25 E3 A3 r/.75 | E2/.25 E3 G#3 r/.75 |",
};

const greensVerse = "C5/2 D5/1 | E5/1.5 F5/.5 E5/1 | D5/2 B4/1 | G4/1.5 A4/.5 B4/1 | C5/2 A4/1 | A4/1.5 G#4/.5 A4/1 | B4/2 G#4/1 | E4/2 A4/1 | C5/2 D5/1 | E5/1.5 F5/.5 E5/1 | D5/2 B4/1 | G4/1.5 A4/.5 B4/1 | C5/1.5 B4/.5 A4/1 | G#4/1.5 F#4/.5 G#4/1 | A4/3 |";
const greensChorus = "G5/3 | G5/1.5 F#5/.5 E5/1 | D5/2 B4/1 | G4/1.5 A4/.5 B4/1 | C5/2 A4/1 | A4/1.5 G#4/.5 A4/1 | B4/2 G#4/1 | E4/3 | G5/3 | G5/1.5 F#5/.5 E5/1 | D5/2 B4/1 | G4/1.5 A4/.5 B4/1 | C5/1.5 B4/.5 A4/1 | G#4/1.5 F#4/.5 G#4/1 | A4/3 |";
const Am = "[A2 E3]/3";
const C = "[C3 G3]/3";
const G = "[G2 D3]/3";
const Em = "[E2 B2]/3";
const E = "[E2 B2]/3";

// Added 2026-12-15 (the first batch of the regular song drop; see docs/song-drops.md).
const sn = { C: "C3/1.5 G3", G: "G2/1.5 D3", G7: "G2/1.5 F3", F: "F2/1.5 C3" };
const silentNightLeft = ["C", "C", "C", "C", "G", "G", "C", "C", "F", "F", "C", "C", "F", "F", "C", "C", "G", "G7", "C", "C", "C", "G7"]
  .map(c => sn[c])
  .join(" | ");

const aura = { G: "G2/2 [B2 D3]", A7: "A2/2 [C#3 G3]", D7: "D3/2 [F#3 C4]", B7: "B2/2 [D#3 A3]", Em: "E2/2 [G3 B3]", G7: "G2/2 [B2 F3]", C: "C3/2 [E3 G3]" };
const auraLeft = ["G", "A7", "D7", "G", "G", "A7", "D7", "G", "G", "B7", "Em", "G7", "C", "A7", "D7"].map(c => aura[c]).join(" | ");

const sailorVerse = "A4/1 A4/.5 A4 A4/1 A4/.5 A4 | A4/1 D4 F4 A4 | G4/1 G4/.5 G4 G4/1 G4/.5 G4 | G4/1 C4 E4 G4 | A4/1 A4/.5 A4 A4/1 A4/.5 A4 | A4/1 B4 C5 D5 | C5 A4 G4 E4 | D4/2 D4 |";
const sailorChorus = "A4/2 A4 | A4/1 D4 F4 A4 | G4/2 G4 | G4/1 C4 E4 G4 | A4/2 A4 | A4/1 B4 C5 D5 | C5 A4 G4 E4 | D4/2 D4 |";
const sailorLeft = "[D3 A3]/2 [D3 A3] | [D3 A3] [D3 A3] | [C3 G3] [C3 G3] | [C3 G3] [C3 G3] | [D3 A3] [D3 A3] | [D3 A3] [D3 A3] | [C3 G3] [C3 G3] | [D3 A3] [D3 A3] |";

const kingR = "B3/.5 C#4 D4 E4 F#4 D4 F#4/1 | E#4/.5 C#4 E#4/1 E4/.5 C4 E4/1 | B3/.5 C#4 D4 E4 F#4 D4 F#4 B4 | A4 F#4 D4 F#4 A4/2 |";
const kingL = "B2/1 F#3 B2 F#3 | C#3 G#3 C3 G3 | B2 F#3 B2 F#3 | D3 A3 D3/2 |";

const sca = { Am: "A2/1 E3 A3", G: "G2/1 D3 G3", C: "C3/1 G3 C4", D: "D3/1 A3 D4", Em: "E2/1 B2 E3" };
const scarboroughLeft = ["Am", "Am", "G", "Am", "C", "Am", "D", "Em", "Am", "C", "Am", "G", "Am", "G", "G"].map(c => sca[c]).join(" | ");

// Added 2026-12-17
const joyR =
  "D5/2 C#5/1.5 B4/.5 | A4/3 G4/1 | F#4/2 E4/2 | D4/3 A4/1 | B4/3 B4/1 | C#5/3 C#5/1 | D5/3 D5/1 | " +
  "D5/1 C#5 B4 A4 | A4/1.5 G4/.5 F#4/1 D5 | D5/1 C#5 B4 A4 | A4/1.5 G4/.5 F#4/1 F#4 | F#4/1 F#4 F#4 F#4/.5 G4 | A4/3 G4/.5 F#4 | " +
  "E4/1 E4 E4 E4/.5 F#4 | G4/3 F#4/.5 E4 | D4/1 D5/2 B4/1 | A4/1.5 G4/.5 F#4/1 G4 | F#4/2 E4/2 | D4/4 |";
const jD = "[D3 A3]";
const jA = "[A2 G3]";
const joyL =
  `${jD}/3 ${jA}/1 | ${jD}/4 | ${jD}/2 ${jA}/2 | ${jD}/4 | [G2 D3]/4 | ${jA}/4 | ${jD}/4 | ` +
  `${jD}/4 | ${jD}/4 | ${jD}/4 | ${jD}/4 | ${jD}/4 | ${jD}/4 | ` +
  `${jA}/4 | ${jA}/4 | ${jD}/2 [G2 D3]/2 | ${jD}/2 ${jA}/2 | ${jD}/2 ${jA}/2 | [D3 A3 D4]/4 |`;

const largoR = "E4/1.5 G4/.5 G4/2 | E4/1.5 D4/.5 C4/2 | D4/1 E4 G4 E4 | D4/4 | E4/1.5 G4/.5 G4/2 | E4/1.5 D4/.5 C4/2 | D4/1 E4 D4/1.5 C4/.5 | C4/4 |";
const largoL = "[C3 G3]/4 | [C3 G3]/4 | [C3 G3]/2 [G2 D3]/2 | [G2 D3]/4 | [C3 G3]/4 | [A2 E3]/2 [F2 C3]/2 | [G2 D3]/4 | [C3 G3]/4 |";

// Added 2026-12-21
const gkwVerse = "G4/1 G4 G4 A4 | G4 G4 D4/2 | E4/1 D4 E4 F#4 | G4/2 G4 |";
const gkwVerseL = "[G2 D3]/4 | [G2 D3]/4 | [C3 G3]/2 [D3 A3] | [G2 D3]/4 |";

const moonTrip = (a, b, c) => `${a}/.5 ${b} ${c}`;
const moonlightR = [
  repeat(moonTrip("G#3", "C#4", "E4"), 4),
  repeat(moonTrip("G#3", "C#4", "E4"), 4),
  `${repeat(moonTrip("A3", "C#4", "E4"), 2)} ${repeat(moonTrip("A3", "D4", "F#4"), 2)}`,
  `${moonTrip("G#3", "B#3", "F#4")} ${moonTrip("G#3", "C#4", "E4")} ${moonTrip("G#3", "C#4", "D#4")} ${moonTrip("F#3", "B#3", "D#4")}`,
  `${repeat(moonTrip("G#3", "C#4", "E4"), 2)} [G#3 C#4 E4]/3`,
].join(" | ");

export const NEW_SONGS = [
  makeSong({
    id: "silent-night",
    title: "Silent Night",
    composer: "Franz Xaver Gruber",
    tags: ["folk"],
    level: 1,
    bpm: 66,
    timeSig: [6, 8],
    added: "2026-12-15",
    about: "Written for Christmas Eve 1818 in Oberndorf, Austria. The left hand rocks between two notes in every bar.",
    right:
      "G4/1.5 A4/.5 G4/1 | E4/3 | G4/1.5 A4/.5 G4/1 | E4/3 | D5/2 D5/1 | B4/3 | C5/2 C5/1 | G4/3 | " +
      "A4/2 A4/1 | C5/1.5 B4/.5 A4/1 | G4/1.5 A4/.5 G4/1 | E4/3 | A4/2 A4/1 | C5/1.5 B4/.5 A4/1 | G4/1.5 A4/.5 G4/1 | E4/3 | " +
      "D5/2 D5/1 | F5/1.5 D5/.5 B4/1 | C5/3 | E5/3 | C5/1.5 G4/.5 E4/1 | G4/1.5 F4/.5 D4/1 | C4/3 |",
    left: `${silentNightLeft} | [C3 G3]/3 |`,
  }),
  makeSong({
    id: "yankee-doodle",
    title: "Yankee Doodle",
    composer: "Traditional American",
    tags: ["start", "folk"],
    level: 1,
    bpm: 108,
    added: "2026-12-15",
    about: "All quarter notes in the right hand, so it's a good first two-hand song.",
    right: "C4/1 C4 D4 E4 | C4 E4 D4 G3 | C4 C4 D4 E4 | C4/2 B3 | C4/1 C4 D4 E4 | F4 E4 D4 C4 | B3 G3 A3 B3 | C4/2 C4 |",
    left: "C3/2 G2 | C3 G2 | C3 G2 | C3 G2 | C3 G2 | F2 C3 | G2 D3 | C3/4 |",
  }),
  makeSong({
    id: "aura-lee",
    title: "Aura Lee",
    composer: "George R. Poulton",
    tags: ["folk"],
    level: 2,
    bpm: 76,
    key: 1,
    added: "2026-12-15",
    about: "An American Civil War-era song (1861) whose tune is still everywhere.",
    right:
      "D4/1 G4 F#4 G4 | A4 E4 A4/2 | G4/1 F#4 E4 F#4 | G4/4 | D4/1 G4 F#4 G4 | A4 E4 A4/2 | G4/1 F#4 E4 F#4 | G4/4 | " +
      "B4/1 B4 B4/2 | B4/1 B4 B4/2 | B4/1 A4 G4 A4 | B4/4 | B4/1 B4 C5 B4 | A4 E4 A4/2 | G4/1 F#4 B4 A4 | G4/4 |",
    left: `${auraLeft} | [G2 D3 G3]/4 |`,
  }),
  makeSong({
    id: "drunken-sailor",
    title: "Drunken Sailor",
    composer: "Traditional sea shanty",
    tags: ["folk"],
    level: 2,
    bpm: 116,
    key: -1,
    added: "2026-12-15",
    about: "In D minor. The left hand only moves between two chords.",
    right: `${sailorVerse} ${sailorChorus}`,
    left: `${sailorLeft} ${sailorLeft}`,
  }),
  makeSong({
    id: "scarborough-fair",
    title: "Scarborough Fair",
    composer: "Traditional English ballad",
    tags: ["folk"],
    level: 2,
    bpm: 88,
    timeSig: [3, 4],
    added: "2026-12-15",
    about: "A medieval ballad. The left hand plays each chord as three rising notes.",
    right:
      "A4/2 A4/1 | E5/2 E5/1 | B4/1.5 C5/.5 B4/1 | A4/3 | r/1 E5 G5 | A5/2 G5/1 | E5/1 F#5 D5 | E5/3 | " +
      "A5/2 A5/1 | G5/2 E5/1 | E5/1 D5 C5 | B4/3 | A4/2 E5/1 | D5/2 C5/1 | B4/1 A4 G4 | A4/3 |",
    left: `${scarboroughLeft} | [A2 E3 A3]/3 |`,
  }),
  makeSong({
    id: "mountain-king",
    title: "In the Hall of the Mountain King",
    composer: "Edvard Grieg",
    tags: ["classical"],
    level: 2,
    bpm: 112,
    key: 2,
    added: "2026-12-15",
    about: "From Peer Gynt (1875). The same creeping tune twice; in the concert hall it keeps getting faster.",
    right: `${kingR} ${kingR}`,
    left: `${kingL} ${kingL}`,
  }),
  makeSong({
    id: "eine-kleine",
    title: "Eine kleine Nachtmusik",
    composer: "Wolfgang Amadeus Mozart",
    tags: ["classical"],
    level: 2,
    bpm: 104,
    key: 1,
    added: "2026-12-15",
    about: "The opening of the Serenade in G (1787), ending on a G chord.",
    right: "G4/1 r/.5 D4 G4/1 r/.5 D4 | G4/.5 D4 G4 B4 D5/2 | C5/1 r/.5 A4 C5/1 r/.5 A4 | C5/.5 A4 F#4 A4 D4/2 | G4/1 r/.5 D4 G4/1 r/.5 D4 | G4/.5 D4 G4 B4 D5/2 | C5/1 r/.5 A4 C5/1 r/.5 A4 | C5/.5 A4 F#4 A4 [B3 D4 G4]/2 |",
    left: "[G2 G3]/2 r | G2 [B2 D3] | [D3 F#3] r | D2 [C3 F#3] | [G2 G3] r | G2 [B2 D3] | [D3 F#3] r | D2 G2 |",
  }),
  // Added 2026-12-17
  makeSong({
    id: "london-bridge",
    title: "London Bridge Is Falling Down",
    composer: "Traditional English",
    tags: ["start", "folk"],
    level: 1,
    bpm: 100,
    added: "2026-12-17",
    about: "A nursery rhyme sung for centuries. The left hand holds one chord for each bar.",
    right: "G4/1.5 A4/.5 G4/1 F4 | E4 F4 G4/2 | D4/1 E4 F4/2 | E4/1 F4 G4/2 | G4/1.5 A4/.5 G4/1 F4 | E4 F4 G4/2 | D4/2 G4 | E4 C4 |",
    left: "[C3 G3]/4 | [C3 G3]/4 | [G2 D3]/4 | [C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | [G2 D3]/4 | [C3 G3]/4 |",
  }),
  makeSong({
    id: "joy-to-the-world",
    title: "Joy to the World",
    composer: "Lowell Mason",
    tags: ["folk"],
    level: 2,
    bpm: 96,
    key: 2,
    added: "2026-12-17",
    about: "The hymn tune Antioch (1839), set to Isaac Watts's words. It opens by walking straight down the D major scale.",
    right: joyR,
    left: joyL,
  }),
  makeSong({
    id: "new-world-largo",
    title: "Largo from the New World Symphony",
    composer: "Antonín Dvořák",
    tags: ["classical"],
    level: 2,
    bpm: 60,
    added: "2026-12-17",
    about: "The slow English horn tune from Symphony No. 9 (1893), played twice: once with a plain left hand, then with chords that move.",
    right: `${largoR} ${largoR}`,
    left: `${largoL.replace("[A2 E3]/2 [F2 C3]/2", "[C3 G3]/4")} ${largoL}`,
  }),
  // Added 2026-12-21
  makeSong({
    id: "good-king-wenceslas",
    title: "Good King Wenceslas",
    composer: "Traditional (Piae Cantiones, 1582)",
    tags: ["start", "folk"],
    level: 1,
    bpm: 100,
    key: 1,
    added: "2026-12-21",
    about: "A spring carol from 1582 that became a Christmas song in 1853. The right hand mostly steps between neighbouring notes.",
    right:
      `${gkwVerse} ${gkwVerse} ` +
      "D5/1 C5 B4 A4 | B4 A4 G4/2 | E4/1 D4 E4 F#4 | G4/2 G4 | D4/1 D4 E4 F#4 | G4 G4 A4/2 | D5/1 C5 B4 A4 | G4/2 C5 | G4/4 |",
    left:
      `${gkwVerseL} ${gkwVerseL} ` +
      "[G2 D3]/2 [D3 A3] | [G2 D3]/4 | [C3 G3]/2 [D3 A3] | [G2 D3]/4 | [D3 A3]/4 | [G2 D3]/2 [D3 A3] | [G2 D3]/2 [D3 A3] | [E2 B2]/2 [C3 G3] | [G2 D3 G3]/4 |",
  }),
  makeSong({
    id: "sakura",
    title: "Sakura Sakura",
    composer: "Traditional Japanese",
    tags: ["folk"],
    level: 2,
    bpm: 72,
    added: "2026-12-21",
    about: "A Japanese folk song about cherry blossoms, first printed for koto in 1888. It uses only five notes, which gives it its sound.",
    right:
      "A4/1 A4 B4/2 | A4/1 A4 B4/2 | A4/1 B4 C5 B4 | A4/1 B4/.5 A4 F4/2 | E4/1 C4 E4 F4 | E4/1 E4/.5 C4 B3/2 | " +
      "A4/1 B4 C5 B4 | A4/1 B4/.5 A4 F4/2 | E4/1 C4 E4 F4 | E4/1 E4/.5 C4 B3/2 | " +
      "A4/1 A4 B4/2 | A4/1 A4 B4/2 | E4/1 F4 B4/.5 A4 F4/1 | E4/4 |",
    left:
      "[A2 E3]/4 | [A2 E3]/4 | [A2 E3]/4 | [D3 A3]/4 | [A2 E3]/4 | [E2 B2]/4 | " +
      "[A2 E3]/4 | [D3 A3]/4 | [A2 E3]/4 | [E2 B2]/4 | " +
      "[A2 E3]/4 | [A2 E3]/4 | [E2 B2]/4 | [E2 B2]/4 |",
  }),
  makeSong({
    id: "moonlight-sonata",
    title: "Moonlight Sonata (opening)",
    composer: "Ludwig van Beethoven",
    tags: ["classical"],
    level: 3,
    bpm: 54,
    timeSig: [12, 8],
    key: 4,
    added: "2026-12-21",
    about: "The first bars of the Piano Sonata No. 14 (1801): slow rolling triplets over deep octaves in the left hand, before the tune comes in.",
    right: `${moonlightR} |`,
    left: "[C#2 C#3]/6 | [B1 B2]/6 | [A1 A2]/3 [F#1 F#2]/3 | [G#1 G#2]/6 | [C#2 C#3]/6 |",
  }),
  // Added 2026-12-31
  makeSong({
    id: "frere-jacques",
    title: "Frère Jacques",
    composer: "Traditional French",
    tags: ["start", "folk"],
    level: 1,
    bpm: 100,
    added: "2026-12-31",
    about: "A French round from the 1700s. Every line is played twice, and the left hand stays on C almost the whole way.",
    right:
      "C4/1 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4/2 | E4/1 F4 G4/2 | " +
      "G4/.5 A4 G4 F4 E4/1 C4 | G4/.5 A4 G4 F4 E4/1 C4 | C4/1 G3 C4/2 | C4/1 G3 C4/2 |",
    left: "[C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | C3/2 G2 | C3/4 |",
  }),
  makeSong({
    id: "auld-lang-syne",
    title: "Auld Lang Syne",
    composer: "Traditional Scots (words Robert Burns)",
    tags: ["folk"],
    level: 2,
    bpm: 80,
    key: 1,
    pickup: 1,
    added: "2026-12-31",
    about: "The New Year's song, with Burns's words from 1788. The left hand plays a low note and then the rest of the chord in every bar.",
    right:
      "D4/1 | G4/1.5 G4/.5 G4/1 B4 | A4/1.5 G4/.5 A4/1 B4/.5 A4 | G4/1.5 G4/.5 B4/1 D5 | E5/3 E5/1 | " +
      "D5/1.5 B4/.5 B4/1 G4 | A4/1.5 G4/.5 A4/1 B4/.5 A4 | G4/1.5 E4/.5 E4/1 D4 | G4/3",
    left:
      "r/1 | G2/2 [B2 D3] | D3/2 [F#3 A3] | G2/2 [B2 D3] | C3/2 [E3 G3] | " +
      "G2/2 [B2 D3] | D3/2 [F#3 A3] | [E2 B2]/2 [D3 A3] | [G2 D3 G3]/3",
  }),
  makeSong({
    id: "saints",
    title: "When the Saints Go Marching In",
    composer: "Traditional spiritual",
    tags: ["folk"],
    level: 1,
    bpm: 108,
    added: "2026-12-31",
    about: "An American spiritual that became a New Orleans jazz standard. The right hand rests on each first beat while the left hand holds the chord.",
    right:
      "r/1 C4 E4 F4 | G4/4 | r/1 C4 E4 F4 | G4/4 | r/1 C4 E4 F4 | G4/2 E4 | C4 E4 | D4/4 | " +
      "r/1 E4 E4 D4 | C4/3 C4/1 | E4/2 G4 | G4/1 F4/3 | r/1 E4 F4 G4 | E4/2 C4 | D4 D4 | C4/4 |",
    left:
      "[C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | [C3 G3]/4 | [G2 D3]/4 | [G2 D3]/4 | " +
      "[C3 G3]/4 | [C3 Bb3]/4 | [F2 C3]/4 | [F2 C3]/4 | [C3 G3]/4 | [G2 D3]/4 | [C3 G3]/2 [G2 D3] | [C3 G3 C4]/4 |",
  }),
];

export const SONGS = [
  makeSong({
    id: "warmup",
    title: "Five-finger warm-up",
    composer: "Exercise",
    tags: ["start"],
    level: 1,
    bpm: 80,
    about: "Each hand sits on five keys starting at C. The small numbers are fingers: 1 is your thumb, 5 your little finger.",
    right: "C4/1:1 D4:2 E4:3 F4:4 | G4:5 F4:4 E4:3 D4:2 | C4/2:1 E4/1:3 G4:5 | C4/4:1 |",
    left: "C3/1:5 D3:4 E3:3 F3:2 | G3:1 F3:2 E3:3 D3:4 | C3/2:5 E3/1:3 G3:1 | C3/4:5 |",
  }),
  makeSong({
    id: "c-scale",
    title: "C major scale",
    composer: "Exercise",
    tags: ["start"],
    level: 1,
    bpm: 72,
    about: "The thumb tucks under after the third finger going up, and the third finger crosses over going down.",
    right: "C4/1:1 D4:2 E4:3 F4:1 | G4:2 A4:3 B4:4 C5:5 | B4:4 A4:3 G4:2 F4:1 | E4:3 D4:2 C4/2:1 |",
    left: "C3/1:5 D3:4 E3:3 F3:2 | G3:1 A3:3 B3:2 C4:1 | B3:2 A3:3 G3:1 F3:2 | E3:3 D3:4 C3/2:5 |",
  }),
  makeSong({
    id: "twinkle",
    title: "Twinkle, Twinkle, Little Star",
    composer: "Traditional",
    tags: ["start", "folk"],
    level: 1,
    bpm: 100,
    right: "C4/1 C4 G4 G4 | A4 A4 G4/2 | F4/1 F4 E4 E4 | D4 D4 C4/2 | G4/1 G4 F4 F4 | E4 E4 D4/2 | G4/1 G4 F4 F4 | E4 E4 D4/2 | C4/1 C4 G4 G4 | A4 A4 G4/2 | F4/1 F4 E4 E4 | D4 D4 C4/2 |",
    left: "C3/4 | F3/2 C3 | F3 C3 | G3 C3 | C3 G2 | C3 G2 | C3 G2 | C3 G2 | C3/4 | F3/2 C3 | F3 C3 | G3 C3 |",
  }),
  makeSong({
    id: "mary",
    title: "Mary Had a Little Lamb",
    composer: "Traditional",
    tags: ["start", "folk"],
    level: 1,
    bpm: 100,
    right: "E4/1 D4 C4 D4 | E4 E4 E4/2 | D4/1 D4 D4/2 | E4/1 G4 G4/2 | E4/1 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4/4 |",
    left: "[C3 G3]/4 | [C3 G3] | [G2 D3] | [C3 G3] | [C3 G3] | [C3 G3] | [G2 D3] | [C3 G3] |",
  }),
  makeSong({
    id: "ode-to-joy",
    title: "Ode to Joy",
    composer: "Ludwig van Beethoven",
    tags: ["start", "classical"],
    level: 1,
    bpm: 100,
    about: "From the last movement of the Ninth Symphony (1824).",
    right: "E4/1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4/1.5 D4/.5 D4/2 | E4/1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4/1.5 C4/.5 C4/2 | D4/1 D4 E4 C4 | D4 E4/.5 F4 E4/1 C4 | D4 E4/.5 F4 E4/1 D4 | C4 D4 G3/2 | E4/1 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4/1.5 C4/.5 C4/2 |",
    left: "[C3 G3]/4 | [B2 G3] | [C3 G3] | [G2 D3] | [C3 G3] | [B2 G3] | [C3 G3] | [G2 D3]/2 [C3 G3] | [G2 D3]/4 | [C3 G3] | [G2 D3] | [C3 E3]/2 [B2 D3] | [C3 G3]/4 | [B2 G3] | [C3 G3] | [G2 D3]/2 [C3 G3] |",
  }),
  makeSong({
    id: "jingle-bells",
    title: "Jingle Bells",
    composer: "James Lord Pierpont",
    tags: ["folk"],
    level: 2,
    bpm: 120,
    about: "Published in 1857.",
    right: "E4/1 E4 E4/2 | E4/1 E4 E4/2 | E4/1 G4 C4/1.5 D4/.5 | E4/4 | F4/1 F4 F4/1.5 F4/.5 | F4/1 E4 E4 E4/.5 E4 | E4/1 D4 D4 E4 | D4/2 G4/2 | E4/1 E4 E4/2 | E4/1 E4 E4/2 | E4/1 G4 C4/1.5 D4/.5 | E4/4 | F4/1 F4 F4 F4 | F4 E4 E4 E4/.5 E4 | G4/1 G4 F4 D4 | C4/4 |",
    left: `${repeat("[C3 G3]/2 [C3 G3] |", 4)} [F2 C3] [F2 C3] | [C3 G3] [C3 G3] | [G2 D3] [G2 D3] | [G2 D3] [G2 B2] | ${repeat("[C3 G3] [C3 G3] |", 4)} [F2 C3] [F2 C3] | [C3 G3] [C3 G3] | [G2 D3] [G2 D3] | [C3 G3]/4 |`,
  }),
  makeSong({
    id: "happy-birthday",
    title: "Happy Birthday",
    composer: "Mildred and Patty Hill",
    tags: ["folk"],
    level: 2,
    bpm: 100,
    timeSig: [3, 4],
    pickup: 1,
    right: "G4/.75 G4/.25 | A4/1 G4 C5 | B4/2 G4/.75 G4/.25 | A4/1 G4 D5 | C5/2 G4/.75 G4/.25 | G5/1 E5 C5 | B4 A4 F5/.75 F5/.25 | E5/1 C5 D5 | C5/2",
    left: "r/1 | C3/1 [E3 G3] [E3 G3] | G2 [D3 F3] [D3 F3] | G2 [D3 F3] [D3 F3] | C3 [E3 G3] [E3 G3] | C3 [E3 G3] [E3 G3] | F2 [A2 C3] [A2 C3] | C3 [E3 G3] G2 | [C3 E3 G3]/2",
  }),
  makeSong({
    id: "lullaby",
    title: "Lullaby (Wiegenlied)",
    composer: "Johannes Brahms",
    tags: ["classical"],
    level: 2,
    bpm: 84,
    timeSig: [3, 4],
    pickup: 1,
    about: "Op. 49 No. 4, 1868.",
    right: "E4/.5 E4 | G4/2 E4/.5 E4 | G4/2 E4/.5 G4 | C5/1 B4/1.5 A4/.5 | A4/1 G4 D4/.5 E4 | F4/1 D4 D4/.5 E4 | F4/2 D4/.5 F4 | B4/.5 A4 G4/1 B4 | C5/2 C4/.5 C4 | C5/2 A4/.5 F4 | G4/2 E4/.5 C4 | F4/1 G4 A4 | G4/2 C4/.5 C4 | C5/2 A4/.5 F4 | G4/2 E4/.5 C4 | F4/1 E4 D4 | C4/2",
    left: "r/1 | C3/1 [E3 G3] [E3 G3] | C3 [E3 G3] [E3 G3] | G2 [D3 F3] [D3 F3] | G2 [B2 F3] [B2 F3] | G2 [B2 F3] [B2 F3] | G2 [B2 F3] [B2 F3] | G2 [B2 D3] [B2 D3] | C3 [E3 G3] [E3 G3] | F2 [A2 C3] [A2 C3] | C3 [E3 G3] [E3 G3] | F2 [A2 C3] G2 | C3 [E3 G3] [E3 G3] | F2 [A2 C3] [A2 C3] | C3 [E3 G3] [E3 G3] | G2 [B2 F3] [B2 F3] | [C3 E3 G3]/2",
  }),
  makeSong({
    id: "amazing-grace",
    title: "Amazing Grace",
    composer: "Traditional (words John Newton)",
    tags: ["folk"],
    level: 2,
    bpm: 80,
    timeSig: [3, 4],
    key: 1,
    pickup: 1,
    right: "D4/1 | G4/2 B4/.5 G4/.5 | B4/2 A4/1 | G4/2 E4/1 | D4/2 D4/1 | G4/2 B4/.5 G4/.5 | B4/2 A4/1 | D5/3 | D5/2 B4/1 | D5/1.5 B4/.5 G4/1 | B4/2 A4/1 | G4/2 E4/1 | D4/2 D4/1 | G4/2 B4/.5 G4/.5 | B4/2 A4/1 | G4/2",
    left: "r/1 | G2/1 [B2 D3] [B2 D3] | G2 [B2 D3] [B2 D3] | C3 [E3 G3] [E3 G3] | G2 [B2 D3] [B2 D3] | G2 [B2 D3] [B2 D3] | D3 [F#3 A3] [F#3 A3] | D3 [F#3 A3] [F#3 A3] | G2 [B2 D3] [B2 D3] | G2 [B2 D3] [B2 D3] | G2 [B2 D3] [B2 D3] | C3 [E3 G3] [E3 G3] | G2 [B2 D3] [B2 D3] | G2 [B2 D3] [B2 D3] | D3 [F#3 A3] [F#3 A3] | [G2 D3 G3]/2",
  }),
  makeSong({
    id: "greensleeves",
    title: "Greensleeves",
    composer: "Traditional English",
    tags: ["folk"],
    level: 2,
    bpm: 96,
    timeSig: [3, 4],
    pickup: 1,
    about: "A tune from the 1500s.",
    right: `A4/1 | ${greensVerse} ${greensChorus}`,
    left: `r/1 | ${Am} | ${C} | ${G} | ${Em} | ${Am} | ${E} | ${E} | ${Am} | ${Am} | ${C} | ${G} | ${Em} | ${Am} | ${E} | ${Am} | ${C} | ${C} | ${G} | ${Em} | ${Am} | ${E} | ${E} | ${E} | ${C} | ${C} | ${G} | ${Em} | ${Am} | ${E} | ${Am} |`,
  }),
  makeSong({
    id: "minuet-g",
    title: "Minuet in G",
    composer: "Christian Petzold",
    tags: ["classical"],
    level: 3,
    bpm: 104,
    timeSig: [3, 4],
    key: 1,
    about: "From the 1725 Notebook for Anna Magdalena Bach, long credited to J. S. Bach.",
    right: "D5/1 G4/.5 A4 B4 C5 | D5/1 G4 G4 | E5/1 C5/.5 D5 E5 F#5 | G5/1 G4 G4 | C5/1 D5/.5 C5 B4 A4 | B4/1 C5/.5 B4 A4 G4 | F#4/1 G4/.5 A4 B4 G4 | A4/3 | D5/1 G4/.5 A4 B4 C5 | D5/1 G4 G4 | E5/1 C5/.5 D5 E5 F#5 | G5/1 G4 G4 | C5/1 D5/.5 C5 B4 A4 | B4/1 C5/.5 B4 A4 G4 | A4/1 B4/.5 A4 G4 F#4 | G4/3 |",
    left: "[G3 B3 D4]/2 A3/1 | B3/3 | C4/3 | B3/3 | A3/3 | G3/3 | D4/1 B3 G3 | D4 D3 C4 | B3/2 A3/1 | B3/3 | C4/3 | B3/1 A3 G3 | A3/3 | G3/3 | C4/1 D4 D3 | G3/2 G2/1 |",
  }),
  makeSong({
    id: "canon-d",
    title: "Canon in D",
    composer: "Johann Pachelbel",
    tags: ["classical"],
    level: 3,
    bpm: 66,
    key: 2,
    about: "The left hand repeats the same eight notes the whole way through.",
    right: "F#5/2 E5 | D5 C#5 | B4 A4 | B4 C#5 | D5 C#5 | B4 A4 | G4 F#4 | G4 E4 | D4/1 F#4 A4 G4 | F#4 D4 F#4 E4 | D4 B3 D4 A4 | G4 B4 A4 G4 | [D5 F#5]/2 [C#5 E5] | [B4 D5] [A4 C#5] | [G4 B4] [F#4 A4] | [G4 B4] [A4 C#5] | [D5 F#5 A5]/4 |",
    left: `${repeat("D3/2 A2 | B2 F#2 | G2 D2 | G2 A2 |", 4)} [D2 D3]/4 |`,
  }),
  makeSong({
    id: "gymnopedie",
    title: "Gymnopédie No. 1",
    composer: "Erik Satie",
    tags: ["classical"],
    level: 3,
    bpm: 72,
    timeSig: [3, 4],
    key: 2,
    about: "1888. Slow, and the left hand rocks between two chords the whole way.",
    right: "r/3 | r | r | r | r/1 F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4/3 | F#4/9 | r/1 F#5 A5 | G5 F#5 C#5 | B4 C#5 D5 | A4/3 | C#5/3 | F#5/3 | E5/3 |",
    left: repeat("G2/1 [B3 D4 F#4]/2 | D2/1 [A3 C#4 F#4]/2 |", 9),
  }),
  makeSong({
    id: "fur-elise",
    title: "Für Elise",
    composer: "Ludwig van Beethoven",
    tags: ["classical"],
    level: 4,
    bpm: 66,
    timeSig: [3, 8],
    pickup: 0.5,
    about: "The famous opening theme (1810), played twice.",
    right: `E5/.25 D#5 | ${furEliseBody.R} A4/.5 r/.5 E5/.25 D#5 | ${furEliseBody.R} A4/.5 r/1 |`,
    left: `r/.5 | ${furEliseBody.L} A2/.25 E3 A3 r/.75 | ${furEliseBody.L} A2/.25 E3 A3 r/.75 |`,
  }),
  makeSong({
    id: "prelude-c",
    title: "Prelude in C",
    composer: "Johann Sebastian Bach",
    tags: ["classical"],
    level: 4,
    bpm: 60,
    about: "The opening of The Well-Tempered Clavier (1722). Every bar is one chord broken into the same pattern.",
    notes: preludeInC(),
  }),
];

SONGS.push(...NEW_SONGS);

export const songById = new Map(SONGS.map(s => [s.id, s]));
