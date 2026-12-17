import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

import { ALL_PINS, BALL, KICK, LANE, LIMITS, PIN, SPOTS, roll } from "../model/physics.js";
import { approachTexture, ballTexture, laneTexture, pinTexture, signTexture } from "./art.js";
import { crashSound, rollSound } from "./sound.js";

// The lane in 3D, drawn with three.js from simple shapes (no model files to
// download). The camera stands behind the foul line and rides along behind
// the ball, and a small pin cam in the corner always shows what's standing.
//
// Bowling: drag the ball sideways to pick where you stand, then put your
// finger on the lane and swipe up. How fast you swipe is how fast it rolls,
// the swipe's direction is your aim, and a swipe that curves makes the ball
// hook the same way once it gets past the oil.
//
// Props:
//   standing      the pins up now (indices into SPOTS), when nothing's rolling
//   replay        { key, throw, before, color } a roll to show, or null
//   onReplayDone(key, result) after it's rolled and the pins have settled
//   canRoll       whether a swipe bowls now
//   onRoll(throw) the ball you just bowled
//   color         your ball's colour

// Physics has +x on the bowler's right; a camera looking down +z sees world
// +x on its left, so x flips on the way in.
const W = (x, y, z) => new THREE.Vector3(-x, y, z);
const HOLD = 1.1; // seconds the pins stay put after a roll before the sweep
const START_Z = -0.35; // where the ball waits, just behind the foul line

function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setScissorTest(true);
  return renderer;
}

function pinGeometry() {
  // A ten-pin's outline, base to crown (metres).
  const h = PIN.height;
  const prof = [
    [0, 0],
    [0.026, 0],
    [0.034, 0.01],
    [0.048, 0.04],
    [0.058, 0.08],
    [0.0605, 0.114],
    [0.057, 0.15],
    [0.046, 0.19],
    [0.032, 0.225],
    [0.0225, 0.25],
    [0.022, 0.265],
    [0.026, 0.29],
    [0.031, 0.32],
    [0.032, 0.34],
    [0.028, 0.362],
    [0.016, 0.376],
    [0, h],
  ];
  return new THREE.LatheGeometry(
    prof.map(([r, y]) => new THREE.Vector2(r, y)),
    20,
  );
}

