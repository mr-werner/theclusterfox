// LimberFox checks: node src/features/limber/tests/validate.mjs
import assert from "node:assert/strict";

import { AREAS, DEFAULT_FOCUS, areaById } from "../data/areas.js";
import { CHECKS, checkById } from "../data/checks.js";
import { GEAR, PLACES, TYPES, moves, movesById } from "../data/moves.js";
import { LEVELS, MINUTES, PRESETS, addDays, areaRoutine, cleanOptions, doseText, presetRoutine, routineFor, streak, todaysRoutine } from "../model/routine.js";
import { areasToWork, fmtValue, rating, summarize } from "../model/checks.js";
import { emptyData, normalizeData } from "../state/limberStore.js";
import { launchTargets, planItems } from "../model/planLink.js";
import { spotsFor } from "../model/spots.js";
import { exercisesById } from "../../lift/data/exercises.js";
import { muscles } from "../../lift/data/muscles.js";
import * as catalog from "../../dev/catalog/loaders.js";
import { CALM_THEME, MOTIONS, limberEfforts, tone } from "../model/motion.js";
import { repFor } from "../../lift/data/activation.js";
import { solveBody } from "../../lift/model/bodyPoses.js";
import { makeBody } from "../../lift/anatomy3d/bodyRig.js";

let passed = 0;
const test = async (name, fn) => {
  await fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
};

const liftGroups = new Set(muscles.map(m => m.id));
const types = new Set(TYPES.map(t => t.id));

await test("every move is complete", () => {
  assert.equal(movesById.size, moves.length, "move ids are unique");
  for (const m of moves) {
    assert.ok(types.has(m.type), `${m.id} type`);
    assert.ok(PLACES[m.place], `${m.id} place`);
    assert.ok([1, 2, 3].includes(m.level), `${m.id} level`);
    assert.ok(m.areas.length && m.areas.every(a => areaById.has(a)), `${m.id} areas`);
    assert.ok(m.steps.length >= 3 && m.tip, `${m.id} steps and tip`);
    assert.ok(Boolean(m.dose.secs) !== Boolean(m.dose.reps), `${m.id} has secs or reps, not both`);
    assert.ok(m.dose.sets >= 1 && m.dose.sets <= 3, `${m.id} sets`);
    for (const g of [...m.stretch, ...m.work]) assert.ok(liftGroups.has(g), `${m.id} muscle ${g}`);
    for (const g of m.gear) assert.ok(GEAR[g], `${m.id} gear ${g}`);
    if (m.lift) assert.ok(exercisesById.has(m.lift), `LiftFox has ${m.lift}`);
    if (m.deskFor) {
      assert.ok(movesById.has(m.deskFor), `${m.id} deskFor`);
      assert.notEqual(m.place, "floor", `${m.id} is a desk stand-in`);
    }
  }
});

await test("every area lists real moves, a real check and real muscles", () => {
  for (const a of AREAS) {
    assert.ok(a.why && a.signs.length && a.habits.length && a.spots.length, `${a.id} has content`);
    assert.ok(checkById.has(a.check) && checkById.get(a.check).area === a.id, `${a.id} check`);
    assert.ok(a.open.length >= 3 && a.wake.length >= 2, `${a.id} has enough moves`);
    for (const id of [...a.open, ...a.wake]) assert.ok(movesById.has(id), `${a.id} move ${id}`);
    for (const id of a.open) assert.ok(["mobility", "stretch"].includes(movesById.get(id).type) || id === "wall-hinge", `${a.id} opens with ${id}`);
    for (const id of a.wake) assert.ok(["activate", "strength"].includes(movesById.get(id).type), `${a.id} wakes with ${id}`);
    for (const g of [...a.tight, ...a.weak]) assert.ok(liftGroups.has(g), `${a.id} muscle ${g}`);
    for (const s of a.spots) assert.ok(["front", "back"].includes(s.view) && s.x > 0 && s.x <= 100 && s.y > 0 && s.y < 430, `${a.id} spot`);
  }
  for (const id of DEFAULT_FOCUS) assert.ok(areaById.has(id));
  // Every move is reachable from some area.
  const listed = new Set(AREAS.flatMap(a => [...a.open, ...a.wake]));
  const orphans = moves.filter(m => !listed.has(m.id)).map(m => m.id);
  assert.ok(orphans.every(id => PRESETS.some(p => p.moves.includes(id)) || movesById.get(id).deskFor), `moves no area uses: ${orphans}`);
});

