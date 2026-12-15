// The muscle demos: activation data, the 3D push-up rig and the 2D drawing.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Vector3 } from 'three';

import { BY_EXERCISE as BY_EXERCISE_LOCAL, MOVEMENTS, effortRgb, efforts, movementFor, muscleForPart, repAt, repFor } from '../data/activation.js';
import { musclesById } from '../data/muscles.js';
import { exercisesById } from '../data/exercises.js';
import { normalizeData } from '../state/liftStore.js';
import { makePushup, restJoints } from '../anatomy3d/pushupRig.js';
import { FLOOR, SHAPES, makePushup2d } from '../model/pushup2d.js';
import { SHAPES as BODY_SHAPES, makeBody2d } from '../model/body2d.js';
import { POSES, LEN, solveBody as solveBodyFor } from '../model/bodyPoses.js';
import { makeBody, bindBody } from '../anatomy3d/bodyRig.js';

const pushup = MOVEMENTS.pushup;
assert.equal(movementFor(exercisesById.get('push-up')), pushup);
// Every exercise in the library has its muscle view now.
for (const id of exercisesById.keys()) assert(movementFor(exercisesById.get(id)), `${id}: no muscle view yet`);

// Every muscle belongs to a real LiftFox group and matches parts in the 3D model.
const index = JSON.parse(fs.readFileSync(new URL('../../../../public/anatomy/index.json', import.meta.url)));
const muscleParts = index.parts.filter(p => p.layer === 'muscles');
for (const movement of Object.values(MOVEMENTS)) {
  const ids = new Set();
  for (const m of movement.muscles) {
    assert(!ids.has(m.id), `${movement.name}: ${m.id} twice`);
    ids.add(m.id);
    assert(musclesById.has(m.group), `${movement.name} ${m.id}: unknown group ${m.group}`);
    assert(m.peak > 0 && m.peak <= 1, `${movement.name} ${m.id}: peak out of range`);
    assert(m.role === 'mover' || m.role === 'brace', `${movement.name} ${m.id}: role`);
    assert(muscleParts.some(p => muscleForPart(movement, p.name)?.id === m.id), `${movement.name} ${m.id}: matches no 3D part`);
  }
}
assert.equal(muscleForPart(pushup, 'Sternocostal part of left pectoralis major').id, 'pecMajor');

// The rep runs top → bottom → top, and the chest works hardest at the bottom.
assert.equal(repAt(0, pushup.cycleMs).depth, 0);
assert.equal(repAt(pushup.cycleMs * 0.45, pushup.cycleMs).depth, 1);
assert.equal(repAt(pushup.cycleMs * 0.9, pushup.cycleMs).depth, 0);
const top = efforts(pushup, { depth: 0, pressing: false });
const bottom = efforts(pushup, { depth: 1, pressing: true });
assert(bottom.pecMajor > top.pecMajor + 0.4);
assert(bottom.pecMajor > bottom.biceps);
for (const v of Object.values(bottom)) assert(v >= 0 && v <= 1);
assert.deepEqual(effortRgb(0), effortRgb(0.1), 'barely working stays grey');
assert(effortRgb(1)[0] > effortRgb(1)[1] * 5, 'full effort is red');

// 3D rig: hands stay planted, bones keep their length, the chest drops.
const rig = makePushup();
const joints = restJoints();
const upperLen = joints[0].shoulder.distanceTo(joints[0].elbow);
const foreLen = joints[0].elbow.distanceTo(joints[0].wrist);
// Shoulder to wrist with the elbow all but straight.
const REACH_STRAIGHT = (upperLen + foreLen) * 0.95;
let lastShoulderY = Infinity;
for (const depth of [0, 0.5, 1]) {
  const pose = rig.pose(depth);
  for (const s of pose.sides) {
    assert(Math.abs(s.shoulder.distanceTo(s.elbow) - upperLen) < 1e-6);
    assert(Math.abs(s.elbow.distanceTo(s.wrist) - foreLen) < 1e-6);
    // The forearm rotation lands the wrist where the hand is.
    const end = joints[0].wrist.clone().sub(joints[0].elbow).applyQuaternion(s.qForeWrist);
    assert(end.length() > 0);
    assert(s.elbow.y > 0.05, 'elbow above the floor');
  }
  const y = pose.sides[0].shoulder.y;
  assert(y < lastShoulderY);
  lastShoulderY = y;
}
assert(rig.top > rig.bottom && rig.bottom > 0);
const wristL = rig.pose(0).sides[0].wrist;
assert.deepEqual(rig.pose(1).sides[0].wrist.toArray(), wristL.toArray(), 'hands stay put');
assert(new Vector3(...wristL.toArray()).y < 0.05);

// 2D: every coloured shape has activation data; the body stays above the floor.
for (const list of [...Object.values(SHAPES), ...Object.values(BODY_SHAPES)]) {
  for (const s of list) if (s.muscle) assert(Object.values(MOVEMENTS).some(mv => mv.muscles.some(m => m.id === s.muscle)), `2D shape for unknown ${s.muscle}`);
}
const rig2 = makePushup2d();
for (const depth of [0, 1]) {
  const { bones } = rig2.pose(depth);
  for (const b of Object.values(bones)) for (const p of [b.from, b.to]) assert(p[1] <= FLOOR + 0.5, 'below the floor');
}

