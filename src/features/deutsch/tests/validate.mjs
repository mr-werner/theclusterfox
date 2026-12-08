// DeutschFuchs checks: node src/features/deutsch/tests/validate.mjs
import assert from "node:assert/strict";

import { nouns, LEVELS, TOPICS, KINDS } from "../data/nouns.js";
import { verbs, verbsByInf } from "../data/verbs.js";
import { SHIFTS, FALSE_FRIENDS, PRONUNCIATION } from "../data/sounds.js";
import { UNITS, LEVELS as PATH_LEVELS, CHECK_LENGTH } from "../data/path.js";
import { LT_TRACKS, soundcloudEmbed } from "../data/languageTransfer.js";
import { determiner, nounForm, genderClue, ADJ_ENDINGS, RELATIVE, contract } from "../model/grammar.js";
import { present, prateritum, perfekt } from "../model/conjugate.js";
import { CASE_TEMPLATES, GENERATORS, drillQuestion, unitCheck } from "../model/drills.js";
import { emptyData, normalizeData, recordAnswer, recordUnit, setTrackDone, streak, nextOpenTrack } from "../state/deutschStore.js";
import { levelProgress, nextUnit } from "../model/progress.js";
import { SENTENCES, RULES } from "../data/sentences.js";
import { TEXTS } from "../data/reading.js";
import { grade, wordMatch, numberWords, yearWords, loose } from "../model/answers.js";
import { themes, entryById, groupEntries, groupsOf, sentencesFor } from "../model/themes.js";
import { SCENES, sceneSpots } from "../data/scenes.js";
import { PICTURES } from "../data/pictures.js";
import { groupPictures } from "../model/themePictures.js";
import { toolItems, unitItems, drillItems, entryItems } from "../model/items.js";
import { setItemsOff, setStarred, forgetMissed, setSaid, CLEAR_AFTER } from "../state/deutschStore.js";
import { SAY_GROUPS, SAY_SOUNDS } from "../data/pronounce.js";
import { heardWord } from "../model/speech.js";
import { ROOTS, PREFIXES, PREFIX_TYPES, prefixById, rootByInf, verbForms, nounForms } from "../data/prefixes.js";
import { unitPractice, newCycle, genderQuestion, genderPool } from "../model/drills.js";
import { TOOLS, GROUPS, LEVEL_IDS, quizMaker, toolCovers, orderPool, textPool, conjItem, numberItem, dealer } from "../model/tools.js";

let passed = 0;
const test = (name, fn) => {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
};
const byId = id => nouns.find(n => n.id === id);

// A small seeded random number generator so failures are reproducible.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

test("every noun is complete, unique and in a known level, topic and kind", () => {
  assert.equal(new Set(nouns.map(n => n.id)).size, nouns.length, "unique nouns");
  const topics = new Set(TOPICS.map(t => t.id));
  for (const n of nouns) {
    assert.ok(["m", "f", "n", "pl"].includes(n.gender), `${n.id} gender`);
    assert.ok(LEVELS.includes(n.level), `${n.id} level`);
    assert.ok(topics.has(n.topic), `${n.id} topic ${n.topic}`);
    assert.ok(KINDS[n.kind], `${n.id} kind`);
    assert.ok(n.en, `${n.id} English`);
    if (n.weak) assert.ok(n.oblique, `${n.id} weak noun lists its -n form`);
  }
  assert.ok(nouns.length >= 450, `big enough word list (${nouns.length})`);
  for (const g of ["m", "f", "n"]) assert.ok(nouns.filter(n => n.gender === g).length > 100, `plenty of ${g} nouns`);
});

test("articles and noun forms follow the tables", () => {
  assert.equal(determiner("def", "akk", "m"), "den");
  assert.equal(determiner("def", "dat", "pl"), "den");
  assert.equal(determiner("def", "gen", "f"), "der");
  assert.equal(determiner("ein", "akk", "m"), "einen");
  assert.equal(determiner("ein", "nom", "pl"), null);
  assert.equal(determiner("kein", "gen", "pl"), "keiner");
  assert.equal(determiner("euer", "akk", "m"), "euren");
  assert.equal(determiner("euer", "nom", "m"), "euer");
  assert.equal(determiner("unser", "dat", "f"), "unserer");
  assert.equal(nounForm(byId("Kind"), "dat", true), "Kindern");
  assert.equal(nounForm(byId("Auto"), "dat", true), "Autos");
  assert.equal(nounForm(byId("Frau"), "dat", true), "Frauen");
  assert.equal(nounForm(byId("Hund"), "gen"), "Hundes");
  assert.equal(nounForm(byId("Arzt"), "gen"), "Arztes");
  assert.equal(nounForm(byId("Lehrer"), "gen"), "Lehrers");
  assert.equal(nounForm(byId("Haus"), "gen"), "Hauses");
  assert.equal(nounForm(byId("Bus"), "gen"), "Busses");
  assert.equal(nounForm(byId("Ergebnis"), "gen"), "Ergebnisses");
  assert.equal(nounForm(byId("Chef"), "gen"), "Chefs");
  assert.equal(nounForm(byId("Zoo"), "gen"), "Zoos");
  assert.equal(nounForm(byId("Frau"), "gen"), "Frau");
  assert.equal(nounForm(byId("Junge"), "akk"), "Jungen");
  assert.equal(nounForm(byId("Herr"), "dat"), "Herrn");
  assert.equal(nounForm(byId("Nachbar"), "gen"), "Nachbarn");
  assert.equal(nounForm(byId("Name"), "gen"), "Namens");
  assert.equal(nounForm(byId("Student"), "nom"), "Student");
  assert.equal(nounForm(byId("Eltern"), "dat"), "Eltern");
  assert.equal(contract("in", "dem"), "im");
  assert.equal(contract("zu", "der"), "zur");
});

