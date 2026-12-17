import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

import { BALL, BOARD, CAGE, COURT, RELEASE, RIM, SPOTS, hoopAt, simulate } from "../model/physics.js";
import { CONTEST_BALLS, RACK, contestBall, shotSetup } from "../model/game.js";
import { ballTexture, boardTexture, courtTexture, floorTexture, netGeometry, signTexture } from "./art.js";
import { boardSound, bounceSound, rimSound, swishSound } from "./sound.js";

// The 3D scene, drawn with three.js from simple shapes (no model files to
// download). Two places to shoot:
// - "arcade" (and "free"): the arcade lane. You stand at the foot of the
//   lane; the hoop hangs at the far end under a lit marquee, and in the
//   timed minute it slides side to side and in and out.
// - "threes": a real half court with five ball racks around the arc. The
//   camera stands behind you at the rack you're on and walks you to the
//   next one; the last ball on each rack is the money ball.
// Put a finger on the screen and swipe up to shoot: how far you swipe is
// how hard you shoot, the swipe's direction is your aim. Several balls can
// be in the air at once.
//
// Props:
//   mode         "arcade" | "free" | "threes"
//   canShoot     whether a swipe shoots now
//   gap          seconds before the next ball is in your hands
//   n            (threes) the number of the next ball, 0…25
//   clock()      seconds into the run now, or null before it starts
//   onShot(swipe) → { at, n, pts } or null; called the moment the ball leaves
//   onBasket(pts) when a ball drops through the net

// Physics has +x on the shooter's right; a camera looking down +z sees
// world +x on its left, so x flips on the way in.
const W = (x, y, z) => new THREE.Vector3(-x, y, z);
const ROLL_BACK = 0.9; // seconds for a ball to roll away after it lands

function makeRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  return renderer;
}

/** The backboard, rim and net as one group, its origin at the rim's centre. */
function makeHoop({ rim, boardGap, board }) {
  const hoop = new THREE.Group();
  const boardH = board.top - board.bottom;
  const plain = new THREE.MeshStandardMaterial({ color: "#c9cbe0" });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(board.width, boardH, 0.03), [
    plain,
    plain,
    plain,
    plain,
    new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.25, metalness: 0.1 }),
    new THREE.MeshStandardMaterial({ color: "#2a2340" }),
  ]);
  glass.rotation.y = Math.PI; // the painted face toward the shooter
  glass.position.set(0, (board.top + board.bottom) / 2 - rim.y, boardGap + 0.015);
  glass.receiveShadow = true;
  hoop.add(glass);
  const orange = new THREE.MeshStandardMaterial({ color: "#ff5a12", roughness: 0.35, metalness: 0.5, emissive: "#5a1a00" });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(rim.r, rim.tube, 10, 48), orange);
  ring.rotation.x = Math.PI / 2;
  hoop.add(ring);
  const reach = boardGap - rim.r;
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, reach), orange);
  bracket.position.set(0, -0.01, rim.r + reach / 2);
  hoop.add(bracket);
  const net = new THREE.LineSegments(netGeometry(rim.r), new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 }));
  hoop.add(net);
  hoop.userData.net = net;
  return hoop;
}