await test("every check is complete", () => {
  for (const c of CHECKS) {
    assert.ok(areaById.has(c.area), `${c.id} area`);
    assert.ok(["length", "secs", "grade"].includes(c.kind), `${c.id} kind`);
    assert.ok(c.how.length >= 3 && c.meaning, `${c.id} how and meaning`);
    if (c.kind === "grade") assert.equal(c.grades.length, 3, `${c.id} has three grades`);
  }
});

const combos = [];
for (const focus of [...AREAS.map(a => [a.id]), DEFAULT_FOCUS, AREAS.map(a => a.id), ["neck", "wrists"]])
  for (const minutes of MINUTES)
    for (const level of LEVELS.map(l => l.id))
      for (const desk of [false, true])
        for (const band of [false, true]) combos.push({ focus, minutes, level, desk, band });

await test(`all ${combos.length} option combinations build sane routines on 14 days`, () => {
  for (const opts of combos) {
    for (let d = 0; d < 14; d++) {
      const day = addDays("2026-12-01", d);
      const r = todaysRoutine(opts, day);
      const label = `${JSON.stringify(opts)} ${day}`;
      assert.ok(r.items.length >= 1, `items ${label}`);
      assert.equal(new Set(r.items.map(i => i.id)).size, r.items.length, `no repeats ${label}`);
      assert.ok(r.minutes <= opts.minutes + 2, `fits the time ${label}: ${r.minutes}`);
      for (const i of r.items) {
        const m = movesById.get(i.id);
        assert.ok(m.level <= opts.level, `level ${label} ${m.id}`);
        if (opts.desk) assert.notEqual(m.place, "floor", `desk ${label} ${m.id}`);
        if (!opts.band) assert.ok(!m.gear.includes("band"), `band ${label} ${m.id}`);
        if (!opts.desk) assert.ok(!m.deskFor, `no desk stand-ins away from a desk ${label} ${m.id}`);
        assert.ok(doseText(i));
      }
      // Opened up before woken up.
      const order = { mobility: 0, stretch: 1, activate: 2, strength: 3 };
      const ranks = r.items.map(i => order[movesById.get(i.id).type]);
      assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b), `order ${label}`);
    }
  }
});

await test("default routines fill most of the time and include both halves", () => {
  for (const minutes of [10, 15]) {
    const r = todaysRoutine({ minutes }, "2026-12-13");
    assert.ok(r.minutes >= minutes - 2, `${minutes} min routine is ${r.minutes}`);
    const kinds = new Set(r.items.map(i => movesById.get(i.id).type));
    assert.ok((kinds.has("mobility") || kinds.has("stretch")) && (kinds.has("activate") || kinds.has("strength")));
  }
  // Routines turn from day to day.
  const a = todaysRoutine({}, "2026-12-13").items.map(i => i.id).join();
  const b = todaysRoutine({}, "2026-12-14").items.map(i => i.id).join();
  assert.notEqual(a, b);
});

await test("presets, area routines and links resolve", () => {
  for (const p of PRESETS) {
    for (const id of p.moves) assert.ok(movesById.has(id), `${p.id} ${id}`);
    if (p.desk) for (const id of p.moves) assert.notEqual(movesById.get(id).place, "floor", `${p.id} is desk-only`);
    const r = presetRoutine(p.id, {});
    assert.ok(r.minutes >= 1 && r.minutes <= 12, `${p.id} ${r.minutes} min`);
    assert.deepEqual(routineFor(`preset:${p.id}`, {}, "2026-12-13"), r);
  }
  for (const a of AREAS) {
    const r = areaRoutine(a.id, {});
    assert.ok(r.items.length >= 2 && r.minutes <= 7, `${a.id} fix`);
    assert.ok(routineFor(`area:${a.id}`, {}, "2026-12-13"));
  }
  assert.equal(routineFor("nope", {}, "2026-12-13"), null);
  assert.equal(routineFor("area:nope", {}, "2026-12-13"), null);
});