// The push-up family: each variant leads with the muscles it's known for.
{
  const lead = key => [...MOVEMENTS[key].muscles].sort((a, b) => b.peak - a.peak)[0].id;
  const peak = (key, id) => MOVEMENTS[key].muscles.find(m => m.id === id).peak;
  for (const id of ['incline-push-up', 'decline-push-up', 'diamond-push-up', 'pike-push-up', 'plank']) {
    assert(movementFor(exercisesById.get(id)), `${id}: no muscle view`);
  }
  assert(peak('inclinePushup', 'pecMajor') < peak('pushup', 'pecMajor'), 'incline is easier than the floor');
  assert(peak('declinePushup', 'frontDelt') > peak('pushup', 'frontDelt'), 'decline loads the front shoulder');
  assert.equal(lead('diamondPushup'), 'triceps');
  assert.equal(lead('pikePushup'), 'frontDelt');
  assert.equal(lead('plank'), 'abs');
  // A hold stays put and every muscle sits at its peak.
  const plank = MOVEMENTS.plank;
  assert.deepEqual(repFor(plank, 0), repFor(plank, 1234));
  assert(plank.muscles.every(m => m.role === 'brace'));
  const held = efforts(plank, repFor(plank, 500));
  for (const m of plank.muscles) assert.equal(held[m.id], m.peak);

  // Every variant's 3D pose keeps the hands planted, bones their length,
  // elbows off the floor, and moves the shoulders down; its 2D drawing stays
  // above the floor and inside its frame.
  for (const [key, movement] of Object.entries(MOVEMENTS)) {
    if (movement.rig !== 'pushup') continue;
    const options = movement.rigOptions ?? {};
    const r3 = makePushup({ chestGap: 0.08, ...options });
    const held3 = movement.hold != null;
    const p0 = r3.pose(0);
    for (const depth of [0, 0.25, 0.5, 0.75, 1]) {
      const pose = r3.pose(depth);
      pose.sides.forEach((s, side) => {
        assert(Math.abs(s.elbow.distanceTo(s.wrist) - foreLen) < 1e-3, `${key}: forearm length`);
        if (!options.forearms) assert(Math.abs(s.shoulder.distanceTo(s.elbow) - upperLen) < 1e-6, `${key}: upper arm length`);
        assert(s.elbow.y > 0.04, `${key}: elbow through the floor at ${depth}`);
        assert.deepEqual(s.wrist.toArray(), p0.sides[side].wrist.toArray(), `${key}: hands move`);
        // The posed forearm runs from the elbow to the hand.
        const end = s.elbow.clone().add(joints[side].wrist.clone().sub(joints[side].elbow).applyQuaternion(s.qForeWrist));
        assert(end.distanceTo(s.wrist) < 0.01, `${key}: forearm misses the wrist`);
      });
    }
    if (!held3) assert(r3.pose(1).sides[0].shoulder.y < p0.sides[0].shoulder.y - 0.08, `${key}: shoulders barely move`);
    const r2 = makePushup2d(options);
    const [vx, vy, vw, vh] = r2.view;
    for (const depth of [0, 0.5, 1]) {
      const { bones } = r2.pose(depth);
      for (const b of Object.values(bones)) {
        for (const p of [b.from, b.to]) {
          assert(p[1] <= FLOOR + 0.5, `${key}: 2D below the floor`);
          assert(p[0] >= vx && p[0] <= vx + vw && p[1] >= vy && p[1] <= vy + vh, `${key}: 2D outside its frame`);
        }
      }
    }
  }
  // The pike bends at the hips; the others stay straight.
  assert(makePushup({ pike: true }).pose(0).legs);
  assert.equal(makePushup().pose(0).legs, undefined);
}

