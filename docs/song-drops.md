# Song drops for Guitar (FretFox) and Piano (KeysFox)

New songs are added to both apps on a schedule. Each run adds one small batch
and opens one pull request. Follow these steps in order.

## 1. Pick the songs

- Add **3 songs to Guitar** and **3 songs to Piano**. They can be the same
  tune in both apps, or different ones.
- **Public domain only.** Traditional tunes, or music first published in
  1929 or earlier (the composer and the tune, not a modern arrangement).
  Never add anything still under copyright, even "just the melody". When in
  doubt, leave it out.
- Write every arrangement yourself, for the app. Don't copy a modern
  published arrangement.
- No repeats. Check the ids and titles already in
  `src/features/guitar/data/songs.js` and `src/features/keys/data/songs.js`.
- Mix it up across runs: folk and campfire songs, hymns and spirituals, sea
  shanties, holiday songs near the season, classical themes (Bach, Mozart,
  Beethoven, Schubert, Chopin, Grieg, Tchaikovsky, Dvořák, Satie, Joplin
  rags), and songs from other countries (Sakura, La Cucaracha, Frère Jacques,
  Kalinka, Waltzing Matilda, and so on).
- Keep a spread of difficulty. Most batches should include at least one
  easy song (level 1).
- Only add a tune you know note for note. If you're unsure of a melody,
  check a public-domain source (IMSLP, Mutopia, Wikisource lead sheets) or
  pick a different song.

## 2. Guitar: `src/features/guitar/data/songs.js`

Add entries at the end of `SONGS` (above the `];`), under a comment line
`// Added YYYY-MM-DD`. Shape:

```js
{
  id: "kebab-id",
  title: "Title",
  by: "Composer (year)" or "Traditional ...",
  sig: "4/4" | "3/4" | "6/8",
  bpm: 60-130,
  key: "G",
  level: 1 | 2 | 3,
  added: "YYYY-MM-DD",          // today: shows the song as New for 30 days
  pickup: 1,                    // only if the tune starts before bar one
  chords: "G | C | D G | G",    // one bar between each |
  melody: "D4/1 | G4/1 G4/1 ...", // NAME OCTAVE/BEATS, r for rests
}
```

- The melody must fill exactly as many bars as the chords (pickup beats not
  counted; add a closing rest if needed). The test checks this.
- Every chord must be one FretFox has a shape for (see
  `src/features/guitar/data/chords.js`): C C7 Cmaj7 D D7 Dm Dsus4 E E7 Em Em7
  F Fmaj7 G G7 A A7 Am Am7 B7 Bm Bm7 F#m F#m7 Bb Bbmaj7.
- Keep melodies between E3 and C6, ideally around G3 to E5.
- A chords-only practice song may use `rhythmOnly: true` and no melody, but
  most songs should have both.

## 3. Piano: `src/features/keys/data/songs.js`

Add entries to `NEW_SONGS` with `makeSong({...})`, under a comment line
`// Added YYYY-MM-DD`. Give each one `added: "YYYY-MM-DD"`, `tags` from
`CATEGORIES` (`start`, `folk`, `classical`), `level` 1-4, `key` in fifths
(-1 = F major / D minor, 1 = G / E minor, 2 = D / B minor), `timeSig`
when not 4/4, and a one-line `about`.

- `right` and `left` use the KeysFox text form (see `parseVoice` in
  `src/features/keys/model/song.js`): `C4/1` is a one-beat note, a note
  with no `/beats` keeps the last length, `[C3 E3 G3]/4` is a chord, `r/1` a
  rest, `:3` a finger. Bar lines `|` are checked, so put them in.
- Both hands need notes and must end together. Keep the left hand simple:
  bass note plus a fifth or a broken chord.

## 4. Check it

```sh
node src/features/guitar/tests/validate.mjs
node src/features/keys/tests/validate.mjs
npx eslint src/features/guitar src/features/keys
VITE_NEON_AUTH_URL=https://example.invalid npm run build
```

All must pass. Then open `/guitar` and `/piano` with Playwright (`npm run
dev`), look at the new cards under **Just added**, open one new song in each
app and play a few seconds, and check there are no console errors. These
screenshots are only for you.

## 5. Pull request

- Branch: `claude/song-drop-YYYY-MM-DD`.
- Title: `Song drop YYYY-MM-DD: <guitar titles> / <piano titles>`.
- Body: list each song with its composer or "traditional", why it's public
  domain (year or traditional), app and level. Assign it to `mr-werner`.