function buildAlley(scene) {
  scene.background = new THREE.Color("#070b18");
  scene.fog = new THREE.Fog("#070b18", 16, 34);
  scene.add(new THREE.HemisphereLight("#cfe0ff", "#2a1630", 0.9));
  const over = new THREE.DirectionalLight("#fff2dd", 1.4);
  over.position.set(0, 6, 8);
  over.target.position.set(0, 0, 12);
  scene.add(over, over.target);
  // Bright lights over the pins, like a real pin deck.
  const deckLight = new THREE.SpotLight("#ffffff", 90, 6, Math.PI / 4, 0.5, 1.3);
  deckLight.position.copy(W(0, 2.4, LANE.head - 0.6));
  deckLight.target.position.copy(W(0, 0, LANE.head + 0.5));
  deckLight.castShadow = true;
  deckLight.shadow.mapSize.set(1024, 1024);
  deckLight.shadow.bias = -0.0004;
  scene.add(deckLight, deckLight.target);
  const nearLight = new THREE.PointLight("#ffe7c4", 8, 8, 1.4);
  nearLight.position.copy(W(0, 2.2, 0.5));
  scene.add(nearLight);

  const laneLen = LANE.pit;
  const laneTex = laneTexture(SPOTS);
  const laneMat = new THREE.MeshStandardMaterial({ map: laneTex, roughness: 0.32, metalness: 0.05 });
  const neighbourMat = new THREE.MeshStandardMaterial({ map: laneTex, roughness: 0.4, color: "#9a8f86" });
  const gutterMat = new THREE.MeshStandardMaterial({ color: "#3b3f4a", roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide });
  const capMat = new THREE.MeshStandardMaterial({ color: "#1d2440", roughness: 0.6 });
  const kickMat = new THREE.MeshStandardMaterial({ color: "#121a33", roughness: 0.7 });
  const pinTex = pinTexture();
  const pinGeo = pinGeometry();
  const neighbourPin = new THREE.MeshStandardMaterial({ map: pinTex, roughness: 0.3, color: "#b8b4ad" });
  const pitch = LANE.half * 2 + LANE.gutter * 2 + 0.16; // one lane to the next

  for (const k of [-2, -1, 0, 1, 2]) {
    const cx = k * pitch;
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(LANE.half * 2, laneLen), k ? neighbourMat : laneMat);
    lane.rotation.x = -Math.PI / 2;
    lane.position.copy(W(cx, 0, laneLen / 2));
    lane.receiveShadow = true;
    scene.add(lane);
    for (const side of [-1, 1]) {
      const g = new THREE.Mesh(new THREE.CylinderGeometry(LANE.gutter / 2, LANE.gutter / 2, laneLen + 0.4, 16, 1, true, -Math.PI / 2, Math.PI), gutterMat);
      // Lying along the lane, open side up.
      g.rotation.x = Math.PI / 2;
      g.position.copy(W(cx + side * (LANE.half + LANE.gutter / 2), 0, laneLen / 2 - 0.2));
      scene.add(g);
      // The ball return capping between lanes.
      if (side === 1 || k === -2) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, laneLen + 0.4), capMat);
        cap.position.copy(W(cx + side * (pitch / 2), 0.02, laneLen / 2 - 0.2));
        scene.add(cap);
      }
      const kick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, LANE.pit - LANE.deck + 0.8), kickMat);
      kick.position.copy(W(cx + side * (KICK + 0.02), 0.35, (LANE.pit + LANE.deck) / 2 + 0.2));
      scene.add(kick);
    }
    if (k) {
      for (const s of SPOTS) {
        const pin = new THREE.Mesh(pinGeo, neighbourPin);
        pin.position.copy(W(cx + s.x, 0, s.z));
        scene.add(pin);
      }
    }
    // The approach.
    const approach = new THREE.Mesh(new THREE.PlaneGeometry(pitch, 5), new THREE.MeshStandardMaterial({ map: approachTexture(), roughness: 0.5 }));
    approach.material.map.repeat.set(2, 2);
    approach.rotation.x = -Math.PI / 2;
    approach.position.copy(W(cx, 0.001, -2.5));
    approach.receiveShadow = true;
    scene.add(approach);
  }

  // The pit and the curtain behind it.
  const pit = new THREE.Mesh(new THREE.BoxGeometry(pitch * 5, 0.6, 1.4), new THREE.MeshStandardMaterial({ color: "#05070d" }));
  pit.position.copy(W(0, -0.3, LANE.pit + 0.7));
  scene.add(pit);
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(pitch * 5, 2), new THREE.MeshStandardMaterial({ color: "#0b0f1c", roughness: 1 }));
  curtain.position.copy(W(0, 0.6, LANE.pit + 1.1));
  curtain.rotation.y = Math.PI;
  scene.add(curtain);
  // The masking unit over the pins, with the sign.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(pitch * 5, 0.6), new THREE.MeshBasicMaterial({ map: signTexture("BOWLFOX") }));
  sign.material.map.repeat.set(5, 1);
  sign.material.map.wrapS = THREE.RepeatWrapping;
  sign.position.copy(W(0, 1.12, LANE.head - 0.35));
  sign.rotation.y = Math.PI;
  scene.add(sign);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(pitch * 5, 0.025, 0.025), new THREE.MeshBasicMaterial({ color: "#ff3fa4" }));
  glow.position.copy(W(0, 0.81, LANE.head - 0.35));
  scene.add(glow);
  // A low ceiling glow so the far end isn't a black hole.
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(pitch * 5, 26), new THREE.MeshBasicMaterial({ color: "#0c1430" }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.copy(W(0, 2.9, 8));
  scene.add(ceiling);

  // The ten pins on this lane.
  const pinMat = new THREE.MeshStandardMaterial({ map: pinTex, roughness: 0.22, metalness: 0.02 });
  const pins = SPOTS.map((s) => {
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.castShadow = true;
    pin.position.copy(W(s.x, 0, s.z));
    scene.add(pin);
    return pin;
  });
  return { pins };
}

