import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { Map as MapIcon, RotateCcw, RotateCw } from "lucide-react";

import { courseOf } from "../model/courses.js";
import { BALL_R, CUP_R, PATH_HZ, WALL_H, WALL_T, aimVector, cupAt, heightAt, movingWalls, simulate, staticWalls } from "../model/physics.js";
import { carpetTexture, chevronTexture, flagTexture, grassTexture, iceTexture, sandTexture, skyTexture, woodTexture } from "./art.js";
import { eventSound, puttSound } from "./sound.js";

// One hole in 3D, drawn with three.js from simple shapes (no model files to
// download). The camera stands behind your ball looking where you're aiming.
//
// Putting: drag sideways to walk round the ball and change your aim (or use
// the turn buttons, or the arrow keys). Then put your finger on the screen,
// pull it back towards you to draw the putter back (further back is a
// harder putt), and push it forward again to hit. Let go before you push
// forward to call it off.
//
// Props:
//   courseId, holeIndex  which hole to draw
//   balls        [{ seat, at: [x, y], color }] balls lying on the hole
//   focus        [x, y] whose ball the camera watches when nobody's putting
//   canShoot     whether a stroke putts now; shooter { at, color } your ball
//   onShoot(shot)
//   replay       { key, seat, from, shot, color, mine } a putt to show, or null
//   onReplayDone(key, result)

// The physics is flat (x right, y up the hole); the world is three.js's
// (x right, y up, looking down −z).
const W = (x, y, h = 0) => new THREE.Vector3(x, h, -y);
const STROKE_S = 0.5; // the putter swinging through on someone else's putt
const HOLD_S = 0.9; // after the ball stops, before the next turn
const CAM_BACK = 2.5;

/** The clock moving things run on, in seconds; putts carry the reading they were struck at. */
const clockNow = () => (performance.now() / 1000) % 3600;

function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  return renderer;
}

// ── Ground ────────────────────────────────────────────────────────────────

const circlePts = (z, n = 24) => Array.from({ length: n }, (_, i) => [z.x + z.r * Math.sin((i * 2 * Math.PI) / n), z.y + z.r * Math.cos((i * 2 * Math.PI) / n)]);
const zonePts = (z) => z.pts ?? circlePts(z);
const pointIn = (x, y, pts) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

/**
 * A patch of ground: the polygon `pts` (less `holes`) cut into small
 * triangles that follow the hills, `lift` above the ground.
 */