await test("options and saved data normalize", () => {
  assert.deepEqual(cleanOptions({ focus: ["bogus"] }).focus, DEFAULT_FOCUS);
  assert.deepEqual(normalizeData(null), emptyData());
  const d = normalizeData({
    prefs: { focus: ["neck", "neck", "x"], minutes: 7, level: 9, unit: "cm", time: "07:30", breakEvery: 45, setupAt: "2026-12-01", sound: false },
    log: { "2026-12-01": { routines: ["today", "preset:morning", "bad id!"], minutes: 12 }, nope: {}, "2026-12-02": { routines: [] } },
    results: [
      { check: "kneeWall", day: "2026-12-01", side: "left", value: 9.2 },
      { check: "kneeWall", day: "2026-12-01", side: "up", value: 9.2 },
      { check: "thomas", day: "2026-12-01", side: "right", value: 5 },
      { check: "wallHead", day: "2026-12-01", side: "left", value: 1 },
      { check: "nope", day: "2026-12-01", value: 1 },
    ],
  });
  assert.deepEqual(d.prefs.focus, ["neck"]);
  assert.equal(d.prefs.minutes, 10);
  assert.equal(d.prefs.level, 1);
  assert.equal(d.prefs.unit, "cm");
  assert.equal(d.prefs.breakEvery, 45);
  assert.equal(d.prefs.sound, false);
  assert.deepEqual(Object.keys(d.log), ["2026-12-01"]);
  assert.deepEqual(d.log["2026-12-01"].routines, ["today", "preset:morning"]);
  assert.equal(d.results.length, 3);
  assert.equal(d.results.find(r => r.check === "wallHead").side, null, "not a per-side check");
  assert.equal(d.results.find(r => r.check === "kneeWall" && r.side === null)?.side, null);
});

await test("check results rate, format and point at areas", () => {
  const knee = checkById.get("kneeWall");
  assert.equal(rating(knee, 12), 2);
  assert.equal(rating(knee, 7), 1);
  assert.equal(rating(knee, 3), 0);
  assert.equal(fmtValue(knee, 10.16, "in"), "4 in");
  assert.equal(fmtValue(checkById.get("toeTouch"), 5, "cm"), "+5 cm");
  assert.equal(fmtValue(checkById.get("thomas"), 2), "Good");
  const results = [
    { id: "b", check: "kneeWall", day: "2026-12-10", side: "left", value: 8 },
    { id: "a", check: "kneeWall", day: "2026-12-01", side: "left", value: 5 },
    { id: "c", check: "thomas", day: "2026-12-10", side: "left", value: 2 },
    { id: "d", check: "wallHead", day: "2026-12-10", side: null, value: 0 },
  ];
  const s = summarize(results).get("kneeWall").left;
  assert.equal(s.latest.id, "b");
  assert.equal(s.first.id, "a");
  assert.deepEqual(areasToWork(results), ["neck", "ankles"]);
});

await test("streaks count back from today or yesterday", () => {
  const log = { "2026-12-10": {}, "2026-12-11": {}, "2026-12-12": {} };
  assert.equal(streak(log, "2026-12-12"), 3);
  assert.equal(streak(log, "2026-12-13"), 3);
  assert.equal(streak(log, "2026-12-14"), 0);
});