// Squats, hinges and bridges: one standing/lying rig, in 2D and 3D.
{
  const lead = key => [...MOVEMENTS[key].muscles].sort((a, b) => b.peak - a.peak)[0].id;
  const batch = {
    'bodyweight-squat': 'quads', 'goblet-squat': 'quads', 'back-squat': 'quads', 'jump-squat': 'quads', 'wall-sit': 'quads',
    'romanian-deadlift': 'hamstrings', deadlift: 'lowerBack', 'db-rdl': 'hamstrings', 'kb-swing': 'glutes', 'single-leg-rdl': 'hamstrings',
    'glute-bridge': 'glutes', 'single-leg-bridge': 'glutes', 'hip-thrust': 'glutes', 'db-hip-thrust': 'glutes', 'hamstring-walkout': 'hamstrings',
    'split-squat': 'quads', 'bulgarian-split-squat': 'quads', 'walking-lunge': 'quads', 'db-lunge': 'quads', 'step-up': 'quads',
    'db-bench-press': 'pecMajor', 'barbell-bench-press': 'pecMajor', 'incline-db-press': 'pecMajor', 'db-floor-press': 'pecMajor', 'close-grip-bench': 'triceps',
    'db-shoulder-press': 'frontDelt', 'barbell-ohp': 'frontDelt', 'machine-shoulder-press': 'frontDelt', 'machine-chest-press': 'pecMajor', 'band-chest-press': 'pecMajor',
    'pull-up': 'lats', 'chin-up': 'lats', 'negative-pull-up': 'lats', 'lat-pulldown': 'lats', 'dead-hang': 'forearms',
    'db-row': 'lats', 'barbell-row': 'lats', 'inverted-row': 'lats', 'seated-cable-row': 'lats', 'band-row': 'lats',
    'kb-row': 'lats', 'machine-row': 'lats', 'db-shrug': 'traps', 'barbell-shrug': 'traps', 'farmer-carry': 'forearms',
    'lateral-raise': 'sideDelt', 'band-lateral-raise': 'sideDelt', 'cable-lateral-raise': 'sideDelt', 'rear-delt-fly': 'rearDelt', 'prone-y-raise': 'traps',
    'band-pull-apart': 'rearDelt', 'face-pull': 'rearDelt', 'db-fly': 'pecMajor', 'cable-fly': 'pecMajor', dips: 'pecMajor',
    'db-curl': 'biceps', 'hammer-curl': 'biceps', 'barbell-curl': 'biceps', 'band-curl': 'biceps', 'cable-curl': 'biceps',
    'kb-curl': 'biceps', 'towel-curl': 'biceps', 'overhead-db-extension': 'triceps', 'skull-crusher': 'triceps', 'cable-pushdown': 'triceps',
    'band-pushdown': 'triceps', 'bench-dip': 'triceps', 'wrist-curl': 'forearms', 'towel-wring': 'forearms', superman: 'lowerBack',
    crunch: 'abs', 'dead-bug': 'abs', 'leg-raise': 'abs', 'bicycle-crunch': 'obliques', 'russian-twist': 'obliques',
    'hanging-knee-raise': 'abs', 'cable-crunch': 'abs', 'side-plank': 'obliques', 'pallof-press': 'obliques', 'kb-windmill': 'obliques',
    'bird-dog': 'lowerBack', 'back-extension': 'lowerBack', 'nordic-curl': 'hamstrings', 'band-leg-curl': 'hamstrings', 'machine-leg-curl': 'hamstrings',
    'leg-press': 'quads', 'leg-extension': 'quads', 'band-kickback': 'glutes', 'kb-goblet-squat': 'quads', 'calf-raise': 'calves',
    'db-calf-raise': 'calves', 'machine-calf-raise': 'calves',
  };
  for (const [id, leader] of Object.entries(batch)) {
    const movement = movementFor(exercisesById.get(id));
    assert(movement, `${id}: no muscle view`);
    assert.equal(movement.rig, 'body');
    assert(POSES[movement.rigOptions.pose], `${id}: no pose`);
    assert.equal(lead(BY_EXERCISE_LOCAL[id]), leader, `${id} should lead with ${leader}`);
  }
  assert(MOVEMENTS.hipThrust.muscles.find(m => m.id === 'glutes').peak > MOVEMENTS.backSquat.muscles.find(m => m.id === 'glutes').peak, 'hip thrust beats the squat for glutes');
  assert(MOVEMENTS.jumpSquat.muscles.find(m => m.id === 'calves').peak > MOVEMENTS.bodyweightSquat.muscles.find(m => m.id === 'calves').peak);

  // Bridges work on the way up (depth 1 is hips up); a jump leaves the floor.
  const bridgeRep = repFor(MOVEMENTS.gluteBridge, MOVEMENTS.gluteBridge.cycleMs * 0.2);
  assert(bridgeRep.pressing && bridgeRep.label === 'Lifting');
  const jump = MOVEMENTS.jumpSquat;
  assert(repFor(jump, jump.cycleMs * 0.88).air > 0.9, 'in the air at the top');
  assert.equal(repFor(jump, jump.cycleMs * 0.3).air, undefined);
  assert.equal(repFor(MOVEMENTS.wallSit, 777).depth, 1, 'the wall sit holds at the bottom');

  for (const [key, movement] of Object.entries(MOVEMENTS)) {
    if (movement.rig !== 'body') continue;
    const r3 = makeBody(movement.rigOptions);
    const r2 = makeBody2d(movement.rigOptions);
    const floorCore = ['crunch', 'deadBug', 'legRaise', 'bicycleCrunch', 'russianTwist'].includes(key);
    const legCurl = ['bandLegCurl', 'machineLegCurl'].includes(key);
    const lying = floorCore || legCurl || key === 'sidePlank' || /bridge|thrust|walkout|benchPress|floorPress|closeGrip|dbFly|skullCrusher/i.test(key);
    const hanging = /pullUp|chinUp|deadHang|hangingKneeRaise/i.test(key);
    // Kneeling: the knees rest on the floor.
    const kneeling = ['cableCrunch', 'birdDog', 'nordicCurl', 'bandKickback'].includes(key);
    // Presses and pulls hold the body still and move the hands.
    const handsMove = !floorCore && !legCurl && !['hangingKneeRaise', 'nordicCurl', 'backExtension', 'legExtension'].includes(key) && /Press|closeGrip|Ohp|Pulldown|dbRow|barbellRow|seatedCableRow|bandRow|kbRow|machineRow|Raise|Fly|PullApart|facePull|Curl|Extension|skullCrusher|Pushdown/.test(key);
    // Long but not lying down: framed by length, shoulders up off the floor.
    const reclined = ['dbRow', 'invertedRow', 'proneYRaise', 'superman', 'birdDog', 'backExtension', 'nordicCurl', 'bandKickback', 'legPress'].includes(key);
    // Only the legs move, the body still on a machine or the floor.
    const legsMove = ['legPress', 'legExtension', 'bandKickback'].includes(key);
    // Only the hands move at the wrist; checked on their own below.
    const wristOnly = ['wristCurl', 'towelWring'].includes(key);
    const reps = [0, 0.25, 0.5, 0.75, 1].map(depth => ({ depth, rep: {} }));
    if (movement.jump) reps.push({ depth: 0, rep: { air: 1 } });
    const firstAnkle = r3.pose(0, {}).ankles[0];
    for (const { depth, rep } of reps) {
      const p = r3.pose(depth, rep);
      // Bones keep their length: the leg chain and the arms.
      for (let side = 0; side < 2; side++) {
        const s = p.sides[side];
        assert(Math.abs(s.shoulder.distanceTo(s.elbow) - upperLen) < 1e-6, `${key}: upper arm length`);
        assert(Math.abs(s.elbow.distanceTo(s.wrist) - foreLen) < 1e-6, `${key}: forearm length`);
        assert(Math.abs(p.hips[side].distanceTo(p.knees[side]) - 0.425) < 0.003, `${key}: thigh length`);
        assert(Math.abs(p.knees[side].distanceTo(p.ankles[side]) - 0.395) < 0.003, `${key}: shin length`);
        assert(p.knees[side].y > (kneeling ? 0.04 : 0.1) && p.hips[side].y > 0.1, `${key}: knee or hip through the floor at ${depth}`);
        assert(s.wrist.y > 0.02, `${key}: hand through the floor`);
      }
      // The near ankle lands where the side-on pose puts it, and stays on the
      // floor unless the move walks or jumps.
      const a2 = p.flat.legs[0].ankle;
      // (The side plank is rolled onto its side after, so its ankle moves.)
      if (key !== 'sidePlank') assert(Math.abs(p.ankles[0].y - a2[1]) < 0.01 && Math.abs(p.ankles[0].z - a2[0]) < 0.01, `${key}: ankle off its spot`);
      if (!movement.jump && !hanging && !['hamstringWalkout', 'walkingLunge', 'farmerCarry', 'dips', 'towelCurl', 'superman', 'deadBug', 'legRaise', 'bicycleCrunch', 'bandLegCurl', 'machineLegCurl', 'legPress', 'legExtension', 'bandKickback', 'calfRaise', 'dbCalfRaise', 'machineCalfRaise'].includes(key)) assert(p.ankles[0].distanceTo(firstAnkle) < 0.01, `${key}: the planted foot slides at ${depth}`);
      if (lying) assert(p.flat.shoulder[1] < 0.6, `${key}: shoulders should be down`);
      // 2D: every joint above the floor and inside the frame.
      const [vx, vy, vw, vh] = r2.view;
      const d2 = r2.pose(depth, rep);
      for (const bones of [d2.near, d2.far]) {
        for (const [name, b] of Object.entries(bones)) {
          if (!b.from) continue;
          for (const pt of [b.from, b.to]) {
            assert(pt[1] <= FLOOR + 1, `${key}: 2D ${name} below the floor at ${depth}`);
            assert(pt[0] >= vx && pt[0] <= vx + vw && pt[1] >= vy && pt[1] <= vy + vh, `${key}: 2D outside its frame`);
          }
        }
      }
    }
    if (movement.hold == null && !wristOnly) {
      // Standing moves move the shoulders; lying ones the hips (or the feet).
      const part = p => (legsMove ? p.ankles[0] : handsMove ? p.sides[0].wrist : key === 'farmerCarry' || key === 'hangingKneeRaise' ? p.ankles[1] : lying || reclined ? (key === 'hamstringWalkout' ? p.ankles[0] : ['superman', 'crunch', 'backExtension'].includes(key) ? p.sides[0].shoulder : ['deadBug', 'legRaise', 'bicycleCrunch', 'birdDog'].includes(key) ? p.ankles[1] : legCurl ? p.ankles[0] : key === 'russianTwist' ? p.sides[0].grip : p.hips[0]) : p.sides[0].shoulder);
      const moved = part(r3.pose(0, {})).distanceTo(part(r3.pose(1, {})));
      // A shrug is a short lift: the shoulders rise about 5 cm.
      assert(moved > (/Shrug/.test(key) ? 0.04 : 0.1), `${key}: barely moves (${moved.toFixed(3)} m)`);
    }
    assert(r3.upright === !(lying || reclined), `${key}: camera framing`);
    // Hanging: the hands stay on the bar and the feet off the floor.
    if (hanging) {
      for (const depth of [0, 1]) {
        const p = r3.pose(depth, {});
        assert(Math.abs(p.flat.arms[0].wrist[1] - 2.15) < 0.01, `${key}: hands left the bar`);
        assert(p.ankles[0].y > 0.15, `${key}: feet on the floor`);
      }
    }
  }
  // Rows: the hands come in toward the trunk; the inverted row's chest
  // rises to its bar; a one-arm row reddens only the rowing side in 3D.
  for (const key of ['dbRow', 'barbellRow', 'seatedCableRow', 'bandRow']) {
    const r3 = makeBody(MOVEMENTS[key].rigOptions);
    const gap = d => { const p = r3.pose(d, {}); return p.sides[0].wrist.distanceTo(p.hips[0]); };
    assert(gap(1) < gap(0) - 0.1, `${key}: the hands should pull in toward the hips`);
    assert(repFor(MOVEMENTS[key], MOVEMENTS[key].cycleMs * 0.2).pressing, `${key}: works on the pull`);
  }
  {
    const r3 = makeBody({ pose: 'invertedRow' });
    // The bar prop sits just past the wrists, where the hands wrap it.
    const bar = [0, r3.props[0].center[1] - 0.045, r3.props[0].center[2]];
    const chest = d => r3.pose(d, {}).sides[0].shoulder;
    assert(chest(1).y > chest(0).y + 0.2 && Math.hypot(chest(1).y - bar[1], chest(1).z - bar[2]) < 0.2, 'inverted row: chest up to the bar');
    for (const d of [0, 1]) assert(Math.hypot(r3.pose(d, {}).sides[0].wrist.y - bar[1], r3.pose(d, {}).sides[0].wrist.z - bar[2]) < 0.03, 'inverted row: hands on the bar');
    const lats = MOVEMENTS.dbRow.muscles.find(m => m.id === 'lats');
    assert(lats.match.test('left latissimus dorsi') && !lats.match.test('right latissimus dorsi'), 'one-arm row: rowing side only');
    assert(MOVEMENTS.barbellRow.muscles.find(m => m.id === 'lowerBack').peak > MOVEMENTS.seatedCableRow.muscles.find(m => m.id === 'lowerBack').peak, 'bent over beats seated for the lower back');
  }
  // Batches 10-13. Shrugs lift the shoulders (arms with them) but not the
  // hips; one-arm moves redden only the working side.
  for (const key of ['dbShrug', 'barbellShrug']) {
    const r3 = makeBody(MOVEMENTS[key].rigOptions);
    const [lo, hi] = [r3.pose(0, {}), r3.pose(1, {})];
    assert(hi.sides[0].shoulder.y > lo.sides[0].shoulder.y + 0.04, `${key}: shoulders should rise`);
    assert(Math.abs(hi.hips[0].y - lo.hips[0].y) < 1e-6, `${key}: hips stay put`);
    assert(hi.lift.length() > 0.04 && lo.lift.length() < 1e-6, `${key}: the 3D skin should lift with the shrug`);
  }
  {
    const side = (key, id, part) => MOVEMENTS[key].muscles.find(m => m.id === id).match.test(part);
    assert(side('kbRow', 'lats', 'left latissimus dorsi') && !side('kbRow', 'lats', 'right latissimus dorsi'), 'kettlebell row: rowing side only');
    assert(side('cableLateralRaise', 'sideDelt', 'acromial part of left deltoid') && !side('cableLateralRaise', 'sideDelt', 'acromial part of right deltoid'), 'cable raise: raising side only');
  }
  // The carry walks: legs take turns, and the view travels.
  {
    const fc = MOVEMENTS.farmerCarry;
    assert.equal(repFor(fc, fc.cycleMs * 0.3).stride, 0);
    assert.equal(repFor(fc, fc.cycleMs * 1.3).stride, 1);
    const f3 = makeBody(fc.rigOptions);
    assert(f3.walks, 'farmer carry: walks');
    for (const stride of [0, 1]) {
      const p = f3.pose(0, { at: 0.5, stride, depth: 0 });
      assert(p.ankles[stride].y > p.ankles[1 - stride].y + 0.04, `farmer carry: leg ${stride} swings on stride ${stride}`);
    }
    // One step ends where the next begins, with the legs swapped.
    const end = f3.pose(0, { at: 0.999, stride: 0 });
    const next = f3.pose(0, { at: 0, stride: 1 });
    assert(end.ankles[0].distanceTo(next.ankles[0]) < 0.02 && end.ankles[1].distanceTo(next.ankles[1]) < 0.02, 'farmer carry: steps join up');
  }
  // Raises lift the hands to about shoulder height; curls keep the elbow still.
  for (const key of ['lateralRaise', 'bandLateralRaise', 'cableLateralRaise']) {
    const p = makeBody(MOVEMENTS[key].rigOptions).pose(1, {});
    assert(Math.abs(p.sides[0].wrist.y - p.sides[0].shoulder.y) < 0.12, `${key}: hand near shoulder height at the top`);
  }
  for (const key of ['dbCurl', 'hammerCurl', 'barbellCurl', 'bandCurl', 'cableCurl']) {
    const r3 = makeBody(MOVEMENTS[key].rigOptions);
    const [lo, hi] = [r3.pose(0, {}), r3.pose(1, {})];
    assert(lo.sides[0].elbow.distanceTo(hi.sides[0].elbow) < 0.06, `${key}: the elbow should stay by the side`);
    assert(hi.sides[0].wrist.y > lo.sides[0].wrist.y + 0.3, `${key}: the hands curl up`);
  }
  // Batch 14. The kettlebell and towel curls keep the elbow still too; the
  // towel's foot rises with the hands and only that leg braces; extensions
  // hold the upper arm still while the forearm straightens.
  for (const key of ['kbCurl', 'towelCurl']) {
    const r3 = makeBody(MOVEMENTS[key].rigOptions);
    const [lo, hi] = [r3.pose(0, {}), r3.pose(1, {})];
    assert(lo.sides[0].elbow.distanceTo(hi.sides[0].elbow) < 0.06, `${key}: the elbow should stay by the side`);
    assert(hi.sides[0].wrist.y > lo.sides[0].wrist.y + 0.25, `${key}: the hands curl up`);
  }
  {
    const t3 = makeBody({ pose: 'towelCurl' });
    const [lo, hi] = [t3.pose(0, {}), t3.pose(1, {})];
    assert(hi.ankles[0].y > lo.ankles[0].y + 0.2, 'towel curl: the foot rises with the towel');
    assert(lo.ankles[1].distanceTo(hi.ankles[1]) < 0.01, 'towel curl: the other foot stays down');
    const ham = MOVEMENTS.towelCurl.muscles.find(m => m.id === 'hamstrings');
    assert(ham.match.test('left biceps femoris') && !ham.match.test('right biceps femoris'), 'towel curl: towel leg only');
    // Both towel ends run from the foot's loop to a hand.
    for (const g of t3.pose(0.5, {}).gear) assert(g.kind === 'towel' && g.length > 0.2, 'towel curl: towel from foot to hand');
  }
  for (const key of ['overheadDbExtension', 'skullCrusher', 'cablePushdown', 'bandPushdown']) {
    const r3 = makeBody(MOVEMENTS[key].rigOptions);
    const [lo, hi] = [r3.pose(0, {}), r3.pose(1, {})];
    assert(lo.sides[0].elbow.distanceTo(hi.sides[0].elbow) < 0.07, `${key}: the upper arm should hold still`);
    const bend = p => p.sides[0].shoulder.distanceTo(p.sides[0].wrist);
    assert(bend(hi) > REACH_STRAIGHT && bend(lo) < bend(hi) - 0.12, `${key}: the arm straightens`);
    assert(repFor(MOVEMENTS[key], MOVEMENTS[key].cycleMs * 0.2).pressing, `${key}: works as the arm straightens`);
  }
  {
    // Overhead, the hands go behind the head and finish over it.
    const o = makeBody({ pose: 'overheadDbExtension' });
    const [lo, hi] = [o.pose(0, {}), o.pose(1, {})];
    assert(hi.sides[0].wrist.y > hi.sides[0].shoulder.y + 0.4, 'overhead extension: arms straight up at the top');
    assert(lo.sides[0].wrist.z < lo.sides[0].shoulder.z, 'overhead extension: hands behind at the bottom');
    // The pushdown ends with the hands by the thighs; the skull crusher lowers toward the head.
    const pd = makeBody({ pose: 'cablePushdown' }).pose(1, {});
    assert(pd.sides[0].wrist.y < pd.hips[0].y + 0.05, 'pushdown: arms straight down at the bottom');
    const sc = makeBody({ pose: 'skullCrusher' });
    assert(sc.pose(0, {}).sides[0].wrist.y < sc.pose(1, {}).sides[0].wrist.y - 0.15, 'skull crusher: weights come down by the head');
  }
  // Batch 15. The band pushdown runs from the door to both hands; the bench
  // dip's hands stay on the bench while the body lowers in front of it; the
  // wrist curl and towel wring move only the hands; the superman lifts its
  // chest and legs while the hips stay down.
  {
    const bp = makeBody({ pose: 'bandPushdown' }).pose(0.5, {});
    for (const g of bp.gear) assert(g.kind === 'bandline' && g.length > 0.5, 'band pushdown: band from the door to the hands');
    const bd = makeBody({ pose: 'benchDip' });
    const [lo, hi] = [bd.pose(0, {}), bd.pose(1, {})];
    assert(lo.sides[0].wrist.distanceTo(hi.sides[0].wrist) < 0.01 && lo.sides[0].wrist.y > 0.45, 'bench dip: hands on the bench');
    assert(hi.sides[0].shoulder.y < lo.sides[0].shoulder.y - 0.15, 'bench dip: shoulders lower');
    assert(hi.hips[0].y > 0.1 && hi.hips[0].z > bd.props[0].center[2] + bd.props[0].size[2] / 2, 'bench dip: hips drop in front of the bench');
    assert(hi.sides[0].elbow.z < hi.sides[0].shoulder.z, 'bench dip: elbows point back');
    const wc = makeBody({ pose: 'wristCurl' });
    const [w0, w1] = [wc.pose(0, {}), wc.pose(1, {})];
    assert(w0.sides[0].wrist.distanceTo(w1.sides[0].wrist) < 0.005 && w0.sides[0].elbow.distanceTo(w1.sides[0].elbow) < 0.005, 'wrist curl: forearms stay on the thighs');
    assert(w1.sides[0].grip.y > w0.sides[0].grip.y + 0.06, 'wrist curl: the hands curl up');
    assert(w0.sides[0].grip.y < w0.sides[0].wrist.y && w1.sides[0].grip.y > w1.sides[0].wrist.y, 'wrist curl: from below the wrist to above it');
    assert(Math.abs(w0.sides[0].elbow.y - w0.knees[0].y) < 0.15, 'wrist curl: forearm along the thigh');
    const tw = makeBody({ pose: 'towelWring' });
    for (const stride of [0, 1]) {
      const [t0, t1] = [tw.pose(0, { stride }), tw.pose(1, { stride })];
      const dy = side => t1.sides[side].grip.y - t0.sides[side].grip.y;
      const way = stride ? -1 : 1;
      assert(dy(0) * way < -0.02 && dy(1) * way > 0.02, `towel wring: the fists roll opposite ways (rep ${stride})`);
      assert(t0.sides[0].wrist.distanceTo(t1.sides[0].wrist) < 0.005, 'towel wring: the arms hold still');
    }
    assert.equal(tw.pose(0.5, {}).gear[0].kind, 'towel');
    const sm = makeBody({ pose: 'superman' });
    const [s0, s1] = [sm.pose(0, {}), sm.pose(1, {})];
    assert(s1.sides[0].shoulder.y > s0.sides[0].shoulder.y + 0.1, 'superman: chest lifts');
    assert(s1.ankles[0].y > s0.ankles[0].y + 0.1, 'superman: legs lift');
    assert(s1.sides[0].wrist.y > s1.sides[0].shoulder.y, 'superman: arms lift overhead');
    assert(s0.hips[0].distanceTo(s1.hips[0]) < 0.01, 'superman: hips stay down');
    assert(s0.sides[0].wrist.z > s0.sides[0].shoulder.z + 0.3, 'superman: arms overhead');
  }
  // Batch 16, floor core. The crunch lifts the shoulders while the hips and
  // feet stay down; the dead bug reaches one arm and the other side's leg;
  // the leg raise swings straight legs from the ceiling to just off the
  // floor; the bicycle crunch turns the chest toward the knee that comes
  // in; the Russian twist turns the hands to each side in turn.
  {
    const cr = makeBody({ pose: 'crunch' });
    const [c0, c1] = [cr.pose(0, {}), cr.pose(1, {})];
    assert(c0.sides[0].shoulder.y < 0.16 && c1.sides[0].shoulder.y > c0.sides[0].shoulder.y + 0.2, 'crunch: shoulders curl up off the floor');
    assert(c0.hips[0].distanceTo(c1.hips[0]) < 0.01, 'crunch: hips stay down');
    for (const p of [c0, c1]) assert(p.sides[0].wrist.distanceTo(p.sides[0].shoulder) < 0.25, 'crunch: hands by the head');
    const db = makeBody({ pose: 'deadBug' });
    for (const stride of [0, 1]) {
      const [lo, hi] = [db.pose(0, { stride }), db.pose(1, { stride })];
      const [arm, leg] = stride ? [1, 0] : [0, 1];
      assert(lo.knees[0].y > lo.hips[0].y + 0.35 && lo.sides[0].wrist.y > 0.55, 'dead bug: tabletop, arms up');
      assert(hi.ankles[leg].y < 0.3 && hi.ankles[1 - leg].distanceTo(lo.ankles[1 - leg]) < 0.01, `dead bug: one leg reaches out (rep ${stride})`);
      assert(hi.sides[arm].wrist.y < 0.35 && hi.sides[arm].wrist.z < hi.sides[arm].shoulder.z - 0.3, `dead bug: the other arm reaches past the head (rep ${stride})`);
      assert(hi.sides[1 - arm].wrist.distanceTo(lo.sides[1 - arm].wrist) < 0.01, 'dead bug: the resting arm stays up');
    }
    const lr = makeBody({ pose: 'legRaise' });
    const [up, low] = [lr.pose(0, {}), lr.pose(1, {})];
    assert(up.ankles[0].y > 0.85 && low.ankles[0].y < 0.25 && low.ankles[0].y > 0.1, 'leg raise: from the ceiling to just off the floor');
    assert(Math.abs(low.knees[0].distanceTo(low.hips[0]) + low.knees[0].distanceTo(low.ankles[0]) - low.hips[0].distanceTo(low.ankles[0])) < 0.01, 'leg raise: legs straight');
    const bc = makeBody({ pose: 'bicycleCrunch' });
    for (const stride of [0, 1]) {
      const p = bc.pose(1, { stride });
      const [tuck, out] = stride ? [1, 0] : [0, 1];
      assert(p.knees[tuck].z < p.hips[tuck].z && p.ankles[out].z > p.hips[out].z + 0.6, `bicycle crunch: one knee in, one leg out (rep ${stride})`);
      // The chest turns: the other side's shoulder comes up toward the bent
      // knee, and its elbow closes in on it.
      assert(p.sides[out].shoulder.y > p.sides[tuck].shoulder.y + 0.1, `bicycle crunch: the opposite shoulder turns up (rep ${stride})`);
      const p0 = bc.pose(0, { stride });
      assert(p.sides[out].elbow.distanceTo(p.knees[tuck]) < p0.sides[out].elbow.distanceTo(p0.knees[tuck]) - 0.15, `bicycle crunch: elbow and knee close in (rep ${stride})`);
      assert(p.hips[0].distanceTo(p0.hips[0]) < 0.005, 'bicycle crunch: the hips stay put');
    }
    const rt = makeBody({ pose: 'russianTwist' });
    for (const stride of [0, 1]) {
      const [mid, turned] = [rt.pose(0, { stride }), rt.pose(1, { stride })];
      const way = stride ? -1 : 1;
      const x = p => (p.sides[0].grip.x + p.sides[1].grip.x) / 2;
      assert(Math.abs(x(mid)) < 0.03 && x(turned) * way > 0.2, `russian twist: hands to the ${stride ? 'far' : 'near'} side`);
      assert(turned.sides[0].grip.distanceTo(turned.sides[1].grip) < 0.2, 'russian twist: hands together');
      assert(mid.ankles[0].distanceTo(turned.ankles[0]) < 0.01 && mid.hips[0].y > 0.1, 'russian twist: feet and seat stay put');
    }
  }
  // Batch 17, hanging and standing core. The knee raise lifts the knees past
  // the hips with the hands on the bar; the cable crunch curls the chest
  // down with the hips and knees still; the side plank rests on the near
  // forearm and the feet, its far arm up; the Pallof press pushes the hands
  // straight out from the chest; the windmill keeps the bell up while the
  // near shoulder rises and the far hand drops.
  {
    const kr = makeBody({ pose: 'hangingKneeRaise' });
    const [h0, h1] = [kr.pose(0, {}), kr.pose(1, {})];
    assert(h0.knees[0].y < h0.hips[0].y - 0.3 && h1.knees[0].y > h1.hips[0].y, 'knee raise: knees come up past the hips');
    assert(h0.sides[0].wrist.distanceTo(h1.sides[0].wrist) < 0.01 && h0.sides[0].shoulder.distanceTo(h1.sides[0].shoulder) < 0.02, 'knee raise: arms stay straight on the bar');
    const cc = makeBody({ pose: 'cableCrunch' });
    const [c0, c1] = [cc.pose(0, {}), cc.pose(1, {})];
    assert(c0.hips[0].distanceTo(c1.hips[0]) < 0.005 && c0.knees[0].distanceTo(c1.knees[0]) < 0.005, 'cable crunch: hips and knees stay put');
    assert(c1.sides[0].shoulder.y < c0.sides[0].shoulder.y - 0.3, 'cable crunch: the chest curls down');
    for (const p of [c0, c1]) assert(p.sides[0].wrist.distanceTo(p.sides[0].shoulder) < 0.35 && p.ankles[0].y < 0.1, 'cable crunch: hands by the head, shins on the floor');
    const sp = makeBody({ pose: 'sidePlank' }).pose(0, {});
    assert(Math.abs(sp.sides[0].elbow.y - 0.05) < 0.01 && Math.abs(sp.ankles[0].y - 0.05) < 0.01, 'side plank: on the near forearm and the feet');
    assert(Math.abs(sp.sides[0].wrist.y - 0.05) < 0.02 && sp.sides[0].wrist.x > sp.sides[0].elbow.x + 0.15, 'side plank: forearm along the floor, out in front');
    assert(sp.sides[1].wrist.y > sp.sides[1].shoulder.y + 0.4 && sp.sides[1].shoulder.y > sp.sides[0].shoulder.y + 0.2, 'side plank: on the near side, far arm up');
    assert(sp.hips[0].y > 0.15 && sp.hips[0].y < sp.sides[0].shoulder.y, 'side plank: hips up in a straight line');
    const pp = makeBody({ pose: 'pallofPress' });
    const [p0, p1] = [pp.pose(0, {}), pp.pose(1, {})];
    assert(p1.sides[0].wrist.z > p0.sides[0].wrist.z + 0.25 && Math.abs(p1.sides[0].wrist.y - p0.sides[0].wrist.y) < 0.1, 'pallof press: hands straight out');
    assert(p1.sides[0].grip.distanceTo(p1.sides[1].grip) < 0.12, 'pallof press: hands together');
    const wm = makeBody({ pose: 'kbWindmill' });
    const [w0, w1] = [wm.pose(0, {}), wm.pose(1, {})];
    for (const p of [w0, w1]) assert(p.sides[0].wrist.y > p.sides[0].shoulder.y + 0.45, 'windmill: the bell stays overhead');
    assert(w1.sides[0].shoulder.y > w1.sides[1].shoulder.y + 0.15 && w1.sides[1].wrist.y < w0.sides[1].wrist.y - 0.3, 'windmill: near shoulder up, far hand down');
    assert(w0.ankles[0].distanceTo(w1.ankles[0]) < 0.01, 'windmill: feet stay put');
  }
  // Batch 18, back and hamstrings. The bird dog reaches one arm and the
  // other side's leg out level with the back, the hips still; the back
  // extension bends at the hips with the feet and hips fixed; the Nordic
  // curl tips the straight body forward about the knees; the leg curls
  // bring the heels up toward the glutes with the thighs still, the band
  // or the machine's roller following the ankles.
  {
    const bd = makeBody({ pose: 'birdDog' });
    for (const stride of [0, 1]) {
      const [lo, hi] = [bd.pose(0, { stride }), bd.pose(1, { stride })];
      const [arm, leg] = stride ? [1, 0] : [0, 1];
      for (const p of [lo, hi]) assert(p.knees[1 - leg].y < 0.1 && p.sides[1 - arm].wrist.y < 0.1, `bird dog: on one hand and one knee (rep ${stride})`);
      assert(Math.abs(hi.ankles[leg].y - hi.hips[leg].y) < 0.12 && hi.ankles[leg].z < hi.hips[leg].z - 0.7, `bird dog: the leg reaches back level (rep ${stride})`);
      assert(Math.abs(hi.sides[arm].wrist.y - hi.sides[arm].shoulder.y) < 0.12 && hi.sides[arm].wrist.z > hi.sides[arm].shoulder.z + 0.4, `bird dog: the arm reaches forward level (rep ${stride})`);
      assert(lo.hips[0].distanceTo(hi.hips[0]) < 0.005, 'bird dog: the hips stay put');
      assert(!lo.sides[0].gripping, 'bird dog: open hands');
    }
    const be = makeBody({ pose: 'backExtension' });
    const [e0, e1] = [be.pose(0, {}), be.pose(1, {})];
    assert(e0.hips[0].distanceTo(e1.hips[0]) < 0.005 && e0.ankles[0].distanceTo(e1.ankles[0]) < 0.005, 'back extension: hips and feet stay on the bench');
    assert(e1.sides[0].shoulder.y < e0.sides[0].shoulder.y - 0.5 && e1.sides[0].shoulder.y > 0.15, 'back extension: lowers toward the floor');
    const nc = makeBody({ pose: 'nordicCurl' });
    const [n0, n1] = [nc.pose(0, {}), nc.pose(1, {})];
    assert(n0.knees[0].distanceTo(n1.knees[0]) < 0.02 && n0.ankles[0].distanceTo(n1.ankles[0]) < 0.005, 'nordic curl: knees and heels stay put');
    assert(n1.sides[0].shoulder.y < n0.sides[0].shoulder.y - 0.4 && n1.sides[0].shoulder.z > n0.sides[0].shoulder.z + 0.5, 'nordic curl: the body tips forward');
    for (const p of [n0, n1]) {
      // Side on (the joints sit at different widths).
      const side = v => v.clone().sub(p.knees[0]).setX(0).normalize();
      assert(side(p.hips[0]).dot(side(p.sides[0].shoulder)) > 0.99, 'nordic curl: straight from the knees to the shoulders');
    }
    for (const key of ['bandLegCurl', 'machineLegCurl']) {
      const lc = makeBody({ pose: key });
      const [l0, l1] = [lc.pose(0, {}), lc.pose(1, {})];
      assert(l0.knees[0].distanceTo(l1.knees[0]) < 0.02 && l0.hips[0].distanceTo(l1.hips[0]) < 0.005, `${key}: thighs stay still`);
      assert(l1.ankles[0].y > l0.ankles[0].y + 0.3 && l1.ankles[0].distanceTo(l1.hips[0]) < 0.5, `${key}: heels curl up toward the glutes`);
      const g = l1.gear[0];
      const to = key === 'bandLegCurl' ? g.handle : g.position;
      assert(to.distanceTo(l1.ankles[0].clone().add(l1.ankles[1]).multiplyScalar(0.5)) < 0.15, `${key}: the band or roller follows the ankles`);
    }
  }
  // Batch 19, leg machines and kickbacks. The leg press bends the knees
  // toward the chest with the hips on the seat and the sled under the
  // soles; the leg extension straightens the knees with the thighs still
  // and the roller on the shins; the band kickback lifts the near leg back
  // level with the hips, the band from the other foot; the calf raise
  // lifts the heels with the balls of the feet on the step's edge.
  {
    const lp = makeBody({ pose: 'legPress' });
    const [p0, p1] = [lp.pose(0, {}), lp.pose(1, {})];
    assert(p0.hips[0].distanceTo(p1.hips[0]) < 0.005, 'leg press: hips stay on the seat');
    assert(p1.knees[0].distanceTo(p1.sides[0].shoulder) < p0.knees[0].distanceTo(p0.sides[0].shoulder) - 0.1, 'leg press: knees come in toward the chest');
    for (const p of [p0, p1]) {
      assert(p.hips[0].distanceTo(p.ankles[0]) < 0.82, 'leg press: knees never lock');
      assert(p.gear[0].position.distanceTo(p.ankles[0].clone().add(p.ankles[1]).multiplyScalar(0.5)) < 0.15, 'leg press: the sled stays under the feet');
    }
    const le = makeBody({ pose: 'legExtension' });
    const [e0, e1] = [le.pose(0, {}), le.pose(1, {})];
    assert(e0.knees[0].distanceTo(e1.knees[0]) < 0.03 && e0.hips[0].distanceTo(e1.hips[0]) < 0.005, 'leg extension: thighs stay on the seat');
    assert(e1.ankles[0].y > e0.ankles[0].y + 0.3 && Math.abs(e1.ankles[0].y - e1.knees[0].y) < 0.1, 'leg extension: legs straighten out level');
    assert(e1.gear[0].position.distanceTo(e1.ankles[0]) < 0.2, 'leg extension: the roller rides the shins');
    const kb = makeBody({ pose: 'bandKickback' });
    const [k0, k1] = [kb.pose(0, {}), kb.pose(1, {})];
    assert(k0.hips[0].distanceTo(k1.hips[0]) < 0.005 && k0.knees[1].distanceTo(k1.knees[1]) < 0.005, 'kickback: hips and the other knee stay put');
    assert(k1.knees[0].y > k1.hips[0].y && k1.ankles[0].z < k1.hips[0].z - 0.6, 'kickback: the leg reaches back, thigh above the hips');
    for (const p of [k0, k1]) assert(p.sides[0].wrist.y < 0.1 && p.sides[1].wrist.y < 0.1, 'kickback: both hands on the floor');
    assert(k1.gear[0].handle.distanceTo(k1.ankles[0]) < 0.01, 'kickback: the band reaches the kicking foot');
    const cr = makeBody({ pose: 'calfRaise' });
    const [c0, c1] = [cr.pose(0, {}), cr.pose(1, {})];
    assert(c1.hips[0].y > c0.hips[0].y + 0.08, 'calf raise: the body rises onto the toes');
    assert(c0.ankles[0].y < 0.15 + 0.06, 'calf raise: heels drop below the step at the bottom');
    // Batch 20, calves: the dumbbells hang at the sides and rise with the
    // body; the machine's yoke rides on the shoulders, hands on it.
    for (const pose of ['dbCalfRaise', 'machineCalfRaise']) {
      const r = makeBody({ pose });
      const [b0, b1] = [r.pose(0, {}), r.pose(1, {})];
      assert(b1.hips[0].y > b0.hips[0].y + 0.08, `${pose}: the body rises onto the toes`);
      assert(b0.ankles[0].y < 0.15 + 0.06, `${pose}: heels drop below the step at the bottom`);
      for (const p of [b0, b1]) {
        const top = p.sides[0].shoulder.y;
        if (pose === 'dbCalfRaise') assert(p.gear[0].positions.every(g => g.y < p.hips[0].y), 'db calf raise: the dumbbells hang by the sides');
        else {
          assert(Math.abs(p.gear[0].position.y - top) < 0.12, 'machine calf raise: the yoke sits on the shoulders');
          assert(p.sides[0].grip.distanceTo(p.gear[0].arms[0].to) < 0.15, 'machine calf raise: the hands hold the yoke');
        }
      }
    }
    const gs = makeBody({ pose: 'kbGobletSquat' });
    const g0 = gs.pose(1, {});
    assert(g0.gear[0].position.y < g0.sides[0].grip.y, 'kb goblet squat: the bell hangs below the hands');
  }
  // Dips: hands stay on the bars while the shoulders drop; flys open wide.
  {
    const d3 = makeBody({ pose: 'dips' });
    const [lo, hi] = [d3.pose(0, {}), d3.pose(1, {})];
    assert(lo.sides[0].wrist.distanceTo(hi.sides[0].wrist) < 0.01, 'dips: hands on the bars');
    assert(hi.sides[0].shoulder.y < lo.sides[0].shoulder.y - 0.25, 'dips: shoulders lower');
    const f = makeBody({ pose: 'dbFly' });
    const gap = d => f.pose(d, {}).sides[0].wrist.distanceTo(f.pose(d, {}).sides[1].wrist);
    assert(gap(1) > gap(0) + 0.6, 'fly: arms open wide');
  }
  // The walking lunge alternates legs and walks: the leading leg swaps each
  // rep, and the back foot ends up beside the front one.
  {
    const wl = MOVEMENTS.walkingLunge;
    assert.equal(repFor(wl, wl.cycleMs * 0.2).stride, 0);
    assert.equal(repFor(wl, wl.cycleMs * 1.2).stride, 1);
    const w3 = makeBody(wl.rigOptions);
    for (const stride of [0, 1]) {
      const bottom = w3.pose(1, { at: 0.45, stride, depth: 1 });
      const ahead = bottom.ankles[stride].z > bottom.ankles[1 - stride].z + 0.4;
      assert(ahead, `walking lunge: leg ${stride} should lead rep ${stride}`);
      const end = w3.pose(0, { at: 0.95, stride, depth: 0 });
      assert(Math.abs(end.ankles[0].z - end.ankles[1].z) < 0.03, 'walking lunge: feet together after the step through');
    }
  }
  // Gripping hands hold the weight: dumbbells sit in the fists, a bar runs
  // from fist to fist, and the 2D elbow never crosses the arm's line.
  // Every exercise that holds a bar, weight or handle grips it, both hands
  // (one-arm moves: the working hand). The goblet squat and the overhead
  // extension cup the dumbbell instead.
  for (const [key, m] of Object.entries(MOVEMENTS)) {
    if (m.rig !== 'body') continue;
    const flat = solveBodyFor(m.rigOptions.pose, 0.5, {});
    // (Gear on the legs, like a band round the ankles, isn't held.)
    const holds = flat.gear.some(g => !g.feet) || (key === 'machineLegCurl') || flat.props.some(p => p.size[0] < 0.05 && p.size[1] < 0.05);
    if (!holds || key === 'gobletSquat' || key === 'overheadDbExtension') continue;
    const hands = m.rigOptions.oneArm ? [0] : [0, 1];
    for (const side of hands) assert(flat.arms[side].thumb, `${key}: hand ${side} should grip`);
  }
  for (const pose of ['dbBenchPress', 'barbellBenchPress', 'dbShoulderPress', 'latPulldown', 'machineChestPress', 'deadlift', 'pullUp', 'barbellRow', 'seatedCableRow']) {
    const r = makeBody({ pose });
    for (const depth of [0, 0.5, 1]) {
      const p = r.pose(depth, {});
      for (const s of p.sides) {
        assert(s.handle, `${pose}: hands should grip`);
        assert(s.grip.distanceTo(s.wrist) > 0.05 && s.grip.distanceTo(s.wrist) < 0.12, `${pose}: handle out of the hand`);
      }
    }
  }
  for (const pose of ['dbBenchPress', 'barbellBenchPress', 'inclineDbPress', 'dbShoulderPress', 'latPulldown']) {
    const signs = new Set();
    for (let k = 0; k <= 10; k++) {
      const a = solveBodyFor(pose, k / 10).arms[0];
      const cross = (a.wrist[0] - a.shoulder[0]) * (a.elbow[1] - a.shoulder[1]) - (a.wrist[1] - a.shoulder[1]) * (a.elbow[0] - a.shoulder[0]);
      if (Math.abs(cross) > 0.006) signs.add(Math.sign(cross));
    }
    assert(signs.size <= 1, `${pose}: the 2D elbow flips sides during the rep`);
  }

  // The jump leaves the floor; a bridge's hips rise.
  assert(makeBody({ pose: 'jumpSquat' }).pose(0, { air: 1 }).ankles[0].y > LEN.ankle + 0.15);
  const br = makeBody({ pose: 'gluteBridge' });
  assert(br.pose(1, {}).hips[0].y > br.pose(0, {}).hips[0].y + 0.15);

  // Binding: every vertex blends between real segments, the pelvis stays whole.
  const positions = new Float32Array([0.085, 0.6, 0.1, 0.08, 0.385, 0.1, 0.07, -0.05, 0.15, 0, 1.2, 0.1, 0.05, 0.8, 0.05]);
  const parts = [{ name: 'Left vastus lateralis', box: [[0, 0.3, 0], [0.1, 0.8, 0.1]] }, { name: 'Left hip bone', box: [[0, 0.75, 0], [0.1, 0.95, 0.1]] }];
  const bound = bindBody(positions, new Uint16Array([0, 0, 0, 0, 1]), parts);
  assert.equal(bound.segB[0], 4, 'mid-thigh follows the thigh');
  assert.equal(bound.segB[1], 5, 'the knee blends into the shin');
  assert.equal(bound.segB[2], 6, 'the foot follows the foot');
  assert.equal(bound.segA[3] + bound.segB[3], 0, 'chest stays with the trunk');
  assert.equal(bound.segA[4] + bound.segB[4], 0, 'pelvis stays with the trunk');
}