test("adjective endings and relative pronouns", () => {
  assert.equal(ADJ_ENDINGS.weak.akk.m, "en");
  assert.equal(ADJ_ENDINGS.mixed.nom.n, "es");
  assert.equal(ADJ_ENDINGS.strong.dat.f, "er");
  assert.equal(ADJ_ENDINGS.strong.gen.m, "en");
  assert.equal(RELATIVE.dat.pl, "denen");
  assert.equal(RELATIVE.gen.f, "deren");
});

test("gender clues point the right way for the regular endings", () => {
  for (const id of ["Zeitung", "Freiheit", "Möglichkeit", "Information", "Universität", "Mädchen", "Brötchen", "Lehrerin", "Frühling"]) {
    const clue = genderClue(byId(id));
    assert.ok(clue?.follows, `${id} follows its clue`);
  }
  assert.equal(genderClue(byId("Käse")).follows, false, "Käse is an exception to -e");
  assert.equal(genderClue(byId("Fenster")).follows, false, "Fenster is an exception to -er");
});

test("verbs conjugate", () => {
  const v = inf => verbsByInf.get(inf);
  assert.deepEqual(present(v("arbeiten")), ["arbeite", "arbeitest", "arbeitet", "arbeiten", "arbeitet", "arbeiten"]);
  assert.deepEqual(present(v("fahren")), ["fahre", "fährst", "fährt", "fahren", "fahrt", "fahren"]);
  assert.deepEqual(present(v("heißen")), ["heiße", "heißt", "heißt", "heißen", "heißt", "heißen"]);
  assert.deepEqual(present(v("kommen")), ["komme", "kommst", "kommt", "kommen", "kommt", "kommen"]);
  assert.deepEqual(present(v("öffnen")), ["öffne", "öffnest", "öffnet", "öffnen", "öffnet", "öffnen"]);
  assert.deepEqual(present(v("halten")).slice(1, 3), ["hältst", "hält"]);
  assert.deepEqual(prateritum(v("machen")), ["machte", "machtest", "machte", "machten", "machtet", "machten"]);
  assert.deepEqual(prateritum(v("arbeiten")).slice(0, 2), ["arbeitete", "arbeitetest"]);
  assert.deepEqual(prateritum(v("fahren")), ["fuhr", "fuhrst", "fuhr", "fuhren", "fuhrt", "fuhren"]);
  assert.deepEqual(prateritum(v("finden")).slice(4), ["fandet", "fanden"]);
  assert.deepEqual(prateritum(v("bringen")).slice(0, 4), ["brachte", "brachtest", "brachte", "brachten"]);
  assert.deepEqual(prateritum(v("sein")), ["war", "warst", "war", "waren", "wart", "waren"]);
  assert.deepEqual(prateritum(v("werden")).slice(0, 4), ["wurde", "wurdest", "wurde", "wurden"]);
  assert.equal(perfekt(v("gehen"))[0], "bin gegangen");
  assert.equal(perfekt(v("essen"))[2], "hat gegessen");
  for (const verb of verbs) {
    assert.ok(["h", "s"].includes(verb.aux), `${verb.inf} aux`);
    assert.ok(verb.part && verb.en, `${verb.inf} participle and meaning`);
    for (const forms of [present(verb), prateritum(verb), perfekt(verb)]) {
      assert.equal(forms.length, 6);
      for (const f of forms) assert.ok(f && !/undefined/.test(f), `${verb.inf}: ${f}`);
    }
  }
});

test("every path unit is complete and its quiz answers are among its choices", () => {
  assert.equal(new Set(UNITS.map(u => u.id)).size, UNITS.length, "unique unit ids");
  for (const l of PATH_LEVELS) assert.ok(UNITS.filter(u => u.level === l.id).length >= 7, `${l.id} has units`);
  for (const u of UNITS) {
    assert.ok(u.title && u.goal && u.notes.length >= 2 && u.phrases.length >= 3, `${u.id} has notes and phrases`);
    for (const d of u.drills) assert.ok(GENERATORS[d.kind], `${u.id} drill kind ${d.kind}`);
    for (const d of u.drills.filter(d => d.kind === "verb" && d.verbs)) for (const inf of d.verbs) assert.ok(verbsByInf.has(inf), `${u.id} verb ${inf}`);
    for (const [q, choices, a, why] of u.quiz) {
      assert.ok(q && why, `${u.id} question has a reason`);
      assert.ok(a >= 0 && a < choices.length, `${u.id}: ${q}`);
      assert.equal(new Set(choices).size, choices.length, `${u.id}: unique choices for ${q}`);
    }
    assert.ok(u.drills.length || u.quiz.length >= 2, `${u.id} has something to check`);
  }
});