function groundGeometry(hole, pts, holes = [], lift = 0, uvScale = 0.5) {
  const contour = pts.map(([x, y]) => new THREE.Vector2(x, y));
  const holeVs = holes.map((h) => h.map(([x, y]) => new THREE.Vector2(x, y)));
  const all = [...contour, ...holeVs.flat()];
  const faces = THREE.ShapeUtils.triangulateShape(contour, holeVs);
  const tris = faces.map((f) => f.map((i) => [all[i].x, all[i].y]));
  const flat = !(hole.terrain?.length);
  const maxLen = flat ? 1e9 : 0.35;
  const out = [];
  const split = (t, depth) => {
    const d = [0, 1, 2].map((k) => Math.hypot(t[k][0] - t[(k + 1) % 3][0], t[k][1] - t[(k + 1) % 3][1]));
    const longest = d.indexOf(Math.max(...d));
    if (d[longest] <= maxLen || depth > 14) {
      out.push(t);
      return;
    }
    const a = t[longest];
    const b = t[(longest + 1) % 3];
    const c = t[(longest + 2) % 3];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    split([a, m, c], depth + 1);
    split([m, b, c], depth + 1);
  };
  tris.forEach((t) => split(t, 0));
  const pos = [];
  const uv = [];
  const col = [];
  for (const t of out) {
    // ShapeUtils winds triangles either way: face them all up.
    const cross = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]);
    const order = cross > 0 ? [0, 1, 2] : [0, 2, 1];
    for (const k of order) {
      const [x, y] = t[k];
      const h = heightAt(hole, x, y);
      pos.push(x, h + lift, -y);
      uv.push(x * uvScale, y * uvScale);
      // Shade by height so hills and dips read at a glance.
      const shade = Math.max(0.25, Math.min(1.5, 1 + h * 0.55));
      col.push(shade, shade, shade);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** The side of the green, from the edge of the floor down below it. */
function skirtGeometry(hole, pts, depth = 0.6) {
  const pos = [];
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.4));
    for (let k = 0; k < n; k++) {
      const ax = x1 + ((x2 - x1) * k) / n;
      const ay = y1 + ((y2 - y1) * k) / n;
      const bx = x1 + ((x2 - x1) * (k + 1)) / n;
      const by = y1 + ((y2 - y1) * (k + 1)) / n;
      const ha = heightAt(hole, ax, ay);
      const hb = heightAt(hole, bx, by);
      pos.push(ax, ha, -ay, bx, hb, -by, bx, -depth, -by, ax, ha, -ay, bx, -depth, -by, ax, -depth, -ay);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A rail along a wall segment, following the ground under it. */
function railMesh(hole, w, mat) {
  const [x1, y1, x2, y2] = w;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const h1 = heightAt(hole, x1, y1);
  const h2 = heightAt(hole, x2, y2);
  const mid = heightAt(hole, (x1 + x2) / 2, (y1 + y2) / 2);
  const low = Math.min(h1, h2, mid) - 0.08;
  const high = Math.max(h1, h2, mid) + WALL_H - 0.04;
  const m = new THREE.Mesh(new THREE.BoxGeometry(len + WALL_T * 2, high - low, WALL_T * 2), mat);
  m.position.copy(W((x1 + x2) / 2, (y1 + y2) / 2, (low + high) / 2));
  m.rotation.y = Math.atan2(y2 - y1, x2 - x1);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function buildScene(scene, course, hole, holeIndex) {
  const park = course.theme === "park";
  const xs = hole.floor.flatMap((f) => f.pts.map((p) => p[0]));
  const ys = hole.floor.flatMap((f) => f.pts.map((p) => p[1]));
  const box = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  box.cx = (box.x0 + box.x1) / 2;
  box.cy = (box.y0 + box.y1) / 2;
  box.size = Math.max(box.x1 - box.x0, box.y1 - box.y0);
  const animated = [];

  // Sky and light.
  if (park) {
    scene.background = new THREE.Color("#9fd8ff");
    scene.fog = new THREE.Fog("#bfe6ff", 26, 70);
    scene.add(new THREE.HemisphereLight("#e8f6ff", "#4a6b2e", 1.0));
  } else {
    scene.background = skyTexture();
    scene.fog = new THREE.Fog("#1a0a3a", 30, 80);
    scene.add(new THREE.HemisphereLight("#c9b8ff", "#2a0f3a", 1.1));
  }
  const sun = new THREE.DirectionalLight(park ? "#fff4e0" : "#e6dcff", park ? 1.9 : 1.4);
  sun.position.copy(W(box.cx + 6, box.cy - 4, 12));
  sun.target.position.copy(W(box.cx, box.cy, 0));
  sun.castShadow = true;
  const half = box.size / 2 + 2;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 40 });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // What's around the course.
  if (park) {
    const grass = grassTexture();
    grass.repeat.set(40, 40);
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 }));
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.copy(W(box.cx, box.cy, -0.45));
    lawn.receiveShadow = true;
    scene.add(lawn);
    // Trees and shrubs round the edge, the same each time for a hole.
    let seed = holeIndex * 97 + 13;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const trunk = new THREE.MeshStandardMaterial({ color: "#6b4426", roughness: 0.9 });
    const leaves = [new THREE.MeshStandardMaterial({ color: "#2f6b2a", roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#3d7d33", roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: "#24572a", roughness: 0.8 })];
    for (let i = 0; i < 34; i++) {
      const a = rand() * Math.PI * 2;
      const r = box.size / 2 + 2.5 + rand() * 9;
      const x = box.cx + Math.sin(a) * r * 0.8;
      const y = box.cy + Math.cos(a) * r;
      if (hole.floor.some((f) => pointIn(x, y, f.pts))) continue;
      const s = 0.7 + rand() * 0.9;
      const g = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 1.2 * s, 8), trunk);
      t.position.y = 0.6 * s;
      g.add(t);
      const pine = rand() > 0.45;
      const top = pine ? new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 2.6 * s, 10), leaves[i % 3]) : new THREE.Mesh(new THREE.IcosahedronGeometry(1.0 * s, 1), leaves[i % 3]);
      top.position.y = pine ? 2.2 * s : 1.8 * s;
      top.castShadow = true;
      g.add(top);
      g.position.copy(W(x, y, -0.45));
      scene.add(g);
    }
  } else {
    // Planets hanging in space.
    for (const [x, y, h, r, c] of [
      [box.x0 - 9, box.y1 + 6, 4, 2.6, "#ff6fb5"],
      [box.x1 + 12, box.y1 + 14, 7, 4.5, "#5fd0ff"],
      [box.x1 + 7, box.y0 - 2, -3, 1.4, "#ffd23f"],
    ]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, emissive: c, emissiveIntensity: 0.15 }));
      p.position.copy(W(x, y, h));
      scene.add(p);
    }
    const ringP = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.35, 8, 60), new THREE.MeshBasicMaterial({ color: "#b48cff", transparent: true, opacity: 0.5 }));
    ringP.position.copy(W(box.x1 + 12, box.y1 + 14, 7));
    ringP.rotation.x = 1.2;
    scene.add(ringP);
  }

  // The green itself, with holes cut for water and lava.
  const surfaceTex = (kind) => {
    if (kind === "ice") return iceTexture();
    if (kind === "sand") return sandTexture();
    return park ? carpetTexture("#2e9e4a") : carpetTexture("#3a2f8f", false);
  };
  const baseKind = hole.surface ?? "carpet";
  const floorMat = new THREE.MeshStandardMaterial({ map: surfaceTex(baseKind), vertexColors: true, roughness: baseKind === "ice" ? 0.25 : 0.95, metalness: 0 });
  const skirtMat = new THREE.MeshStandardMaterial({ color: park ? "#7a5232" : "#2a1d52", roughness: 0.9 });
  for (const f of hole.floor) {
    const m = new THREE.Mesh(groundGeometry(hole, f.pts), floorMat);
    m.receiveShadow = true;
    scene.add(m);
    const skirt = new THREE.Mesh(skirtGeometry(hole, f.pts), skirtMat);
    scene.add(skirt);
  }
  for (const z of hole.surfaces ?? []) {
    const mat = new THREE.MeshStandardMaterial({ map: surfaceTex(z.kind), vertexColors: true, roughness: z.kind === "ice" ? 0.25 : 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const m = new THREE.Mesh(groundGeometry(hole, zonePts(z), [], 0.004), mat);
    m.receiveShadow = true;
    scene.add(m);
  }
  // Hazards: water, lava and a black hole, laid over the green.
  for (const z of hole.hazards ?? []) {
    const kind = z.kind ?? "water";
    const color = kind === "lava" ? "#ff5a1f" : kind === "void" ? "#000000" : "#2b8fd6";
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: kind === "water" ? 0.08 : 0.6,
      metalness: kind === "water" ? 0.25 : 0,
      emissive: kind === "lava" ? "#ff3300" : kind === "void" ? "#3a005a" : "#06233d",
      emissiveIntensity: kind === "lava" ? 0.9 : 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const m = new THREE.Mesh(groundGeometry(hole, zonePts(z), [], 0.006, 0.5), mat);
    scene.add(m);
    if (kind === "lava") animated.push({ kind: "lava", mat });
    if (kind === "void") {
      const h = heightAt(hole, z.x, z.y);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(z.r, 0.05, 8, 40), new THREE.MeshBasicMaterial({ color: "#c45cff" }));
      glow.rotation.x = Math.PI / 2;
      glow.position.copy(W(z.x, z.y, h + 0.02));
      scene.add(glow);
      animated.push({ kind: "spin", mesh: glow, speed: 1.4 });
    }
  }
  // A plank bridge over the pond.
  if (hole.bridge) {
    const b = hole.bridge;
    const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.8 });
    for (let y = b.y0; y < b.y1 - 0.01; y += 0.3) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0 + 0.1, 0.03, 0.26), wood);
      plank.position.copy(W((b.x0 + b.x1) / 2, y + 0.15, 0.002));
      plank.receiveShadow = true;
      scene.add(plank);
    }
  }

  // Belts and launch pads.
  for (const z of hole.belts ?? []) {
    const tex = chevronTexture("#ffd23f");
    const ang = Math.atan2(z.ax, z.ay); // 0 = up the hole
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    // Turn the chevrons to point the way the belt pushes.
    tex.center.set(0.5, 0.5);
    tex.rotation = -ang;
    const m = new THREE.Mesh(groundGeometry(hole, zonePts(z), [], 0.004, 1.4), mat);
    m.receiveShadow = true;
    scene.add(m);
    animated.push({ kind: "belt", tex, dir: [Math.sin(ang), Math.cos(ang)], speed: Math.hypot(z.ax, z.ay) * 0.1 });
  }
  for (const j of hole.jumps ?? []) {
    const tex = chevronTexture("#ff8a3a", "#3a1020");
    const m = new THREE.Mesh(new THREE.CircleGeometry(j.r, 32), new THREE.MeshStandardMaterial({ map: tex, emissive: "#ff8a3a", emissiveIntensity: 0.25 }));
    m.rotation.x = -Math.PI / 2;
    m.position.copy(W(j.x, j.y, heightAt(hole, j.x, j.y) + 0.006));
    scene.add(m);
    animated.push({ kind: "belt", tex, dir: [0, 1], speed: 0.8 });
  }
  for (const p of hole.portals ?? []) {
    const mat = new THREE.MeshBasicMaterial({ color: p.color ?? "#2fd3ff" });
    for (const [at, out] of [
      [p.from, false],
      [p.to, true],
    ]) {
      if (out && !hole.floor.some((f) => pointIn(at[0], at[1], f.pts))) continue;
      const h = heightAt(hole, at[0], at[1]);
      const ringM = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.045, 10, 40), mat);
      ringM.rotation.x = Math.PI / 2;
      ringM.position.copy(W(at[0], at[1], h + 0.03));
      scene.add(ringM);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(p.r, 36), new THREE.MeshBasicMaterial({ color: out ? "#0a0420" : p.color ?? "#2fd3ff", transparent: true, opacity: out ? 0.85 : 0.45 }));
      disc.rotation.x = -Math.PI / 2;
      disc.position.copy(W(at[0], at[1], h + 0.008));
      scene.add(disc);
      animated.push({ kind: "pulse", mesh: ringM, phase: out ? 1.5 : 0 });
    }
  }

  // Rails, blocks, posts.
  const railMat = park ? new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.75 }) : new THREE.MeshStandardMaterial({ color: "#2fd3ff", emissive: "#1b8fd0", emissiveIntensity: 0.6, roughness: 0.4 });
  for (const w of staticWalls(hole)) if (w[6] === "rail") scene.add(railMesh(hole, w, railMat));
  for (const b of hole.blocks ?? []) {
    const shape = new THREE.Shape(b.pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: b.h ?? 0.6, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const lowest = Math.min(...b.pts.map(([x, y]) => heightAt(hole, x, y)));
    const mat = new THREE.MeshStandardMaterial({ color: b.look === "windmill" ? "#e9dcc4" : park ? "#a7744a" : "#ff3fa4", roughness: 0.8 });
    const m = new THREE.Mesh(geo, mat);
    m.position.y = lowest - 0.02;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }
  if (hole.windmill) {
    // The windmill house sits over the tunnel, with a roof and turning sails.
    const { x, y } = hole.windmill;
    const house = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 1.4), new THREE.MeshStandardMaterial({ color: "#e9dcc4", roughness: 0.8 }));
    house.position.copy(W(x, y, 1.1 + 0.6));
    house.castShadow = true;
    scene.add(house);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.1, 4), new THREE.MeshStandardMaterial({ color: "#b33a2a", roughness: 0.7 }));
    roof.position.copy(W(x, y, 2.85));
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    scene.add(roof);
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 1.4), house.material);
    lintel.position.copy(W(x, y, 0.95));
    scene.add(lintel);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.6), new THREE.MeshBasicMaterial({ color: "#1b120c" }));
    door.position.copy(W(x, y - 0.71, 0.3));
    scene.add(door);
  }
  const postMat = park ? new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.7 }) : null;
  for (const p of hole.bumpers ?? []) {
    const h = heightAt(hole, p.x, p.y);
    const mat = postMat ?? new THREE.MeshStandardMaterial({ color: "#ff3fa4", emissive: "#ff3fa4", emissiveIntensity: 0.5, roughness: 0.3 });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, park ? 0.45 : 0.32, 24), mat);
    m.position.copy(W(p.x, p.y, h + (park ? 0.2 : 0.16)));
    m.castShadow = true;
    scene.add(m);
    if (!park) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(p.r * 0.7, p.r, 0.08, 24), new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#ffd23f", emissiveIntensity: 0.5 }));
      cap.position.copy(W(p.x, p.y, h + 0.36));
      scene.add(cap);
      animated.push({ kind: "bumper", mesh: m, x: p.x, y: p.y });
    }
  }

  // Moving parts: drawn fresh each frame from the physics' own segments.
  const moverMat = park ? new THREE.MeshStandardMaterial({ color: "#7b4b2a", roughness: 0.7 }) : new THREE.MeshStandardMaterial({ color: "#ffd23f", emissive: "#ff8a3a", emissiveIntensity: 0.5, roughness: 0.4 });
  const moverMeshes = [];
  const sails = [];
  for (const m of hole.movers ?? []) {
    if (m.kind === "windmill") {
      // The sails: four blades on a hub, turning in the plane of the house front.
      const hub = new THREE.Group();
      hub.position.copy(W(m.x, m.y - 0.02, 0.88));
      const sailMat = new THREE.MeshStandardMaterial({ color: "#f5f0e6", roughness: 0.8, side: THREE.DoubleSide });
      for (let k = 0; k < 4; k++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.86, 0.03), sailMat);
        blade.geometry.translate(0, -0.48, 0);
        blade.rotation.z = (k * Math.PI) / 2;
        blade.castShadow = true;
        hub.add(blade);
      }
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshStandardMaterial({ color: "#5a3a22" }));
      hub.add(cap);
      scene.add(hub);
      sails.push({ hub, m });
    }
  }
  const moverCount = movingWalls(hole, 0).length;
  for (let i = 0; i < moverCount; i++) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.34, WALL_T * 2.2), moverMat);
    mesh.castShadow = true;
    scene.add(mesh);
    moverMeshes.push(mesh);
  }
  const windmillOnly = (hole.movers ?? []).every((m) => m.kind === "windmill");
  if (windmillOnly) moverMeshes.forEach((m) => (m.visible = false));

  // Tee mat.
  const tee = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ color: park ? "#1f5e2f" : "#160c33", roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  tee.rotation.x = -Math.PI / 2;
  tee.position.copy(W(hole.tee[0], hole.tee[1], heightAt(hole, ...hole.tee) + 0.003));
  tee.receiveShadow = true;
  scene.add(tee);

  // The cup and its flag.
  const cup = new THREE.Group();
  const hollow = new THREE.Mesh(new THREE.CylinderGeometry(CUP_R, CUP_R, 0.24, 32, 1, true), new THREE.MeshStandardMaterial({ color: "#f4f4f4", side: THREE.BackSide, roughness: 0.6 }));
  hollow.position.y = -0.12;
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(CUP_R, 32), new THREE.MeshBasicMaterial({ color: "#0b0b0b" }));
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = -0.2;
  const hole3 = new THREE.Mesh(new THREE.CircleGeometry(CUP_R, 32), new THREE.MeshBasicMaterial({ color: "#050505", polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  hole3.rotation.x = -Math.PI / 2;
  hole3.position.y = 0.004;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 8), new THREE.MeshStandardMaterial({ color: "#f2f2f2", transparent: true }));
  pole.position.y = 0.75;
  pole.castShadow = true;
  const flagGeo = new THREE.PlaneGeometry(0.5, 0.36, 8, 1);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTexture(holeIndex + 1, park ? "#ff3b3b" : "#ff3fa4"), side: THREE.DoubleSide, transparent: true }));
  flag.position.set(0.25, 1.3, 0);
  flag.castShadow = true;
  cup.add(hollow, bottom, hole3, pole, flag);
  scene.add(cup);
  const flagBase = flagGeo.attributes.position.array.slice();

  return { box, animated, moverMeshes, sails, cup, pole, flag, flagGeo, flagBase };
}