function buildArcade(scene, marquee) {
  scene.background = new THREE.Color("#0c0918");
  scene.fog = new THREE.Fog("#0c0918", 6, 14);
  scene.add(new THREE.HemisphereLight("#c9b8ff", "#1a1230", 1.1));
  const spot = new THREE.SpotLight("#fff0e0", 60, 7, Math.PI / 5, 0.6, 1.2);
  spot.position.set(0, 3.6, RIM.z - 1.2);
  spot.target.position.set(0, RIM.y - 0.3, RIM.z);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0005;
  scene.add(spot, spot.target);
  const front = new THREE.PointLight("#ffd2a8", 6, 5, 1.5);
  front.position.set(0, 2.4, 0.2);
  scene.add(front);

  // The lane floor.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(CAGE.half * 2, CAGE.back + 0.6), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (CAGE.back + 0.6) / 2 - 0.4);
  floor.receiveShadow = true;
  scene.add(floor);
  const room = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: "#151027", roughness: 1 }));
  room.rotation.x = -Math.PI / 2;
  room.position.set(0, -0.01, 2);
  scene.add(room);

  // The padded back wall.
  const wall = new THREE.Mesh(new THREE.BoxGeometry(CAGE.half * 2 + 0.1, 3.8, 0.1), new THREE.MeshStandardMaterial({ color: "#1d1638", roughness: 0.9 }));
  wall.position.set(0, 1.9, CAGE.back + 0.05);
  wall.receiveShadow = true;
  scene.add(wall);

  // Side cabinet walls (low, solid) with the netting above.
  const sideMat = new THREE.MeshStandardMaterial({ color: "#241a48", roughness: 0.6, metalness: 0.2 });
  const neonPurple = new THREE.MeshBasicMaterial({ color: "#a98bff" });
  const neonOrange = new THREE.MeshBasicMaterial({ color: "#ff8a3a" });
  for (const side of [-1, 1]) {
    const len = CAGE.back + 0.4;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, len), sideMat);
    panel.position.set(side * (CAGE.half + 0.03), 0.45, len / 2 - 0.4);
    scene.add(panel);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 8), neonPurple);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(side * (CAGE.half + 0.03), 0.92, len / 2 - 0.4);
    scene.add(tube);
    const netPts = [];
    const z0 = 0.6;
    const z1 = CAGE.back;
    for (let z = z0; z <= z1 + 1e-6; z += 0.12) netPts.push(new THREE.Vector3(0, 0.9, z), new THREE.Vector3(0, 3.4, z));
    for (let y = 0.9; y <= 3.4 + 1e-6; y += 0.12) netPts.push(new THREE.Vector3(0, y, z0), new THREE.Vector3(0, y, z1));
    const net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(netPts), new THREE.LineBasicMaterial({ color: "#8f7bd8", transparent: true, opacity: 0.18 }));
    net.position.x = side * CAGE.half;
    scene.add(net);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.4, 8), sideMat);
    post.position.set(side * CAGE.half, 1.7, z0);
    scene.add(post);
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.5, 8), neonOrange);
    upright.position.set(side * (CAGE.half - 0.02), 2.15, CAGE.back - 0.02);
    scene.add(upright);
  }

  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: signTexture(marquee) }));
  sign.position.set(0, 3.2, CAGE.back - 0.01);
  sign.rotation.x = 0.12;
  scene.add(sign);

  const hoop = makeHoop({ rim: RIM, boardGap: BOARD.z - RIM.z, board: BOARD });
  hoop.position.set(0, RIM.y, RIM.z);
  scene.add(hoop);
  return hoop;
}

const FLOOR = { half: 8, near: -9, far: 4.5 };