test("every unit check has ten distinct, answerable questions", () => {
  const rng = seeded(7);
  for (const u of UNITS) {
    for (let round = 0; round < 3; round++) {
      const items = unitCheck(u.id, rng);
      assert.equal(items.length, CHECK_LENGTH, `${u.id} check length`);
      assert.equal(new Set(items.map(q => q.key)).size, items.length, `${u.id} distinct questions`);
      for (const q of items) assert.ok(q.choices.includes(q.answer), `${u.id}: ${q.key} answer is a choice`);
    }
  }
});

test("case templates only use nouns that exist", () => {
  for (const t of CASE_TEMPLATES) {
    for (const id of t.nouns ?? []) assert.ok(byId(id), `${t.id}: ${id}`);
    assert.ok(t.text.includes("___") && t.text.includes("{N}"), `${t.id} has a blank and a noun`);
  }
});

test("thousands of generated questions are well formed", () => {
  const rng = seeded(42);
  const configs = [
    ...["nom", "akk", "dat", "gen"].map(c => ({ kind: "case", cases: [c], dets: ["def", "ein", "kein", "mein", "dein", "sein", "ihr", "unser", "euer", "Ihr"] })),
    { kind: "case", templates: "twoway", dets: ["def"] },
    { kind: "case", cases: ["akk", "dat", "gen"], weakOnly: true, dets: ["def", "ein"] },
    { kind: "gender" }, { kind: "adj", patterns: ["weak"] }, { kind: "adj", patterns: ["mixed"] }, { kind: "adj", patterns: ["strong"] },
    { kind: "rel" }, { kind: "prep" }, { kind: "pron" }, { kind: "verb", tenses: ["pres", "prat", "perf"] }, { kind: "sound" },
  ];
  for (const cfg of configs) {
    for (let i = 0; i < 400; i++) {
      const q = drillQuestion(cfg, rng);
      assert.ok(q, `question for ${JSON.stringify(cfg)}`);
      assert.ok(q.choices.includes(q.answer), `${q.key}: answer among choices`);
      assert.equal(new Set(q.choices).size, q.choices.length, `${q.key}: unique choices`);
      assert.ok(q.choices.length >= 3, `${q.key}: at least 3 choices`);
      assert.ok(q.why && !/undefined|null|NaN/.test(`${q.why} ${q.before ?? ""} ${q.after ?? ""} ${q.prompt ?? ""}`), `${q.key}: clean text`);
      if (q.kind === "case") assert.ok(!/\bein\s+(Reis|Milch|Wasser|Geld)\b/.test(q.say), `${q.key}: no ein with mass nouns`);
    }
  }
});

test("the case drill gets the classic sentences right", () => {
  const rng = seeded(3);
  const seen = new Map();
  const want = ["Ich sehe den Hund.", "Ich helfe dem Kind.", "Wir gehen in den Park.", "Wir sind in dem Park."];
  // The word list is big, so draw until every classic sentence has come up.
  for (let i = 0; i < 200000 && !want.every(s => seen.has(s)); i++) {
    const q = drillQuestion({ kind: "case", dets: ["def"] }, rng);
    seen.set(q.say, true);
  }
  for (const s of want) assert.ok(seen.has(s), s);
  assert.ok([...seen.keys()].some(s => / den Kindern|dem Mann|der Frau/.test(s)), "dative forms show up");
});

test("every noun is in a theme, and themes, scenes and pictures only name real words", () => {
  for (const n of nouns) assert.ok(groupsOf(n.id).length > 0, `${n.id} is in no theme`);
  const ids = new Set();
  for (const t of themes) {
    assert.ok(t.icon && t.de && t.en && t.groups.length, `${t.id} complete`);
    for (const g of t.groups) {
      assert.ok(!ids.has(`${t.id}/${g.id}`), `${t.id}/${g.id} unique`);
      ids.add(`${t.id}/${g.id}`);
      for (const e of groupEntries(g)) {
        assert.ok(LEVELS.includes(e.level), `${e.id} level ${e.level}`);
        assert.ok(e.en, `${e.id} English`);
        if (!e.noun) assert.ok(["adj", "adv", "verb", "prep", "pron", "phrase", "hi"].includes(e.pos), `${e.id} part of speech ${e.pos}`);
      }
      for (const [de, en] of g.say) assert.ok(de && en && /[.!?]$/.test(de), `${g.id}: sentence "${de}"`);
      if (g.scene) assert.ok(SCENES[g.scene], `${g.id} scene ${g.scene}`);
    }
  }
  for (const [id, scene] of Object.entries(SCENES)) {
    const spots = sceneSpots(scene);
    assert.ok(spots.length >= 4, `${id} has spots`);
    for (const s of spots) {
      assert.ok(entryById(s.id), `scene ${id}: unknown word ${s.id}`);
      assert.ok(s.x >= 0 && s.x <= 800 && s.y >= 0 && s.y <= 500, `scene ${id}: ${s.id} on the canvas`);
      if (scene.auto) assert.ok(s.emoji || PICTURES[s.id], `scene ${id}: ${s.id} needs a picture`);
    }
    assert.equal(new Set(spots.map(s => s.id)).size, spots.length, `scene ${id}: each word once`);
  }
  for (const id of Object.keys(PICTURES)) assert.ok(entryById(id), `picture for unknown word ${id}`);
});