function makeBall(scene) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.02 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 28, 18), mat);
  ball.castShadow = true;
  scene.add(ball);
  return ball;
}

function makePutter(scene) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: "#c9ccd6", metalness: 0.85, roughness: 0.25 });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.09), metal);
  head.position.y = 0.05;
  head.castShadow = true;
  // The shaft rises from the heel of the head up to the golfer's hands, off
  // to the right of the ball, so it doesn't hide the hole.
  const top = new THREE.Vector3(0.62, 1.0, 0.06);
  const base = new THREE.Vector3(0.15, 0.08, 0.0);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, top.distanceTo(base), 8), metal);
  shaft.position.copy(base.clone().add(top).multiplyScalar(0.5));
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(base).normalize());
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.3, 8), new THREE.MeshStandardMaterial({ color: "#1b1b22", roughness: 0.9 }));
  grip.position.copy(base.clone().lerp(top, 0.88));
  grip.quaternion.copy(shaft.quaternion);
  g.add(head, shaft, grip);
  g.visible = false;
  scene.add(g);
  return g;
}

export default function Course({ courseId, holeIndex, balls = [], focus = null, activeSeat = null, canShoot = false, shooter = null, onShoot, replay = null, onReplayDone }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const meter = useRef(null);
  const meterFill = useRef(null);
  const live = useRef({});
  useLayoutEffect(() => {
    Object.assign(live.current, { balls, focus, activeSeat, canShoot, shooter, onShoot, replay, onReplayDone });
  });
  const turnBy = useRef(null);
  const overviewToggle = useRef(null);

  useEffect(() => {
    const L = live.current;
    const course = courseOf(courseId);
    const hole = course.holes[holeIndex];
    const el = canvas.current;
    const renderer = makeRenderer(el);
    const scene = new THREE.Scene();
    const built = buildScene(scene, course, hole, holeIndex);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 200);
    const putter = makePutter(scene);
    const ballPool = [];
    const ballAt = (i) => {
      while (ballPool.length <= i) ballPool.push(makeBall(scene));
      return ballPool[i];
    };

    // The aim line.
    const GUIDE_PTS = 13;
    const guideGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: GUIDE_PTS }, () => new THREE.Vector3()));
    const guide = new THREE.Line(guideGeo, new THREE.LineDashedMaterial({ color: "#ffffff", dashSize: 0.14, gapSize: 0.1, transparent: true, opacity: 0.85 }));
    guide.visible = false;
    scene.add(guide);

    let size = { w: 1, h: 1 };
    const host = wrap.current;
    const resize = () => {
      const r = host.getBoundingClientRect();
      size = { w: Math.max(1, r.width), h: Math.max(1, r.height) };
      renderer.setSize(size.w, size.h, false);
      camera.aspect = size.w / size.h;
      camera.fov = camera.aspect < 0.8 ? 62 : 50;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // ── Aim ──
    const towardCup = (at) => {
      const [cx, cy] = hole.cup;
      return Math.atan2(cx - at[0], cy - at[1]);
    };
    let aim = towardCup(L.shooter?.at ?? hole.tee);
    let aimFor = null; // the ball spot the aim was set for
    let back = 0; // how far the putter is drawn back, 0–1
    let overview = false;
    turnBy.current = (d) => {
      aim += d;
    };
    overviewToggle.current = () => {
      overview = !overview;
    };

    // ── Playing a putt back ──
    let play = null; // { key, sim, start, strokeS, from, shot, color, evAt, done }
    const startPlay = (r) => {
      const sim = simulate(hole, r.from, r.shot);
      const strokeS = r.mine ? 0.06 : STROKE_S;
      play = { ...r, sim, start: performance.now() / 1000, strokeS, evAt: 0, chaseDir: aimVector(r.shot.angle), holdUntil: null };
      guide.visible = false;
      if (!r.mine) back = 0;
    };

    // ── Gestures ──
    let gesture = null;
    const toLocal = (e) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const pullFull = () => Math.max(120, size.h * 0.34);
    const showMeter = (p) => {
      if (!meter.current) return;
      meter.current.style.opacity = p > 0 ? "1" : "0";
      meterFill.current.style.transform = `scaleY(${p})`;
      meterFill.current.style.background = `hsl(${120 - p * 120} 90% 55%)`;
    };
    const onDown = (e) => {
      if (!L.canShoot || play) return;
      el.setPointerCapture?.(e.pointerId);
      const p = toLocal(e);
      gesture = { id: e.pointerId, start: p, last: p, mode: null, aim0: aim, most: 0 };
    };
    const onMove = (e) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      const p = toLocal(e);
      const dx = p.x - gesture.start.x;
      const dy = p.y - gesture.start.y;
      if (!gesture.mode && Math.hypot(dx, dy) > 10) gesture.mode = Math.abs(dx) > Math.abs(dy) ? "aim" : "swing";
      if (gesture.mode === "aim") {
        // Drag right to swing the aim right; a full screen width is about half a turn.
        aim = gesture.aim0 + (dx / size.w) * Math.PI * 0.9;
      } else if (gesture.mode === "swing") {
        const pulled = Math.max(0, dy) / pullFull();
        if (pulled > gesture.most) gesture.most = Math.min(1, pulled);
        back = Math.min(1, pulled);
        showMeter(gesture.most);
        // Back past where you started (and you'd drawn it back): that's the hit.
        if (gesture.most > 0.03 && dy < -6) {
          const power = gesture.most;
          gesture = null;
          back = 0;
          showMeter(0);
          puttSound(power);
          L.onShoot?.({ angle: aim, power, t0: clockNow() });
        }
      }
      if (gesture) gesture.last = p;
    };
    const onUp = (e) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      // Let go without swinging through: the putt's called off.
      gesture = null;
      back = 0;
      showMeter(0);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    const onKey = (e) => {
      if (e.target?.closest?.("input, textarea")) return;
      if (e.key === "ArrowLeft") aim -= e.shiftKey ? 0.004 : 0.03;
      if (e.key === "ArrowRight") aim += e.shiftKey ? 0.004 : 0.03;
    };
    window.addEventListener("keydown", onKey);

    // ── The loop ──
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    let camReady = false;
    let raf = 0;
    let lastKey = null;
    const tmp = new THREE.Vector3();
    const groundAt = (x, y) => heightAt(hole, x, y);

    const placeMovers = (t) => {
      const segs = movingWalls(hole, t);
      segs.forEach((s, i) => {
        const m = built.moverMeshes[i];
        if (!m) return;
        const [x1, y1, x2, y2] = s;
        const len = Math.hypot(x2 - x1, y2 - y1);
        m.scale.x = len + WALL_T * 2;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        m.position.copy(W(mx, my, groundAt(mx, my) + 0.17));
        m.rotation.y = Math.atan2(y2 - y1, x2 - x1);
      });
      for (const { hub, m } of built.sails) hub.rotation.z = m.speed * t;
      const [cx, cy] = cupAt(hole, t);
      built.cup.position.copy(W(cx, cy, groundAt(cx, cy)));
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now() / 1000;
      if (L.replay && L.replay.key !== lastKey && !play) {
        lastKey = L.replay.key;
        startPlay(L.replay);
      }

      // Where the moving things are: the putt's own clock while one is rolling.
      let t = clockNow();
      let rolling = null; // [x, y, lift] of the ball in play
      let vel = null;
      const playing = play; // play may finish part way through this frame
      if (play) {
        const e = now - play.start - play.strokeS;
        t = play.shot.t0 + Math.max(e, -play.strokeS);
        const path = play.sim.path;
        const n = path.length / 3;
        const f = Math.max(0, e) * PATH_HZ;
        const i = Math.min(n - 1, Math.floor(f));
        const j = Math.min(n - 1, i + 1);
        const k = Math.min(1, f - i);
        rolling = [0, 1, 2].map((c) => path[i * 3 + c] + (path[j * 3 + c] - path[i * 3 + c]) * k);
        vel = [path[j * 3] - path[i * 3], path[j * 3 + 1] - path[i * 3 + 1]];
        while (play.evAt < play.sim.events.length && play.sim.events[play.evAt].t <= e) {
          const ev = play.sim.events[play.evAt];
          eventSound(ev.kind, ev.s);
          play.evAt += 1;
        }
        // The putter: drawn back and swung through, then it fades away.
        if (!play.mine && e < 0) {
          const s = (e + play.strokeS) / play.strokeS; // 0…1
          back = s < 0.6 ? (s / 0.6) * play.shot.power : play.shot.power * (1 - (s - 0.6) / 0.4);
          if (e > -0.03 && !play.clicked) {
            play.clicked = true;
            puttSound(play.shot.power);
          }
        } else back = 0;
        if (f >= n - 1) {
          play.holdUntil ??= now + HOLD_S;
          if (now > play.holdUntil) {
            const done = play;
            play = null;
            L.onReplayDone?.(done.key, done.sim);
          }
        }
      }
      placeMovers(t);

      // Balls lying on the hole.
      let used = 0;
      const active = L.balls.find((b) => b.seat === L.activeSeat);
      for (const b of L.balls) {
        if (play && b.seat === play.seat) continue;
        const m = ballAt(used++);
        m.visible = true;
        m.material.color.set(b.color);
        // Someone else's ball sitting on the one that's up: see through it.
        const ghost = active && b !== active && Math.hypot(b.at[0] - active.at[0], b.at[1] - active.at[1]) < BALL_R * 2.5;
        m.material.transparent = Boolean(ghost);
        m.material.opacity = ghost ? 0.3 : 1;
        m.renderOrder = ghost ? 1 : 0;
        m.position.copy(W(b.at[0], b.at[1], groundAt(b.at[0], b.at[1]) + BALL_R));
      }
      if (rolling) {
        const m = ballAt(used++);
        m.visible = rolling[2] > -0.5;
        m.material.color.set(playing.color);
        m.material.transparent = false;
        m.material.opacity = 1;
        const [x, y, lift] = rolling;
        m.position.copy(W(x, y, groundAt(x, y) + BALL_R + lift));
        // Roll it as it goes.
        if (vel && (vel[0] || vel[1])) {
          const d = Math.hypot(vel[0], vel[1]);
          tmp.set(-vel[1], 0, -vel[0]).normalize();
          m.rotateOnWorldAxis(tmp, (d / BALL_R) * 0.5);
        }
      }
      for (let i = used; i < ballPool.length; i++) ballPool[i].visible = false;

      // Your ball, aim line and putter.
      const aiming = !play && L.canShoot && L.shooter;
      const swingBall = play ? (play.mine ? null : play.from) : aiming ? L.shooter.at : null;
      if (aiming) {
        const key = L.shooter.at.join(",");
        if (aimFor !== key) {
          aimFor = key;
          aim = towardCup(L.shooter.at);
        }
      }
      const swingAim = play ? play.shot.angle : aim;
      if (swingBall && (aiming || (play && now - play.start < play.strokeS + 0.25))) {
        const [dx, dy] = aimVector(swingAim);
        const [bx, by] = swingBall;
        const gap = BALL_R + 0.06 + back * 0.55;
        putter.visible = true;
        putter.position.copy(W(bx - dx * gap, by - dy * gap, groundAt(bx - dx * gap, by - dy * gap)));
        putter.rotation.set(0, -swingAim, 0);
      } else putter.visible = false;
      if (aiming) {
        const [dx, dy] = aimVector(aim);
        const [bx, by] = L.shooter.at;
        const len = 1.4 + (gesture?.most ?? 0) * 2.6;
        const pts = [];
        for (let k = 0; k < GUIDE_PTS; k++) {
          const x = bx + dx * (BALL_R + 0.1 + (len * k) / (GUIDE_PTS - 1));
          const y = by + dy * (BALL_R + 0.1 + (len * k) / (GUIDE_PTS - 1));
          pts.push(W(x, y, groundAt(x, y) + 0.02));
        }
        guideGeo.setFromPoints(pts);
        guideGeo.attributes.position.needsUpdate = true;
        guideGeo.computeBoundingSphere();
        guide.computeLineDistances();
        guide.visible = true;
      } else guide.visible = false;

      // Camera.
      const box = built.box;
      let wantPos;
      let wantLook;
      const portrait = camera.aspect < 0.8;
      if (overview && !play) {
        // High enough to fit the whole hole, across and along.
        const tv = Math.tan((camera.fov * Math.PI) / 360);
        const th = tv * camera.aspect;
        const hgt = ((box.y1 - box.y0) / 2 + 1.4) / tv;
        const hgt2 = ((box.x1 - box.x0) / 2 + 1) / th;
        const up = Math.max(hgt, hgt2);
        wantPos = W(box.cx, box.cy - up * 0.3, up);
        wantLook = W(box.cx, box.cy, 0);
      } else {
        let at;
        let dir;
        if (rolling) {
          at = rolling;
          // Swing round slowly to follow where the ball is going.
          const sp = vel ? Math.hypot(vel[0], vel[1]) : 0;
          if (sp > 0.004) {
            const want = [vel[0] / sp, vel[1] / sp];
            const c = playing.chaseDir;
            const l = Math.hypot(c[0] * 0.97 + want[0] * 0.03, c[1] * 0.97 + want[1] * 0.03) || 1;
            playing.chaseDir = [(c[0] * 0.97 + want[0] * 0.03) / l, (c[1] * 0.97 + want[1] * 0.03) / l];
          }
          dir = playing.chaseDir;
        } else if (aiming) {
          at = L.shooter.at;
          dir = aimVector(aim);
        } else {
          at = L.focus ?? hole.tee;
          dir = aimVector(towardCup(at));
        }
        const backBy = (rolling ? 3.2 : CAM_BACK) * (portrait ? 1.15 : 1);
        const up = rolling ? 2.1 : portrait ? 1.7 : 1.4;
        const gh = groundAt(at[0], at[1]);
        wantPos = W(at[0] - dir[0] * backBy, at[1] - dir[1] * backBy, gh + up);
        wantLook = W(at[0] + dir[0] * (rolling ? 1.2 : 2.0), at[1] + dir[1] * (rolling ? 1.2 : 2.0), gh);
      }
      if (!camReady) {
        camPos.copy(wantPos);
        camLook.copy(wantLook);
        camReady = true;
      }
      const k = gesture?.mode === "aim" ? 0.35 : play ? 0.08 : 0.1;
      camPos.lerp(wantPos, k);
      camLook.lerp(wantLook, k);
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      // Little life: the flag flutters, water shimmers, belts run.
      const pa = built.flagGeo.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const x0 = built.flagBase[i * 3];
        pa.array[i * 3 + 2] = Math.sin(now * 5 + x0 * 9) * 0.04 * (x0 + 0.25);
      }
      pa.needsUpdate = true;
      // See-through flag when you're putting up close.
      const cupP = built.cup.position;
      const near = camPos.distanceTo(cupP) < 3.2 && !overview;
      built.pole.material.opacity = near ? 0.35 : 1;
      built.flag.material.opacity = near ? 0.35 : 1;
      for (const a of built.animated) {
        if (a.kind === "belt") {
          a.tex.offset.x = 0;
          a.tex.offset.y = -(now * a.speed) % 1;
        } else if (a.kind === "lava") a.mat.emissiveIntensity = 0.75 + Math.sin(now * 2.3) * 0.2; else if (a.kind === "spin") a.mesh.rotation.z = now * a.speed;
        else if (a.kind === "pulse") a.mesh.scale.setScalar(1 + Math.sin(now * 4 + a.phase) * 0.08);
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      window.removeEventListener("keydown", onKey);
      renderer.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) {
          m.map?.dispose?.();
          m.dispose?.();
        }
      });
      if (scene.background?.dispose) scene.background.dispose();
    };
  }, [courseId, holeIndex]);

  // Hold a turn button to keep turning.
  const hold = useRef(null);
  const startTurn = (e, d) => {
    e.preventDefault();
    clearInterval(hold.current);
    turnBy.current?.(d);
    let speed = d;
    hold.current = setInterval(() => {
      speed = Math.sign(d) * Math.min(Math.abs(speed) * 1.08, 0.05);
      turnBy.current?.(speed);
    }, 40);
  };
  const stopTurn = () => clearInterval(hold.current);
  useEffect(() => () => clearInterval(hold.current), []);

  return (
    <div className="pf-course" ref={wrap}>
      <canvas ref={canvas} className="pf-canvas" aria-label="Mini golf hole. Drag sideways to aim, pull back and push forward to putt." />
      <div className="pf-meter" ref={meter} aria-hidden="true">
        <span ref={meterFill} />
      </div>
      <div className="pf-tools">
        <button type="button" className="pf-tool" aria-label="See the whole hole" onClick={() => overviewToggle.current?.()}>
          <MapIcon size={18} />
        </button>
      </div>
      {canShoot && !replay && (
        <div className="pf-aim">
          <>
            <button type="button" className="pf-tool" aria-label="Aim left" onPointerDown={(e) => startTurn(e, -0.012)} onPointerUp={stopTurn} onPointerLeave={stopTurn} onPointerCancel={stopTurn}>
              <RotateCcw size={20} />
            </button>
            <button type="button" className="pf-tool" aria-label="Aim right" onPointerDown={(e) => startTurn(e, 0.012)} onPointerUp={stopTurn} onPointerLeave={stopTurn} onPointerCancel={stopTurn}>
              <RotateCw size={20} />
            </button>
          </>
        </div>
      )}
    </div>
  );
}