await test("TaskFox gets a daily routine once set up", () => {
  assert.deepEqual(planItems(null, "2026-12-01", "2026-12-07"), []);
  const raw = { prefs: { setupAt: "2026-12-03", time: "07:00" }, log: { "2026-12-03": { routines: ["today"], minutes: 10 } } };
  const items = planItems(raw, "2026-12-01", "2026-12-07", "2026-12-05");
  assert.equal(items.length, 5);
  assert.equal(items[0].day, "2026-12-03");
  assert.equal(items[0].done, true);
  assert.equal(items[1].action, "Start");
  assert.equal(items[2].href, "/limber?play=today");
  assert.equal(items[4].action, "Open");
  assert.ok(items.every(i => i.time === "07:00" && i.href.startsWith("/limber")));
  assert.ok(launchTargets(raw).every(t => t.href.startsWith("/limber")));
});

await test("body map spots cover every area", () => {
  const all = [...spotsFor("front", []), ...spotsFor("back", [])];
  for (const a of AREAS) assert.ok(all.some(s => s.id === a.id), `${a.id} spot`);
  assert.ok(spotsFor("front", ["hips"]).find(s => s.id === "hips").on);
});

await test("the dev catalog lists every move, area and check", async () => {
  const { groups } = await catalog.limberfox();
  const count = groups.reduce((s, g) => s + g.items.length, 0);
  assert.equal(count, moves.length + AREAS.length + CHECKS.length);
});

await test("every animated move is a real move with a pose that solves", () => {
  const finite = (o, path) => {
    if (typeof o === "number") assert.ok(Number.isFinite(o), `${path} is not a number`);
    else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) finite(v, `${path}.${k}`);
  };
  for (const [id, m] of Object.entries(MOTIONS)) {
    assert.ok(movesById.has(id), `${id}: no such move`);
    assert.ok(m.muscles.length, `${id}: no muscles`);
    for (const mu of m.muscles) assert.ok(mu.name && mu.match instanceof RegExp, `${id}: unknown muscle ${mu.id}`);
    for (const pose of [m.rigOptions.pose, m.rigOptions.pose2d].filter(Boolean)) {
      for (const depth of [0, 0.5, 1]) for (const stride of [0, 1]) finite(solveBody(pose, depth, { depth, stride, at: 0.5 }), `${id} ${pose} @${depth}`);
    }
  }
});

await test("every move has a moving demo, and the rig can pose it in 3D", () => {
  for (const m of moves) assert.ok(MOTIONS[m.id], `${m.id} has no animation`);
  for (const m of Object.values(MOTIONS)) {
    const rig = makeBody(m.rigOptions);
    for (const depth of [0, 0.5, 1]) {
      const p = rig.pose(depth, { depth, stride: 1, at: 0.3 });
      const pts = [...p.sides.flatMap(s => [s.shoulder, s.elbow, s.wrist, s.tip]), ...p.knees, ...p.ankles, p.points.head, p.points.lumbar];
      assert.ok(pts.every(v => Number.isFinite(v.x + v.y + v.z)), `${m.id}: 3D pose breaks at ${depth}`);
      // Nothing sinks far into the floor.
      assert.ok(pts.every(v => v.y > -0.08), `${m.id}: below the floor at ${depth}`);
    }
  }
});

await test("demo timing and colours stay in range", () => {
  for (const m of Object.values(MOTIONS)) {
    for (let ms = 0; ms < 2 * m.cycleMs; ms += m.cycleMs / 10) {
      const rep = repFor(m, ms);
      assert.ok(rep.depth >= 0 && rep.depth <= 1 && rep.label, `${m.id}: bad rep at ${ms}`);
      for (const [mid, v] of Object.entries(limberEfforts(m, rep))) {
        assert.ok(v >= 0 && v <= 1, `${m.id} ${mid}: ${v}`);
        const slot = CALM_THEME.slotValue(m.muscles.find(x => x.id === mid), v);
        assert.ok(slot >= 0 && slot <= 3);
      }
    }
  }
  assert.match(tone("stretch", 1), /^rgb\(\d+ \d+ \d+\)$/);
});

console.log(`LimberFox: ${passed} checks passed`);