test("no two words in a group share a flashcard picture, and scenes show each picture once", () => {
  for (const t of themes) for (const g of t.groups) {
    const pics = [...groupPictures(g, groupEntries(g)).values()].map(p => (p.kind === "emoji" ? p.emoji : `${p.sceneId}:${p.spot.x},${p.spot.y}`));
    assert.equal(new Set(pics).size, pics.length, `${t.id}/${g.id}`);
  }
  for (const [id, scene] of Object.entries(SCENES)) {
    const emoji = sceneSpots(scene).filter(s => s.size || scene.auto).map(s => s.emoji ?? PICTURES[s.id]);
    const dup = emoji.filter((e, i) => emoji.indexOf(e) !== i);
    assert.deepEqual(dup, [], `scene ${id} shows the same picture twice`);
  }
});

test("theme words find sentences that use them", () => {
  const de = id => sentencesFor(entryById(id)).map(s => s[0]);
  assert.ok(de("Kühlschrank").some(s => s.includes("Kühlschrank")));
  assert.ok(de("Schraube").some(s => /Schraube/.test(s)));
  assert.ok(de("w:auf").some(s => /\bauf\b/.test(s)));
  assert.ok(entryById("w:sie-they").en === "they" && entryById("w:sie-she").de === "sie");
});

test("saved data is cleaned and progress is counted", () => {
  assert.deepEqual(normalizeData(null), emptyData());
  const bad = normalizeData({ lt: { track: 999, done: { 3: "2026-12-01", 99: "2026-12-01", x: 1 } }, units: { nope: {}, "a1-hallo": { best: 250, tries: 2, passed: "2026-12-01" } }, words: { Hund: { s: 9 }, Nope: { s: 1 } }, prefs: { goal: 7 } });
  assert.equal(bad.lt.track, 1);
  assert.deepEqual(Object.keys(bad.lt.done), ["3"]);
  assert.deepEqual(Object.keys(bad.units), ["a1-hallo"]);
  assert.equal(bad.units["a1-hallo"].best, 100);
  assert.equal(bad.words.Hund.s, 5);
  assert.equal(bad.words.Nope, undefined);
  assert.equal(bad.prefs.goal, 30);

  let d = emptyData();
  d = recordAnswer(d, { skill: "dat", kind: "case", nounId: "Hund" }, true, "2026-12-03");
  d = recordAnswer(d, { skill: "gender", kind: "gender", nounId: "Hund" }, true, "2026-12-04");
  d = recordAnswer(d, { skill: "gender", kind: "gender", nounId: "Katze" }, false, "2026-12-04");
  assert.deepEqual(d.days["2026-12-04"], { n: 2, ok: 1 });
  assert.deepEqual(d.skills.dat, { n: 1, ok: 1 });
  assert.equal(d.words.Hund.s, 1);
  assert.equal(d.words.Katze.miss, 1);
  assert.equal(streak(d.days, "2026-12-04"), 2);
  assert.equal(streak(d.days, "2026-12-05"), 2, "today not practiced yet keeps yesterday's streak");
  assert.equal(streak(d.days, "2026-12-07"), 0);

  d = recordUnit(d, "a1-hallo", 7, 10, "2026-12-04", 8);
  assert.equal(d.units["a1-hallo"].passed, null);
  d = recordUnit(d, "a1-hallo", 9, 10, "2026-12-05", 8);
  assert.equal(d.units["a1-hallo"].passed, "2026-12-05");
  assert.equal(d.units["a1-hallo"].best, 90);
  assert.equal(nextUnit(d).id, "a1-zahlen");
  const a1 = levelProgress(d).find(l => l.id === "A1");
  assert.equal(a1.passed, 1);
});

test("Language Transfer tracking moves to the next track", () => {
  let d = emptyData();
  d = setTrackDone(d, 1, true, "2026-12-04");
  assert.equal(d.lt.track, 2);
  d = setTrackDone(d, 3, true, "2026-12-04");
  assert.equal(d.lt.track, 2, "ticking off a later track doesn't move you");
  d = setTrackDone(d, 2, true, "2026-12-04");
  assert.equal(d.lt.track, 4, "skips tracks already done");
  assert.equal(nextOpenTrack({ 1: "x", 2: "x" }, LT_TRACKS), LT_TRACKS);
  assert.ok(soundcloudEmbed(5).includes("start_track=4"));
});

test("sound shifts and guides are complete", () => {
  assert.equal(new Set(SHIFTS.map(s => s.id)).size, SHIFTS.length);
  for (const s of SHIFTS) {
    assert.ok(s.title && s.tip && s.pairs.length >= 6, `${s.id} has pairs`);
    assert.ok(["consonant", "vowel", "ending"].includes(s.kind), `${s.id} kind`);
  }
  assert.ok(FALSE_FRIENDS.length >= 15 && PRONUNCIATION.length >= 15);
});