// Favourites survive saving and loading, without duplicates.
const saved = normalizeData({ prefs: { favorites: ['push-up', 'push-up', 3, 'squat'] } });
assert.deepEqual(saved.prefs.favorites, ['push-up', 'squat']);
assert.deepEqual(normalizeData({}).prefs.favorites, []);

console.log('lift muscle demos ok');

// The five-a-day queue covers every exercise exactly once, five at most a day.
{
  const { MUSCLE_VIEW_QUEUE, nextBatch } = await import('../data/muscleViewQueue.js');
  const { BY_EXERCISE } = await import('../data/activation.js');
  const { exercises } = await import('../data/exercises.js');
  const queued = MUSCLE_VIEW_QUEUE.flatMap(b => b.exercises);
  assert.equal(new Set(queued).size, queued.length, 'an exercise is queued twice');
  for (const b of MUSCLE_VIEW_QUEUE) assert(b.exercises.length <= 5 && b.note, 'batches are five or fewer, with a note');
  for (const id of queued) assert(exercisesById.has(id), `queue: unknown exercise ${id}`);
  for (const e of exercises) assert(queued.includes(e.id) || BY_EXERCISE[e.id], `${e.id} is not in the queue`);
  // Done exercises have real movement data, and every movement has a known rig.
  for (const [id, key] of Object.entries(BY_EXERCISE)) assert(MOVEMENTS[key] && exercisesById.has(id), `${id}: bad mapping`);
  for (const m of Object.values(MOVEMENTS)) assert(typeof m.rig === 'string', `${m.name}: no rig`);
  // Every batch is done: the queue has nothing left.
  assert.equal(nextBatch(Object.keys(BY_EXERCISE)), null, 'the queue should be empty');
  assert.equal(nextBatch([]).index, 0);
  console.log(`muscle view queue: ${queued.length} exercises in ${MUSCLE_VIEW_QUEUE.length} days`);
}