function buildCourt(scene, ballMats, ballGeo) {
  scene.background = new THREE.Color("#0b0816");
  scene.fog = new THREE.Fog("#0b0816", 16, 30);
  scene.add(new THREE.HemisphereLight("#ffe9d6", "#2a1d3a", 1.4));
  const key = new THREE.DirectionalLight("#fff3e2", 1.6);
  key.position.set(3, 12, -6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 30 });
  scene.add(key);
  const glow = new THREE.SpotLight("#ffd9b0", 80, 14, Math.PI / 6, 0.5, 1.2);
  glow.position.set(0, 8, -3);
  glow.target.position.set(0, 3, 0);
  scene.add(glow, glow.target);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(FLOOR.half * 2, FLOOR.far - FLOOR.near),
    new THREE.MeshStandardMaterial({ map: courtTexture({ ...FLOOR, baseline: COURT.baseline }), roughness: 0.45, metalness: 0.05 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (FLOOR.far + FLOOR.near) / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  // The stanchion: a padded base behind the baseline and an arm out to the board.
  const dark = new THREE.MeshStandardMaterial({ color: "#1d1638", roughness: 0.7 });
  const pad = new THREE.MeshStandardMaterial({ color: "#8f6bff", roughness: 0.6 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.6), pad);
  base.position.set(0, 0.5, COURT.baseline + 1.9);
  base.castShadow = true;
  scene.add(base);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.4, 0.22), dark);
  pole.position.set(0, 2.4, COURT.baseline + 1.8);
  scene.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, COURT.baseline + 1.8 - COURT.boardGap), dark);
  arm.position.set(0, 3.55, (COURT.baseline + 1.8 + COURT.boardGap) / 2);
  scene.add(arm);

  // The stands: rows of dim seats with fans, wrapping the court.
  const seatMat = new THREE.MeshStandardMaterial({ color: "#1a1330", roughness: 1, side: THREE.BackSide });
  const fans = [new THREE.MeshBasicMaterial({ color: "#3a2c66" }), new THREE.MeshBasicMaterial({ color: "#5a3a2a" }), new THREE.MeshBasicMaterial({ color: "#2c3a66" })];
  const fanGeo = new THREE.SphereGeometry(0.16, 6, 4);
  for (let row = 0; row < 6; row++) {
    const rr = 13 + row * 1.1;
    const tier = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.5, 48, 1, true), seatMat);
    tier.position.set(0, 0.6 + row * 0.6, 0);
    scene.add(tier);
    for (let i = 0; i < 60; i++) {
      const a = (Math.PI * 2 * i) / 60 + (row % 2) * 0.05;
      const f = new THREE.Mesh(fanGeo, fans[(i + row) % 3]);
      f.position.set(Math.cos(a) * (rr - 0.25), 1.05 + row * 0.6, Math.sin(a) * (rr - 0.25));
      scene.add(f);
    }
  }

  // A rack at each spot: a cart beside the shooter holding five balls,
  // the money ball last.
  const racks = SPOTS.map((s) => {
    const group = new THREE.Group();
    const d = Math.hypot(s.x, s.z);
    const ux = -s.x / d; // toward the hoop
    const uz = -s.z / d;
    // The shooter's right is (uz, −ux) in physics coordinates.
    const rx = s.x + uz * 0.9 + ux * 0.2;
    const rz = s.z - ux * 0.9 + uz * 0.2;
    group.position.copy(W(rx, 0, rz));
    group.rotation.y = Math.atan2(ux, -uz); // the cart runs along the shooter's right
    const cart = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.32), new THREE.MeshStandardMaterial({ color: "#c9cbe0", metalness: 0.6, roughness: 0.3 }));
    cart.position.y = 0.72;
    group.add(cart);
    for (const lx of [-0.6, 0.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.04), dark);
      leg.position.set(lx, 0.36, 0);
      group.add(leg);
    }
    const balls = [];
    for (let i = 0; i < RACK; i++) {
      const b = new THREE.Mesh(ballGeo, i === RACK - 1 ? ballMats.money : ballMats.plain);
      b.position.set(-0.52 + i * 0.26, 0.75 + COURT.ball, 0);
      b.castShadow = true;
      group.add(b);
      balls.push(b);
    }
    scene.add(group);
    return balls;
  });

  const hoop = makeHoop({ rim: COURT.rim, boardGap: COURT.boardGap, board: COURT.board });
  hoop.position.set(0, COURT.rim.y, COURT.rim.z);
  scene.add(hoop);
  return { hoop, racks };
}