test("saying the sounds: every sound has a full lesson", () => {
  assert.equal(new Set(SAY_SOUNDS.map(s => s.id)).size, SAY_SOUNDS.length, "ids are unique");
  const groups = new Set(SAY_GROUPS.map(g => g.id));
  for (const g of groups) assert.ok(SAY_SOUNDS.some(s => s.group === g), `${g} has sounds`);
  for (const s of SAY_SOUNDS) {
    assert.ok(groups.has(s.group), `${s.id} group`);
    assert.ok(s.spell && s.ipa && s.like && s.trap, `${s.id} has its text`);
    assert.ok(s.how.length >= 1, `${s.id} has steps`);
    assert.ok(s.words.length >= 6, `${s.id} has words to say`);
    assert.equal(new Set(s.words.map(w => w[0])).size, s.words.length, `${s.id} words are unique`);
    for (const w of s.words) assert.ok(w.length === 2 && w[0] && w[1], `${s.id} word ${w[0]}`);
    for (const p of s.pairs) {
      assert.equal(p.length, 4, `${s.id} pair ${p[0]}`);
      assert.notEqual(p[0].toLowerCase(), p[1].toLowerCase(), `${s.id} pair ${p[0]} has two different words`);
    }
    assert.ok(s.line.length === 2 && /^[A-ZÄÖÜ]/.test(s.line[0]) && /[.!?]$/.test(s.line[0]), `${s.id} line`);
  }
  for (const hard of ["oe", "ue", "ich", "ach", "r"]) assert.ok(SAY_SOUNDS.find(s => s.id === hard)?.new, `${hard} is marked new for English speakers`);
});

test("saying the sounds: mastered boxes are saved, and the mic check is fair", () => {
  let d = setSaid(emptyData(), "ue", true, "2026-12-07");
  d = setSaid(d, "nope", true, "2026-12-07");
  assert.deepEqual(d.said, { ue: "2026-12-07" });
  assert.deepEqual(normalizeData(JSON.parse(JSON.stringify(d))).said, d.said, "survives a save");
  assert.deepEqual(setSaid(d, "ue", false, "2026-12-08").said, {});
  assert.deepEqual(normalizeData({ said: { ue: "yesterday", x: "2026-12-07" } }).said, {});
  assert.deepEqual(emptyData().said, {});
  assert.ok(heardWord(["Das ist schön"], "schön"));
  assert.ok(heardWord(["schon", "schön."], "schön"), "any of the guesses");
  assert.ok(heardWord(["Strasse"], "Straße"), "ß and ss are the same");
  assert.ok(!heardWord(["schon"], "schön"), "an umlaut that wasn't heard doesn't count");
  assert.ok(!heardWord(["Tierpark"], "Tier"), "a word inside another doesn't count");
  assert.ok(!heardWord([], "Tür"));
});


test("word-order sentences are well formed", () => {
  assert.ok(SENTENCES.length >= 80);
  for (const lvl of LEVEL_IDS) assert.ok(orderPool(lvl).length >= 12, `${lvl} has sentences`);
  const sorted = list => list.map(t => t.toLowerCase()).sort().join("|");
  for (const s of SENTENCES) {
    assert.ok(LEVEL_IDS.includes(s.level), `${s.id} level`);
    assert.ok(RULES[s.rule], `${s.id} rule ${s.rule}`);
    assert.ok(s.tiles.length >= 3 && s.en, `${s.id} tiles`);
    assert.ok(/^[A-ZÄÖÜ0-9]/.test(s.de), `${s.id} starts with a capital`);
    assert.ok(!/_/.test(s.de), `${s.id} has no underscores left`);
    for (const a of s.alts) {
      // Alternatives use the same words.
      assert.equal(sorted(loose(a).split(" ")), sorted(loose(s.de).split(" ")), `${s.id} alt "${a}" uses the same words`);
      assert.notEqual(loose(a), loose(s.de), `${s.id} alt differs`);
    }
  }
});

test("reading texts have valid questions", () => {
  assert.ok(TEXTS.length >= 10);
  for (const lvl of LEVEL_IDS) assert.ok(TEXTS.some(t => t.level === lvl), `${lvl} has a text`);
  for (const t of TEXTS) {
    assert.ok(t.text.length >= 2 && t.questions.length >= 3, `${t.id} size`);
    for (const [q, choices, a, why] of t.questions) assert.ok(q && choices.length >= 3 && choices[a] && why, `${t.id}: ${q}`);
    for (const k of Object.keys(t.gloss)) assert.equal(k, k.toLowerCase(), `${t.id} gloss key ${k} is lower case`);
  }
});

test("typed answers are graded fairly", () => {
  assert.equal(grade("ich wohne in berlin", "Ich wohne in Berlin.").grade, "right");
  assert.equal(grade("Ich heisse Anna", "Ich heiße Anna.").grade, "right");
  assert.equal(grade("Mir gehts gut, danke", "Mir geht's gut, danke.").grade, "right");
  assert.equal(grade("Das ist schoen", "Das ist schön.").grade, "right");
  assert.equal(grade("Das ist schon", "Das ist schön.").grade, "close");
  assert.equal(grade("Ich bin muede", "Ich bin müde.").grade, "right");
  assert.equal(grade("Ich habe einen hund", "Ich habe einen Hund.").note.includes("Hund"), true);
  assert.equal(grade("Der Hund ist groß", "Ich wohne in Berlin.").grade, "wrong");
  assert.equal(grade("", "Ja.").grade, "wrong");
  assert.equal(grade("Heute lernen wir Deutsch", "Wir lernen heute Deutsch.", ["Heute lernen wir Deutsch."]).grade, "right");
  const m = wordMatch("ich wohne Berlin", "Ich wohne in Berlin.");
  assert.deepEqual(m.map(w => w.ok), [true, true, false, true]);
});