function makeBall(scene) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.15 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL.r, 40, 28), mat);
  ball.castShadow = true;
  scene.add(ball);
  return ball;
}

// Where the main camera sits for a ball `z` metres down the lane.
function chase(x, z, aspect) {
  const portrait = aspect < 0.9;
  const ride = Math.min(Math.max(z, 0), LANE.head - (portrait ? 3.6 : 4.4));
  const t = ride / LANE.head;
  const back = portrait ? 3.3 : 3.4;
  // Looking down the lane a little, so the lane fills the view and the pins
  // sit in the top third.
  const pos = W(x * 0.4 * (1 - t), (portrait ? 2.1 : 1.9) - (portrait ? 0.9 : 0.8) * t, ride - back + 0.4 * t);
  const look = W(x * 0.2 * (1 - t), 0, ride + (portrait ? 5.5 : 7));
  return { pos, look };
}

export default function Lane({ standing = ALL_PINS, replay = null, onReplayDone, canRoll = false, onRoll, color = "#ff3fa4" }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const live = useRef({});
  useLayoutEffect(() => {
    Object.assign(live.current, { standing, replay, onReplayDone, canRoll, onRoll, color });
  });

  useEffect(() => {
    const L = live.current;
    const renderer = makeRenderer(canvas.current);
    const scene = new THREE.Scene();
    const { pins } = buildAlley(scene);
    const ball = makeBall(scene);
    const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60);
    const pinCam = new THREE.PerspectiveCamera(30, 1.3, 0.1, 10);
    pinCam.position.copy(W(0, 1.15, LANE.head - 1.3));
    pinCam.lookAt(W(0, 0.05, LANE.head + 0.42));

    // The aim line while you swipe.
    const guideGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const guide = new THREE.Line(guideGeo, new THREE.LineDashedMaterial({ color: "#ffe14d", dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0.9 }));
    guide.visible = false;
    scene.add(guide);

    const textures = new Map();
    let ballColor = null;
    const paintBall = (c) => {
      if (c === ballColor) return;
      ballColor = c;
      if (!textures.has(c)) textures.set(c, ballTexture(c));
      ball.material.map = textures.get(c);
      ball.material.needsUpdate = true;
    };

    let size = { w: 1, h: 1 };
    const resize = () => {
      const r = wrap.current.getBoundingClientRect();
      size = { w: Math.max(1, r.width), h: Math.max(1, r.height) };
      renderer.setSize(size.w, size.h, false);
      camera.aspect = size.w / size.h;
      camera.fov = camera.aspect < 0.9 ? 58 : 46;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap.current);

    // ── What's on screen ──
    let stand = 0; // where you're lined up, −0.45…0.45
    let play = null; // { key, frames, hits, start, result, hitAt }
    let rollNoise = null;
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    const initial = chase(0, 0, 1);
    camPos.copy(initial.pos);
    camLook.copy(initial.look);

    const placeIdle = () => {
      const up = new Set(L.standing);
      SPOTS.forEach((s, i) => {
        const pin = pins[i];
        pin.visible = up.has(i);
        pin.position.copy(W(s.x, 0, s.z));
        pin.quaternion.identity();
      });
    };
    const roll3 = new THREE.Quaternion();
    const axis = new THREE.Vector3();
    let lastBall = null;
    const placeBall = (x, z, gutter) => {
      let y = BALL.r;
      if (gutter) y = BALL.r - 0.07;
      if (z > LANE.pit) y -= (z - LANE.pit) * 1.5;
      const p = W(x, y, z);
      if (lastBall) {
        const dx = p.x - lastBall.x;
        const dz = p.z - lastBall.z;
        const d = Math.hypot(dx, dz);
        if (d > 1e-5) {
          axis.set(dz, 0, -dx).normalize();
          roll3.setFromAxisAngle(axis, d / BALL.r);
          ball.quaternion.premultiply(roll3);
        }
      }
      lastBall = p.clone();
      ball.position.copy(p);
      ball.visible = z < LANE.pit + 0.6;
    };

    const tilt = new THREE.Quaternion();
    const placeFrame = (f) => {
      f.p.forEach((q, i) => {
        const pin = pins[i];
        if (!q) {
          pin.visible = false;
          return;
        }
        pin.visible = true;
        const [x, z, fall, dx, dz] = q;
        let y = 0;
        if (z > LANE.pit) y = -(z - LANE.pit) * 2;
        // Falling over: tip from the base toward where it was knocked,
        // lying down with its middle a pin-radius off the deck.
        const angle = fall * (Math.PI / 2 - 0.16);
        const dir = W(dx, 0, dz);
        axis.set(dir.z, 0, -dir.x);
        if (axis.lengthSq() < 1e-6) axis.set(1, 0, 0);
        axis.normalize();
        tilt.setFromAxisAngle(axis, angle);
        pin.quaternion.copy(tilt);
        pin.position.copy(W(x, y + Math.sin(angle) * 0.03, z));
      });
      placeBall(f.b[0], f.b[1], f.b[2]);
    };

    const startPlay = (r) => {
      const result = roll(r.throw, r.before);
      play = { key: r.key, frames: result.frames, hits: result.hits, start: performance.now(), result, hitAt: 0, holdUntil: null };
      paintBall(r.color ?? L.color);
      lastBall = null;
      guide.visible = false;
      rollNoise?.stop?.();
      rollNoise = rollSound(result.frames.find((f) => f.b[1] > LANE.deck)?.t ?? 2.4);
    };

    // ── Swiping ──
    let gesture = null;
    const toLocal = (e) => {
      const r = canvas.current.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
    };
    const readSwipe = (pts) => {
      const s = pts[0];
      const e = pts.at(-1);
      const up = s.y - e.y;
      if (up < 40) return null;
      // Speed from the last tenth of a second or so of the swipe.
      let k = pts.length - 1;
      while (k > 0 && e.t - pts[k].t < 110) k--;
      const dt = Math.max(16, e.t - pts[k].t) / 1000;
      const vy = (pts[k].y - e.y) / dt / size.h;
      const speed = Math.min(LIMITS.speed[1], Math.max(LIMITS.speed[0], 2.8 + vy * 2.4));
      const aim = Math.max(-LIMITS.aim, Math.min(LIMITS.aim, ((e.x - s.x) / up) * 0.055));
      // Curve: how far the path bows away from the straight line, for its length.
      const cx = e.x - s.x;
      const cy = e.y - s.y;
      const len = Math.hypot(cx, cy);
      let bow = 0;
      for (const p of pts) {
        const d = ((p.x - s.x) * cy - (p.y - s.y) * cx) / len;
        if (Math.abs(d) > Math.abs(bow)) bow = d;
      }
      // A path bowed to the right of the line bends left at the end. Every
      // finger wobbles a little, so the first 3% of bow doesn't count.
      const bent = Math.max(0, Math.abs(bow / len) - 0.03) * Math.sign(bow);
      const spin = Math.max(-1, Math.min(1, bent * 5));
      return { x: stand, aim, speed, spin: Math.round(spin * 100) / 100 };
    };
    const onDown = (e) => {
      if (!L.canRoll || play) return;
      canvas.current.setPointerCapture?.(e.pointerId);
      gesture = { id: e.pointerId, pts: [toLocal(e)], mode: null, stand0: stand };
    };
    const onMove = (e) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      const p = toLocal(e);
      gesture.pts.push(p);
      const s = gesture.pts[0];
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      if (!gesture.mode && Math.hypot(dx, dy) > 12) gesture.mode = Math.abs(dx) > Math.abs(dy) * 1.2 ? "slide" : "swipe";
      if (gesture.mode === "slide") stand = Math.max(-LIMITS.x, Math.min(LIMITS.x, gesture.stand0 + (dx / size.w) * 1.3));
      if (gesture.mode === "swipe") {
        const t = readSwipe(gesture.pts);
        if (t) {
          const from = W(stand, 0.012, START_Z + 0.4);
          const to = W(stand + t.aim * 12, 0.012, 12);
          guideGeo.setFromPoints([from, to]);
          guide.computeLineDistances();
          guide.visible = true;
        }
      }
    };
    const onUp = (e) => {
      if (!gesture || e.pointerId !== gesture.id) return;
      const g = gesture;
      gesture = null;
      guide.visible = false;
      if (g.mode !== "swipe" || !L.canRoll) return;
      const t = readSwipe(g.pts);
      if (t) L.onRoll?.(t);
    };
    const el = canvas.current;
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    const onKey = (e) => {
      if (!L.canRoll || play) return;
      if (e.key === "ArrowLeft") stand = Math.max(-LIMITS.x, stand - 0.03);
      if (e.key === "ArrowRight") stand = Math.min(LIMITS.x, stand + 0.03);
    };
    window.addEventListener("keydown", onKey);

    // ── The loop ──
    let raf = 0;
    let lastKey = null;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now();
      if (L.replay && L.replay.key !== lastKey && !play) {
        lastKey = L.replay.key;
        startPlay(L.replay);
      }
      let focusX = stand;
      let focusZ = 0;
      if (play) {
        const t = (now - play.start) / 1000;
        const fs = play.frames;
        const i = Math.max(0, Math.min(fs.length - 1, Math.floor(t * 60)));
        const f = fs[i];
        placeFrame(f);
        while (play.hitAt < play.hits.length && play.hits[play.hitAt] <= t) {
          if (play.hitAt === 0 || play.hits[play.hitAt] - play.hits[play.hitAt - 1] > 0.05) crashSound(play.hits.length);
          play.hitAt += 1;
        }
        focusX = f.b[0];
        focusZ = f.b[1];
        if (i === fs.length - 1) {
          play.holdUntil ??= now + HOLD * 1000;
          if (now > play.holdUntil) {
            const done = play;
            play = null;
            lastBall = null;
            L.onReplayDone?.(done.key, done.result);
          }
        }
      } else {
        placeIdle();
        paintBall(L.color);
        lastBall = null;
        ball.quaternion.identity();
        placeBall(stand, START_Z, false);
        ball.visible = L.canRoll;
      }
      const want = chase(focusX, focusZ, camera.aspect);
      const k = play ? 0.12 : 0.06;
      camPos.lerp(want.pos, k);
      camLook.lerp(want.look, k);
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      renderer.setViewport(0, 0, size.w, size.h);
      renderer.setScissor(0, 0, size.w, size.h);
      renderer.render(scene, camera);
      // The pin cam, top right, unless the main camera's already at the pins.
      if (!(play && focusZ > 9)) {
        const pw = Math.round(Math.min(size.w * 0.34, 170));
        const ph = Math.round(pw / 1.3);
        const m = 10;
        renderer.setViewport(size.w - pw - m, size.h - ph - m, pw, ph);
        renderer.setScissor(size.w - pw - m, size.h - ph - m, pw, ph);
        renderer.render(scene, pinCam);
      }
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
      rollNoise?.stop?.();
      renderer.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) {
          m.map?.dispose?.();
          m.dispose?.();
        }
      });
    };
  }, []);

  return (
    <div className="bf-lane" ref={wrap}>
      <canvas ref={canvas} className="bf-canvas" aria-label="Bowling lane. Drag sideways to line up, swipe up to bowl." />
    </div>
  );
}