export default function Court({ mode = "arcade", canShoot, gap = 0.3, n = 0, clock, onShot, onBasket, marquee = "HOOPFOX" }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const live = useRef({});
  useLayoutEffect(() => {
    Object.assign(live.current, { canShoot, gap, n, clock, onShot, onBasket });
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const L = live.current;
    const threes = mode === "threes";
    const renderer = makeRenderer(canvas);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 80);
    const r = threes ? COURT.ball : BALL.r;
    const ballGeo = new THREE.SphereGeometry(r, 32, 20);
    const ballMats = {
      plain: new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.7 }),
      money: new THREE.MeshStandardMaterial({ map: ballTexture(true), roughness: 0.6 }),
    };
    let hoop;
    let racks = [];
    if (threes) ({ hoop, racks } = buildCourt(scene, ballMats, ballGeo));
    else hoop = buildArcade(scene, marquee);
    const net = hoop.userData.net;
    const homeY = hoop.position.y;

    const makeBall = () => {
      const m = new THREE.Mesh(ballGeo, ballMats.plain);
      m.castShadow = true;
      m.visible = false;
      scene.add(m);
      return m;
    };
    const hand = makeBall();
    const pool = [];
    const flights = [];
    let lastShot = -10;
    let drag = null;
    let raf = 0;
    let disposed = false;
    let swishAt = -10;
    let rimAt = -10;
    let aspect = 1;
    const cam = { eye: null, look: null };
    const ready = (now) => now - lastShot > L.gap + 0.03;

    function resize() {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      renderer.setSize(w, h, false);
      aspect = w / h;
      camera.aspect = aspect;
      // Tall phones need a wider view to fit the hoop and your hands.
      if (threes) camera.fov = aspect < 0.7 ? 60 : aspect < 1.1 ? 52 : 40;
      else camera.fov = aspect < 0.7 ? 66 : aspect < 1.1 ? 58 : 46;
      camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    // Where the camera wants to be: at the foot of the lane, or behind you
    // at the rack you're shooting from.
    function camTarget() {
      const tall = aspect < 1.1;
      if (!threes) return { eye: W(0, tall ? 1.55 : 1.6, tall ? -0.75 : -0.85), look: W(0, tall ? 1.72 : 1.8, RIM.z) };
      const spot = SPOTS[contestBall(Math.min(L.n, CONTEST_BALLS - 1)).spot];
      const d = Math.hypot(spot.x, spot.z);
      const ux = -spot.x / d;
      const uz = -spot.z / d;
      const back = tall ? 2.2 : 1.9;
      return { eye: W(spot.x - ux * back, tall ? 2.45 : 2.35, spot.z - uz * back), look: W(ux * 0.4, tall ? 2.15 : 2.3, uz * 0.4) };
    }

    function launch(swipe, info) {
      const result = simulate(swipe, shotSetup(mode, info.at, info.n));
      const mesh = pool.pop() ?? makeBall();
      mesh.material = threes && contestBall(info.n).money ? ballMats.money : ballMats.plain;
      mesh.visible = true;
      flights.push({ mesh, result, start: performance.now() / 1000, fired: new Set(), pts: info.pts ?? 0, spin: 7 + swipe.power * 6 });
    }

    function frame() {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      const now = performance.now() / 1000;

      // The camera glides to where it should be (and walks between racks).
      const want = camTarget();
      if (!cam.eye) {
        cam.eye = want.eye.clone();
        cam.look = want.look.clone();
      }
      cam.eye.lerp(want.eye, 0.07);
      cam.look.lerp(want.look, 0.07);
      camera.position.copy(cam.eye);
      camera.lookAt(cam.look);

      // The arcade hoop follows its pattern through the minute.
      const at = L.clock?.();
      if (mode === "arcade" && at != null) {
        const h = hoopAt(at);
        hoop.position.x = -h.x;
        hoop.position.z = h.z;
      }

      for (let k = flights.length - 1; k >= 0; k--) {
        const f = flights[k];
        const t = now - f.start;
        const path = f.result.path;
        const end = path[path.length - 1];
        if (t <= end[3]) {
          let i = 1;
          while (i < path.length && path[i][3] < t) i++;
          const a = path[Math.min(i - 1, path.length - 1)];
          const b = path[Math.min(i, path.length - 1)];
          const span = b[3] - a[3] || 1;
          const u = Math.min(1, Math.max(0, (t - a[3]) / span));
          f.mesh.position.copy(W(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u));
          f.mesh.rotation.x -= f.spin / 60;
        } else {
          // Roll away: back down the lane in the arcade, off toward the baseline on court.
          const u = Math.min(1, (t - end[3]) / ROLL_BACK);
          const e = u * u * (3 - 2 * u);
          if (threes) f.mesh.position.copy(W(end[0] * (1 + e * 0.3), r, end[2] + e * 1.2));
          else f.mesh.position.copy(W(end[0] * (1 - e), r, end[2] + (0.55 - end[2]) * e));
          f.mesh.rotation.x += 0.12;
          f.mesh.scale.setScalar(u > 0.8 ? Math.max(0.01, (1 - u) * 5) : 1);
          if (u >= 1) {
            f.mesh.visible = false;
            f.mesh.scale.setScalar(1);
            pool.push(f.mesh);
            flights.splice(k, 1);
            continue;
          }
        }
        for (const [idx, ev] of f.result.events.entries()) {
          if (ev.t <= t && !f.fired.has(idx)) {
            f.fired.add(idx);
            if (ev.type === "rim") {
              rimSound();
              rimAt = now;
            }
            if (ev.type === "board") boardSound();
            if (ev.type === "floor") bounceSound();
            if (ev.type === "in") {
              swishSound();
              swishAt = now;
              L.onBasket?.(f.pts);
            }
          }
        }
      }

      // The net stretches as a ball drops through; the rim shivers when hit.
      const sw = now - swishAt;
      net.scale.y = sw < 0.6 ? 1 + 0.35 * Math.sin((sw / 0.6) * Math.PI) * (1 - sw / 0.6) : 1;
      net.scale.x = net.scale.z = sw < 0.6 ? 1 - 0.12 * Math.sin((sw / 0.6) * Math.PI) : 1;
      const rs = now - rimAt;
      hoop.position.y = homeY + (rs < 0.4 ? 0.008 * Math.sin(rs * 70) * (1 - rs / 0.4) : 0);

      // The next ball, in your hands.
      const holding = L.canShoot && ready(now) && (!threes || L.n < CONTEST_BALLS);
      if (holding) {
        hand.visible = true;
        hand.material = threes && contestBall(L.n).money ? ballMats.money : ballMats.plain;
        let p;
        if (threes) {
          const rel = shotSetup("threes", 0, L.n).release;
          p = { x: rel.x, y: rel.y - 0.6, z: rel.z };
        } else p = { x: RELEASE.x, y: RELEASE.y - 0.18, z: RELEASE.z + 0.15 };
        if (drag) {
          p.y += drag.ballY * (threes ? 1.6 : 1);
          p.x += drag.ballX;
        }
        hand.position.copy(W(p.x, p.y, p.z));
      } else hand.visible = false;

      // The racks show the balls still to shoot.
      racks.forEach((balls, s) =>
        balls.forEach((b, i) => {
          const j = s * RACK + i;
          b.visible = j > L.n || (j === L.n && !holding);
        }),
      );

      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);

    function down(ev) {
      if (!L.canShoot) return;
      canvas.setPointerCapture?.(ev.pointerId);
      drag = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, ballX: 0, ballY: 0 };
    }
    function move(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      const h = canvas.clientHeight;
      drag.ballX = ((ev.clientX - drag.x0) / h) * 0.3;
      drag.ballY = Math.max(0, (-(ev.clientY - drag.y0) / h) * 0.25);
    }
    function up(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!L.canShoot) return;
      const now = performance.now() / 1000;
      if (!ready(now)) return;
      const dx = ev.clientX - d.x0;
      const dy = d.y0 - ev.clientY; // up is positive
      const h = canvas.clientHeight;
      if (dy < h * 0.05) return; // not a shot: too short or downward
      // How far up you swiped is the power; the swipe's lean is the aim.
      const swipe = {
        power: Math.round(Math.min(1, dy / (h * 0.62)) * 1000) / 1000,
        aim: Math.round(Math.max(-1, Math.min(1, dx / dy / 1.2)) * 1000) / 1000,
      };
      const info = L.onShot?.(swipe);
      if (!info) return;
      lastShot = now;
      launch(swipe, info);
    }
    const cancel = () => (drag = null);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", cancel);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      renderer.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        if (o.material)
          [].concat(o.material).forEach((m) => {
            m.map?.dispose?.();
            m.dispose?.();
          });
      });
    };
  }, [mode, marquee]);

  return (
    <div className="hf-court" ref={wrapRef}>
      <canvas ref={canvasRef} className="hf-canvas" />
    </div>
  );
}