test("numbers are spelled the German way", () => {
  const cases = { 0: "null", 1: "eins", 16: "sechzehn", 17: "siebzehn", 21: "einundzwanzig", 30: "dreißig", 47: "siebenundvierzig", 101: "einhunderteins", 999: "neunhundertneunundneunzig", 1000: "eintausend", 2025: "zweitausendfünfundzwanzig", 7461: "siebentausendvierhunderteinundsechzig" };
  for (const [n, w] of Object.entries(cases)) assert.equal(numberWords(+n), w, n);
  assert.equal(yearWords(1984), "neunzehnhundertvierundachtzig");
  assert.equal(yearWords(2010), "zweitausendzehn");
  const rng = seeded(5);
  for (let i = 0; i < 200; i++) {
    const it = numberItem(rng);
    assert.ok(it.answer && it.words && it.say, "number item");
  }
});

test("every exercise tool works at every level it covers", () => {
  assert.equal(new Set(TOOLS.map(t => t.id)).size, TOOLS.length, "unique ids");
  assert.ok(TOOLS.length >= 70);
  const groups = new Set(GROUPS.map(g => g.id));
  for (const t of TOOLS) {
    assert.ok(groups.has(t.group), `${t.id} group`);
    assert.ok(LEVEL_IDS.includes(t.min) && LEVEL_IDS.includes(t.max), `${t.id} levels`);
    assert.ok(/^[a-z0-9:_-]{1,80}$/.test(t.id), `${t.id} id shape`);
  }
  for (const g of GROUPS) assert.ok(TOOLS.some(t => t.group === g.id), `${g.id} has tools`);
  const rng = seeded(11);
  for (const t of TOOLS.filter(x => x.type === "quiz" || x.type === "unit")) {
    for (const lvl of [null, ...LEVEL_IDS.filter(l => toolCovers(t, l))]) {
      const make = quizMaker(t, lvl, {}, rng);
      for (let i = 0; i < 25; i++) {
        const q = make();
        assert.ok(q, `${t.id} at ${lvl ?? "all"} gives a question`);
        assert.ok(q.choices.includes(q.answer), `${t.id} answer among choices`);
        assert.equal(q.tool, t.id);
        if (t.type === "unit") assert.equal(q.level, t.min, `${t.id} question shows its level`);
      }
    }
  }
  for (const lvl of LEVEL_IDS) {
    assert.ok(textPool(lvl).length >= 25, `${lvl} has writing items`);
    for (let i = 0; i < 60; i++) {
      const c = conjItem(lvl, rng);
      assert.ok(c.answer && c.person && c.table, `conj at ${lvl}`);
      assert.ok(LEVEL_IDS.indexOf(c.level) <= LEVEL_IDS.indexOf(lvl), "conj verb within level");
      if (lvl === "A1") assert.equal(c.tense.id, "pres");
    }
  }
  for (const item of textPool(null)) assert.ok(!/[_…]/.test(item.de), `${item.id} is typeable`);
  const deal = dealer([1, 2, 3], rng);
  const seen = new Set([deal(), deal(), deal()]);
  assert.equal(seen.size, 3, "dealer gives every item once per round");
});

test("tool stats and the Rapid setting are saved", () => {
  let d = recordAnswer(emptyData(), { skill: "order", tool: "order", key: "x" }, true, "2026-12-04");
  d = recordAnswer(d, { skill: "order", tool: "order", key: "y" }, false, "2026-12-04");
  assert.deepEqual(d.tools.order, { n: 2, ok: 1, d: "2026-12-04" });
  assert.deepEqual(d.skills.order, { n: 2, ok: 1 });
  const back = normalizeData(JSON.parse(JSON.stringify({ ...d, prefs: { rapid: true }, tools: { ...d.tools, "BAD ID": { n: 1 } } })));
  assert.equal(back.prefs.rapid, true);
  assert.equal(back.tools["BAD ID"], undefined);
  assert.equal(normalizeData({ prefs: { autoNext: true } }).prefs.rapid, false, "Rapid is off unless chosen");
});

test("every practice lists its full set, and turned-off items never come up", () => {
  const rng = seeded(77);
  for (const tool of TOOLS) {
    if (tool.type === "read" || tool.type === "numbers") continue;
    const items = toolItems(tool);
    assert.ok(items.length > 0, `${tool.id} has a list`);
    assert.equal(new Set(items.map(i => i.id)).size, items.length, `${tool.id} list ids are unique`);
    for (const i of items) assert.ok(i.label, `${tool.id} ${i.id} has a label`);
    if (tool.type !== "quiz" && tool.type !== "unit") continue;
    const ids = new Set(items.map(i => i.id));
    // Generated questions all come from listed items.
    const make = quizMaker(tool, null, {}, rng);
    for (let n = 0; n < 40; n++) {
      const q = make();
      assert.ok(q, `${tool.id} asks something`);
      assert.ok(q.item && ids.has(q.item), `${tool.id}: ${q.key} item ${q.item} is in the list`);
    }
    // Turn off half the list: none of it comes back.
    const off = Object.fromEntries(items.filter((_, k) => k % 2 === 0).map(i => [i.id, "2026-12-05"]));
    const makeOff = quizMaker(tool, null, {}, rng, off);
    for (let n = 0; n < 40; n++) {
      const q = makeOff();
      if (q) assert.ok(!off[q.item], `${tool.id}: ${q.item} was turned off`);
    }
    // All off: nothing to ask (units still fall back to nothing too).
    const allOff = Object.fromEntries(items.map(i => [i.id, "2026-12-05"]));
    assert.equal(quizMaker(tool, null, {}, rng, allOff)(), null, `${tool.id} asks nothing when all is off`);
  }
  for (const lvl of LEVEL_IDS) {
    const off = Object.fromEntries(textPool(lvl).slice(0, 5).map(i => [i.item, "2026-12-05"]));
    assert.equal(textPool(lvl, off).length, textPool(lvl).length - 5, "typed pools skip turned-off items");
    const conjOff = Object.fromEntries(drillItems({ kind: "verb", maxLevel: lvl }).slice(1).map(i => [i.id, "2026-12-05"]));
    for (let n = 0; n < 10; n++) {
      const c = conjItem(lvl, rng, conjOff);
      assert.ok(c && !conjOff[c.item], "conj skips turned-off verbs");
    }
  }
  assert.ok(unitItems(UNITS[0].id).some(i => i.group === "Phrases"), "unit lists include phrases");
  const unit = UNITS.find(u => u.drills.length);
  const off = Object.fromEntries(unitItems(unit).filter(i => !i.id.startsWith("ph:")).map(i => [i.id, "2026-12-05"]));
  for (let n = 0; n < 20; n++) assert.ok(unitPractice(unit, rng, {}, off).item.startsWith("ph:"), "a unit falls back to what's still on");
  const entries = groupEntries(themes[0].groups[0]);
  assert.equal(entryItems(entries).length, entries.length, "topic words list");
  assert.ok(entryItems(entries).every(i => /^w:/.test(i.id) && !/^w:w:/.test(i.id)), "topic word ids");
});

test("switched-off items and missed questions are saved and cleared", () => {
  const day = "2026-12-05";
  let d = setItemsOff(emptyData(), ["t:a1", "w:hund"], true, day);
  assert.deepEqual(Object.keys(d.off).sort(), ["t:a1", "w:hund"]);
  d = setItemsOff(d, ["w:hund"], false, day);
  assert.deepEqual(Object.keys(d.off), ["t:a1"]);
  const q = { key: "case:a1:def:hund:sg", item: "t:a1", tool: "case-akk", kind: "case", skill: "akk", before: "Ich sehe ", after: " Hund.", choices: ["der", "den", "dem", "des"], answer: "den", why: "Akkusativ", picked: "der" };
  d = recordAnswer(d, q, false, day);
  d = recordAnswer(d, q, false, day);
  assert.equal(d.missed[q.key].n, 2);
  assert.equal(d.missed[q.key].q.picked, "der");
  assert.deepEqual(d.missed[q.key].q.choices, q.choices);
  const back = normalizeData(JSON.parse(JSON.stringify(d)));
  assert.deepEqual(back.missed, d.missed, "missed list survives a save");
  assert.deepEqual(back.off, d.off, "off list survives a save");
  for (let k = 0; k < CLEAR_AFTER - 1; k++) d = recordAnswer(d, q, true, day);
  assert.ok(d.missed[q.key], "one right answer doesn't clear it yet");
  d = recordAnswer(d, q, true, day);
  assert.equal(d.missed[q.key], undefined, `${CLEAR_AFTER} right in a row clear it`);
  const typed = { key: "write:s1", item: "x:s1", kind: "write", skill: "write", tool: "write", show: { prompt: "I am tired.", answer: "Ich bin müde.", picked: "Ich bin mude" } };
  d = recordAnswer(d, typed, false, day);
  assert.equal(d.missed["write:s1"].q.answer, "Ich bin müde.");
  assert.deepEqual(forgetMissed(d, ["write:s1"]).missed, {});
  for (let k = 0; k < 400; k++) d = recordAnswer(d, { ...q, key: `k${k}` }, false, day);
  assert.ok(Object.keys(d.missed).length <= 150, "the missed list stays small");
  const bad = normalizeData({ off: { "t:a1": "nope", ok: day }, missed: { x: { n: 1, d: "bad" }, y: { n: 1, d: day, q: { answer: 5, prompt: "hi" } } } });
  assert.deepEqual(bad.off, { ok: day });
  assert.deepEqual(Object.keys(bad.missed), ["y"]);
  assert.equal(bad.missed.y.q.answer, undefined);
});

test("words marked for extra practice are saved", () => {
  const id = nouns.find(n => n.gender === "m").id;
  let d = setStarred(emptyData(), [id, "not-a-word"], true, "2026-12-05");
  assert.deepEqual(Object.keys(d.star), [id]);
  assert.deepEqual(normalizeData(JSON.parse(JSON.stringify(d))).star, d.star);
  d = setStarred(d, [id], false, "2026-12-05");
  assert.deepEqual(d.star, {});
  assert.deepEqual(normalizeData({ star: { [id]: "bad", nope: "2026-12-05" } }).star, {});
});

test("word drills go through every word before repeating, except starred ones", () => {
  const rng = seeded(5);
  const cfg = { kind: "gender", levels: ["A1"], cycle: newCycle() };
  const pool = genderPool(cfg);
  const first = [];
  for (let i = 0; i < pool.length; i++) first.push(genderQuestion(cfg, rng).nounId);
  assert.equal(new Set(first).size, pool.length, "one full round, no repeats");
  const next = genderQuestion(cfg, rng).nounId;
  assert.ok(next !== first[first.length - 1], "a new round doesn't repeat the last word");
  // Starred words keep coming back; the rest still cycle.
  const star = { [pool[0].id]: "2026-12-05", [pool[1].id]: "2026-12-05" };
  const cfg2 = { ...cfg, cycle: newCycle(), star };
  const asked = [];
  const plain = pool.length - 2;
  for (let i = 0; i < plain; i++) asked.push(genderQuestion(cfg2, rng).nounId);
  const starredHits = asked.filter(id => star[id]).length;
  assert.ok(starredHits >= 2, `starred words come up more than once a round (${starredHits})`);
  const plainAsked = asked.filter(id => !star[id]);
  assert.equal(new Set(plainAsked).size, plainAsked.length, "other words don't repeat within a round");
  for (let i = 1; i < asked.length; i++) assert.notEqual(asked[i], asked[i - 1], "never the same word twice in a row");
  // Only starred words: they cycle too.
  const cfg3 = { kind: "gender", ids: Object.keys(star), star, cycle: newCycle() };
  const two = [genderQuestion(cfg3, rng).nounId, genderQuestion(cfg3, rng).nounId];
  assert.equal(new Set(two).size, 2);
});

// ── Wurzeln: roots and prefixes ──────────────────────────────────────
test("prefix families: every prefix is known and every noun starts with its prefix", () => {
  const ids = new Set();
  for (const root of ROOTS) {
    assert.ok(root.inf && root.en && root.er && root.part && "hs".includes(root.aux) && root.stem, root.inf);
    assert.ok(root.verbs.length >= 4, `${root.inf} has enough verbs to quiz`);
    for (const v of root.verbs) {
      const pre = prefixById.get(v.p);
      assert.ok(pre && pre.type !== "noun", `${v.p}${root.inf}: verb prefix`);
      if (pre.type === "both") assert.equal(typeof v.sep, "boolean", `${v.p}${root.inf} says whether it splits`);
      assert.ok(v.en, `${v.p}${root.inf} has a meaning`);
      const f = verbForms(root, v);
      assert.ok(!ids.has(f.id), `unique ${f.id}`);
      ids.add(f.id);
    }
    for (const n of root.nouns) {
      assert.ok(prefixById.get(n.p), `${n.de}: prefix ${n.p}`);
      assert.ok(n.de.toLowerCase().startsWith(n.p), `${n.de} starts with ${n.p}`);
      assert.ok(["m", "f", "n", "pl"].includes(n.g), n.de);
      const f = nounForms(root, n);
      assert.ok(!ids.has(f.id), `unique ${f.id}`);
      ids.add(f.id);
    }
  }
  for (const p of PREFIXES) assert.ok(PREFIX_TYPES[p.type] && p.means && p.tip, p.id);
});

test("prefix verbs: separable verbs split and take ge- in the middle, inseparable ones don't", () => {
  const form = (inf, p, sep) => verbForms(rootByInf.get(inf), rootByInf.get(inf).verbs.find(v => v.p === p && (sep === undefined || v.sep === sep)));
  assert.deepEqual([form("kommen", "an").er, form("kommen", "an").perfekt], ["kommt … an", "ist angekommen"]);
  assert.deepEqual([form("kommen", "be").er, form("kommen", "be").perfekt], ["bekommt", "hat bekommen"]);
  assert.equal(form("stehen", "miss").inf, "missverstehen");
  assert.equal(form("stehen", "miss").perfekt, "hat missverstanden");
  assert.equal(form("setzen", "über", false).perfekt, "hat übersetzt");
  assert.equal(form("setzen", "über", true).perfekt, "hat übergesetzt");
  assert.notEqual(form("setzen", "über", false).id, form("setzen", "über", true).id);
  assert.equal(form("fallen", "ge").perfekt, "hat gefallen");
  assert.equal(form("nehmen", "ab").er, "nimmt … ab");
  assert.equal(form("ziehen", "um", true).perfekt, "ist umgezogen");
});

test("prefix drill: questions are answerable, items match the item list, off items stay off", () => {
  const rng = seeded(11);
  const items = new Set(drillItems({ kind: "prefix" }).map(i => i.id));
  for (let i = 0; i < 600; i++) {
    const q = drillQuestion({ kind: "prefix" }, rng);
    assert.ok(q.choices.includes(q.answer), `${q.key}: answer is a choice`);
    assert.equal(new Set(q.choices).size, q.choices.length, `${q.key}: no duplicate choices`);
    assert.ok(q.choices.length >= 2, q.key);
    assert.ok(items.has(q.item), `${q.item} is listed`);
  }
  const kommen = drillItems({ kind: "prefix", roots: ["kommen"] }).map(i => i.id);
  const off = Object.fromEntries(kommen.slice(1).map(id => [id, true]));
  for (let i = 0; i < 20; i++) assert.equal(drillQuestion({ kind: "prefix", roots: ["kommen"], off }, rng).item, kommen[0]);
  assert.ok(TOOLS.some(t => t.id === "prefix"));
});

console.log(`DeutschFuchs: ${passed} checks passed.`);
