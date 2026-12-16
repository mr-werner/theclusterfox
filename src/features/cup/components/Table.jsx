import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

import { BALL, CUP, RELEASE, STAND_MAX, TABLE, cupZ, simulate } from "../model/physics.js";
import { bounceSound, plopSound, rimSound, whooshSound } from "./sound.js";

// The table in 3D, drawn with three.js from simple shapes (no model files to
// download). The camera stands behind whoever is throwing. On your turn you
// drag the ball up and let go to throw: how far you swipe is how hard you
// throw, the swipe's direction is your aim, and bending the swipe curves the
// ball. Tap a cup first to call it.
//
// Props:
//   game       the game as this phone sees it
//   canThrow   whether a swipe throws now
//   called     the called cup id (or null); onCall(id) to change it
//   stand      where you stand along your end, −1…1 (left…right)
//   bounce     whether your next throw is a bounce shot
//   onThrow(swipe) → Promise of the game after the throw (or null)
//   onReplayDone() when the newest throw has finished animating
//   onBlock({ n, blocked, knocked }) when you've had your chance to swat
//     the ball your opponent threw at you
//   picking    you're pulling one of your own cups: onPick(id) on a tap
//
// Blocking: when your opponent throws, the ball flies at your cups and you
// can tap it to swat it away. After a bounce the replay slows down so you
// can react. Tap a cup instead and you knock it over (it's gone). The
// thrower's phone holds the ball where it reaches your cups until you've
// had your go, then plays on (or shows it swatted away).

const WOBBLE = { aim: 0.14, power: 0.06 };
// How close (in screen pixels) a tap has to be to the ball to swat it, and
// how slowly a bounce shot plays on the defender's phone once it bounces.
const SWAT_PX = 90;
const SLOW = 0.35;

// Physics coordinates are from the thrower's end, with +x on the thrower's
// right. A camera looking down +z sees world +x on its left, so seat 0's x
// is flipped; seat 1 throws from the other end, looking down −z, where
// world +x is already on the right.
const toWorld = (seat, x, y, z) => (seat === 0 ? new THREE.Vector3(-x, y, z) : new THREE.Vector3(x, y, TABLE.length - z));

function cupGeometry() {
  // Outside profile of a tapered party cup with a rolled lip.
  const pts = [];
  const r0 = CUP.base;
  const r1 = CUP.rim;
  pts.push(new THREE.Vector2(0, 0));
  pts.push(new THREE.Vector2(r0, 0));
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new THREE.Vector2(r0 + (r1 - r0) * t, CUP.height * t));
  }
  pts.push(new THREE.Vector2(r1 + 0.003, CUP.height - 0.002));
  pts.push(new THREE.Vector2(r1 + 0.002, CUP.height + 0.003));
  pts.push(new THREE.Vector2(r1 - 0.002, CUP.height + 0.002));
  pts.push(new THREE.Vector2(r1 - 0.004, CUP.height - 0.004));
  return new THREE.LatheGeometry(pts, 36);
}

function makeCup(materials, geometries) {
  const group = new THREE.Group();
  // Each cup gets its own copy of the material so a called cup can glow.
  const body = new THREE.Mesh(geometries.cup, materials.cup.clone());
  body.castShadow = true;
  // The cream inside wall: the same shape a touch smaller, seen from inside.
  const inside = new THREE.Mesh(geometries.cup, materials.inside);
  inside.scale.set(0.95, 0.995, 0.95);
  const drink = new THREE.Mesh(geometries.drink, materials.drink);
  drink.position.y = CUP.height * 0.62;
  drink.rotation.x = -Math.PI / 2;
  const band = new THREE.Mesh(geometries.band, materials.band);
  band.position.y = CUP.height * 0.55;
  const ring = new THREE.Mesh(geometries.ring, materials.ring);
  ring.position.y = CUP.height + 0.006;
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  group.add(body, inside, drink, band, ring);
  group.userData.ring = ring;
  group.userData.body = body;
  return group;
}

function makeScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1a0f0c");
  scene.fog = new THREE.Fog("#1a0f0c", 4, 9);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.02, 30);

  scene.add(new THREE.HemisphereLight("#ffd9b0", "#2a1410", 0.9));
  const lamp = new THREE.SpotLight("#ffcf99", 38, 6, Math.PI / 4.2, 0.55, 1.4);
  lamp.position.set(0.2, 2.2, TABLE.length / 2);
  lamp.target.position.set(0, 0, TABLE.length / 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.bias = -0.0004;
  scene.add(lamp, lamp.target);
  const rim = new THREE.DirectionalLight("#ff9a5a", 0.5);
  rim.position.set(-2, 1.5, -1);
  scene.add(rim);

  // Floor and a hint of a room.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: "#2a1712", roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.76, TABLE.length / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  // The table: a dark wood top with a copper edge and a fox-orange stripe.
  const tableGroup = new THREE.Group();
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE.width, 0.03, TABLE.length),
    new THREE.MeshStandardMaterial({ color: "#3b2016", roughness: 0.55, metalness: 0.05 }),
  );
  top.position.set(0, -0.015, TABLE.length / 2);
  top.receiveShadow = true;
  tableGroup.add(top);
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.05, TABLE.length), new THREE.MeshStandardMaterial({ color: "#ff7a2e", roughness: 0.6 }));
  stripe.rotation.x = -Math.PI / 2;
  stripe.position.set(0, 0.0005, TABLE.length / 2);
  stripe.receiveShadow = true;
  tableGroup.add(stripe);
  const mid = new THREE.Mesh(new THREE.PlaneGeometry(TABLE.width, 0.02), new THREE.MeshStandardMaterial({ color: "#f3e2c7", roughness: 0.6 }));
  mid.rotation.x = -Math.PI / 2;
  mid.position.set(0, 0.0006, TABLE.length / 2);
  tableGroup.add(mid);
  // A paw print in the middle of the table, drawn from circles.
  const pawMat = new THREE.MeshStandardMaterial({ color: "#f3e2c7", roughness: 0.7, transparent: true, opacity: 0.18 });
  const pad = new THREE.Mesh(new THREE.CircleGeometry(0.06, 32), pawMat);
  pad.rotation.x = -Math.PI / 2;
  pad.scale.set(1.2, 1, 1);
  pad.position.set(0.16, 0.0007, TABLE.length / 2 - 0.02);
  tableGroup.add(pad);
  for (const [dx, dz] of [[-0.07, 0.07], [-0.025, 0.1], [0.025, 0.1], [0.07, 0.07]]) {
    const toe = new THREE.Mesh(new THREE.CircleGeometry(0.022, 24), pawMat);
    toe.rotation.x = -Math.PI / 2;
    toe.position.set(0.16 + dx, 0.0007, TABLE.length / 2 - 0.02 + dz);
    tableGroup.add(toe);
  }
  const edgeMat = new THREE.MeshStandardMaterial({ color: "#b8693a", roughness: 0.35, metalness: 0.6 });
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, TABLE.length + 0.04), edgeMat);
    edge.position.set(side * (TABLE.width / 2 + 0.01), -0.02, TABLE.length / 2);
    tableGroup.add(edge);
    const end = new THREE.Mesh(new THREE.BoxGeometry(TABLE.width + 0.04, 0.04, 0.02), edgeMat);
    end.position.set(0, -0.02, side < 0 ? -0.01 : TABLE.length + 0.01);
    tableGroup.add(end);
  }
  const legMat = new THREE.MeshStandardMaterial({ color: "#20110c", roughness: 0.8 });
  for (const lx of [-1, 1])
    for (const lz of [0.1, TABLE.length - 0.1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.74, 0.05), legMat);
      leg.position.set(lx * (TABLE.width / 2 - 0.05), -0.4, lz);
      tableGroup.add(leg);
    }
  scene.add(tableGroup);

  // Warm string lights far behind, for depth.
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#ffb36b" });
  const bulbGeo = new THREE.SphereGeometry(0.03, 10, 8);
  for (let i = 0; i < 26; i++) {
    for (const end of [-1, 1]) {
      const b = new THREE.Mesh(bulbGeo, bulbMat);
      const t = i / 25;
      b.position.set(-2.6 + 5.2 * t, 1.5 - Math.sin(t * Math.PI) * 0.35, end < 0 ? -2.6 : TABLE.length + 2.6);
      scene.add(b);
    }
  }

  const materials = {
    cup: new THREE.MeshStandardMaterial({ color: "#ff6a1f", roughness: 0.42, metalness: 0.0 }),
    inside: new THREE.MeshStandardMaterial({ color: "#fff1dc", roughness: 0.6, side: THREE.BackSide }),
    drink: new THREE.MeshStandardMaterial({ color: "#e0a030", roughness: 0.15, transparent: true, opacity: 0.92 }),
    band: new THREE.MeshStandardMaterial({ color: "#fff1dc", roughness: 0.5 }),
    ring: new THREE.MeshBasicMaterial({ color: "#7cf0ff", transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    ball: new THREE.MeshStandardMaterial({ color: "#fbf8f2", roughness: 0.35 }),
  };
  const geometries = {
    cup: cupGeometry(),
    drink: new THREE.CircleGeometry(CUP.rim - 0.012, 32),
    band: new THREE.CylinderGeometry(CUP.base + (CUP.rim - CUP.base) * 0.565, CUP.base + (CUP.rim - CUP.base) * 0.535, 0.008, 36, 1, true),
    ring: new THREE.RingGeometry(CUP.rim + 0.006, CUP.rim + 0.024, 40),
  };

  const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL.r, 24, 18), materials.ball);
  ball.castShadow = true;
  scene.add(ball);

  const splash = new THREE.Mesh(
    new THREE.RingGeometry(0.01, 0.02, 32),
    new THREE.MeshBasicMaterial({ color: "#ffe2a8", transparent: true, opacity: 0, side: THREE.DoubleSide }),
  );
  splash.rotation.x = -Math.PI / 2;
  scene.add(splash);

  return { renderer, scene, camera, materials, geometries, ball, splash };
}

export default function Table({ game, canThrow, called, stand = 0, bounce = false, picking = false, onCall, onThrow, onReplayDone, onBlock, onPick }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const live = useRef({});
  // Everything the animation loop reads lives in this ref so the scene is
  // built only once.
  useLayoutEffect(() => {
    Object.assign(live.current, { game, canThrow, called, stand, bounce, picking, onCall, onThrow, onReplayDone, onBlock, onPick });
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const three = makeScene(canvas);
    const { renderer, scene, camera, materials, geometries, ball, splash } = three;
    const L = live.current;
    const cupMeshes = new Map(); // key "seat:id" → group
    let flight = null; // { seat, path, start, events, cup, n, fromServer }
    let shownN = L.game?.last?.n ?? 0; // newest throw already shown
    let drag = null;
    let raf = 0;
    let disposed = false;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function resize() {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w / h < 0.8 ? 40 : w / h < 1.3 ? 38 : 32;
      camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    // The seat whose eyes the camera uses: yours whenever you're playing
    // (your opponent's throws fly toward your cups), the thrower's for
    // someone just watching.
    function viewSeat() {
      const g = L.game;
      if (g && g.me >= 0) return g.me;
      if (flight) return flight.seat;
      return g?.turn?.seat ?? 0;
    }

    // Lean in over your own cups to throw; otherwise stand back so both
    // racks are on screen: yours up close, theirs down the table.
    function wideView() {
      const g = L.game;
      if (!g || g.me < 0) return false;
      if (flight) return flight.seat !== g.me;
      return !L.canThrow;
    }

    // Which cups to draw: while a throw flies, its target rack as it was.
    function syncCups() {
      const g = L.game;
      const want = new Map();
      if (g) {
        for (const seat of [0, 1]) {
          const shooter = 1 - seat;
          let cups = g.racks[seat];
          if (flight && flight.seat === shooter) {
            const gone = new Set([...flight.knocked, ...(flight.last?.knocked ?? [])]);
            cups = flight.cups.filter((c) => !gone.has(c.id));
          }
          for (const c of cups) want.set(`${seat}:${c.id}`, { shooter, c });
        }
      }
      // Cups that come off the table (made, pulled or knocked over) sink
      // away rather than blink out.
      for (const [key, mesh] of cupMeshes) {
        if (!want.has(key) && !mesh.userData.sinking) mesh.userData.sinking = performance.now() / 1000;
      }
      for (const [key, { shooter, c }] of want) {
        let mesh = cupMeshes.get(key);
        if (!mesh) {
          mesh = makeCup(materials, geometries);
          mesh.userData.key = key;
          scene.add(mesh);
          cupMeshes.set(key, mesh);
        }
        mesh.userData.cup = c;
        mesh.userData.shooter = shooter;
        if (!mesh.userData.sinking) mesh.position.copy(toWorld(shooter, c.x, 0, cupZ(c.d)));
        const isCalled = flight ? flight.called === c.id && flight.seat === shooter : L.canThrow && L.called === c.id && g.turn?.seat === shooter;
        mesh.userData.ring.visible = Boolean(isCalled);
        if (isCalled) mesh.userData.ring.scale.setScalar(1 + 0.08 * Math.sin(performance.now() / 160));
        mesh.userData.body.material.emissive.set(isCalled ? "#1fb8d0" : "#000000");
        mesh.userData.body.material.emissiveIntensity = isCalled ? 0.55 + 0.25 * Math.sin(performance.now() / 160) : 0;
      }
    }

    function wobble(t) {
      const g = L.game;
      const p = g && g.me >= 0 ? g.pressure[g.me] : 0;
      return {
        aim: WOBBLE.aim * p * (Math.sin(t * 1.7) * 0.6 + Math.sin(t * 3.1 + 1) * 0.4),
        power: WOBBLE.power * p * (Math.sin(t * 2.3 + 2) * 0.6 + Math.sin(t * 4.1) * 0.4),
      };
    }

    function startFlight(last, fromServer) {
      const result = simulate({ swipe: last.swipe, wind: last.wind, shake: last.shake ?? { power: 0, aim: 0 }, cups: last.cups });
      const first = result.events[0];
      const g = L.game;
      flight = {
        seat: last.seat,
        path: result.path,
        events: result.events,
        cup: result.cup,
        cups: last.cups,
        called: last.called,
        n: last.n,
        // The flight's own clock, so it can slow down or wait.
        t: last.skip ?? 0,
        at: performance.now() / 1000,
        fired: new Set(),
        fromServer,
        last: fromServer ? last : null,
        bounceT: first?.type === "table" ? first.t : null,
        holdT: first ? first.t : result.duration,
        // Am I the one being shot at, with a chance to block?
        defending: fromServer && g && g.me >= 0 && last.pending === "block" && g.pending?.defender === g.me,
        knocked: new Set(),
        swat: null,
        sent: false,
      };
      if (!fromServer) flight.pos = null;
      if (fromServer) shownN = Math.max(shownN, last.n);
      if (!last.skip) whooshSound();
    }

    // The defender's answer: once, when they swat or the ball has gone by.
    function sendBlock(blocked) {
      if (!flight || !flight.defending || flight.sent) return;
      flight.sent = true;
      L.onBlock?.({ n: flight.n, blocked, knocked: [...flight.knocked] });
    }

    function startSwat() {
      const p = ball.position.clone();
      const side = Math.random() < 0.5 ? -1 : 1;
      flight.swat = { t0: performance.now() / 1000, p, v: new THREE.Vector3(side * 1.6, 1.4, (flight.seat === 0 ? -1 : 1) * 0.8) };
      bounceSound();
    }

    // Pick up a throw from the server that hasn't been shown yet.
    function checkServer() {
      const last = L.game?.last;
      if (!last || last.n <= shownN) return;
      if (flight && !flight.fromServer && flight.n === last.n) {
        // Our own throw: switch from the guess to the real flight mid-air.
        startFlight({ ...last, skip: flight.t }, true);
        return;
      }
      if (flight) return;
      startFlight(last, true);
    }

    function placeCamera(now) {
      const seat = viewSeat();
      const tall = camera.aspect < 0.8;
      const wide = wideView();
      // Leaning over your own cups, looking down the table at the far rack,
      // or standing back with your cups in front of you.
      // Leaning in, you see the table from where you're standing.
      const sx = wide ? 0 : (L.stand || 0) * STAND_MAX;
      const eye = wide ? toWorld(seat, 0, tall ? 0.85 : 0.8, -0.9) : toWorld(seat, sx, tall ? 0.76 : 0.72, -0.2);
      const look = wide ? toWorld(seat, 0, 0, tall ? 1.5 : 1.6) : toWorld(seat, sx * 0.4, 0, tall ? 1.85 : 2.0);
      L.cam ??= { eye: eye.clone(), look: look.clone() };
      const k = 1 - Math.exp(-(now - (L.camT ?? now)) * 4);
      L.camT = now;
      L.cam.eye.lerp(eye, k || 1);
      L.cam.look.lerp(look, k || 1);
      camera.position.copy(L.cam.eye);
      camera.lookAt(L.cam.look);
    }

    function frame() {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      const now = performance.now() / 1000;
      checkServer();
      syncCups();
      placeCamera(now);

      if (flight) {
        const dt = Math.min(0.1, now - flight.at);
        flight.at = now;
        // Keep up with the server's record of this throw (blocked or not).
        const cur = L.game?.last;
        if (flight.fromServer && cur?.n === flight.n) flight.last = cur;
        const waiting = !flight.defending && (!flight.fromServer || flight.last?.pending === "block");
        let rate = 1;
        if (flight.defending && flight.bounceT != null && flight.t >= flight.bounceT && !flight.sent) rate = SLOW;
        flight.t += dt * rate;
        // The thrower (and anyone watching) waits at the cups for the block.
        if (waiting && flight.t > flight.holdT) flight.t = flight.holdT;
        if (flight.fromServer && flight.last?.blocked && !flight.swat && !flight.defending && flight.t >= flight.holdT - 1e-6) startSwat();
        const t = flight.t;
        const path = flight.path;
        if (flight.swat) {
          const age = now - flight.swat.t0;
          const s = flight.swat;
          ball.visible = true;
          ball.position.set(s.p.x + s.v.x * age, s.p.y + s.v.y * age - 4.9 * age * age, s.p.z + s.v.z * age);
          if (age > 0.9) {
            const n = flight.n;
            const fromServer = flight.fromServer;
            flight = null;
            if (fromServer) L.onReplayDone?.(n);
          }
        } else {
          let i = 1;
          while (i < path.length && path[i][3] < t) i++;
          const a = path[Math.min(i - 1, path.length - 1)];
          const b = path[Math.min(i, path.length - 1)];
          const span = b[3] - a[3] || 1;
          const f = Math.min(1, Math.max(0, (t - a[3]) / span));
          ball.visible = true;
          ball.position.copy(toWorld(flight.seat, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f));
          if (import.meta.env.DEV) {
            // For the local test scripts: where the ball is on screen.
            const sp = ball.position.clone().project(camera);
            canvas.dataset.ball = `${((sp.x + 1) / 2).toFixed(3)},${((1 - sp.y) / 2).toFixed(3)}`;
          }
          for (const [k, e] of flight.events.entries()) {
            if (e.t <= t && !flight.fired.has(k)) {
              flight.fired.add(k);
              if (e.type === "rim" || e.type === "wall") rimSound();
              if (e.type === "table") bounceSound();
              if (e.type === "in" && flight.fromServer) {
                plopSound();
                const c = flight.cups.find((cc) => cc.id === e.cup);
                if (c) {
                  splash.position.copy(toWorld(flight.seat, c.x, CUP.height + 0.01, cupZ(c.d)));
                  splash.userData.t0 = now;
                }
                // The cup only comes off if the shot counts (the server's
                // racks say so once the flight is over).
              }
            }
          }
          const end = path[path.length - 1][3];
          if (flight.defending && !flight.sent && t > end) sendBlock(false);
          if (t > end + 0.65) {
            if (flight.fromServer) {
              const n = flight.n;
              flight = null;
              L.onReplayDone?.(n);
            } else if (t > end + 6) {
              // The server never answered: give up on the guess.
              flight = null;
            }
          }
        }
      } else if (L.canThrow && L.game) {
        // The ball sits in your hand, a little shaky under pressure.
        const seat = L.game.me;
        const w = wobble(now);
        let x = RELEASE.x + (L.stand || 0) * STAND_MAX + w.aim * 0.06;
        let y = RELEASE.y + w.power * 0.12;
        if (drag) {
          x += drag.ballX;
          y += drag.ballY;
        }
        ball.visible = true;
        ball.position.copy(toWorld(seat, x, y, RELEASE.z));
      } else {
        ball.visible = false;
      }

      // Made cups sink into the table and vanish.
      for (const [key, mesh] of cupMeshes) {
        if (mesh.userData.sinking) {
          const left = mesh.userData.sinking - now;
          if (left < 0) {
            mesh.position.y -= 0.004;
            mesh.scale.setScalar(Math.max(0.01, mesh.scale.x * 0.9));
            if (mesh.scale.x < 0.05) {
              scene.remove(mesh);
              cupMeshes.delete(key);
            }
          }
        }
      }
      if (splash.userData.t0) {
        const age = now - splash.userData.t0;
        splash.material.opacity = Math.max(0, 0.9 - age * 1.5);
        splash.scale.setScalar(1 + age * 5);
        if (age > 0.7) splash.userData.t0 = 0;
      }

      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(frame);

    // Swipes and taps.
    // The cup under a tap: one you're shooting at, or (mine) one of yours.
    function cupAt(ev, mine = false) {
      const g = L.game;
      if (!g || g.me < 0) return null;
      const rect = canvas.getBoundingClientRect();
      pointer.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const shooter = mine ? 1 - g.me : g.me;
      const targets = [...cupMeshes.values()].filter((m) => m.userData.shooter === shooter && !m.userData.sinking);
      const hit = raycaster.intersectObjects(targets, true)[0];
      if (!hit) return null;
      let o = hit.object;
      while (o && !o.userData.cup) o = o.parent;
      return o?.userData.cup?.id ?? null;
    }

    // Swat at the ball flying at your cups. Hit the ball (a generous
    // circle around it on screen) and it's blocked; hit one of your cups
    // and it's knocked over.
    function defend(ev) {
      if (flight.sent || flight.swat) return;
      const bounced = flight.bounceT == null || flight.t >= flight.bounceT;
      const rect = canvas.getBoundingClientRect();
      const sp = ball.position.clone().project(camera);
      const bx = rect.left + ((sp.x + 1) / 2) * rect.width;
      const by = rect.top + ((1 - sp.y) / 2) * rect.height;
      const reached = flight.events.some((e) => e.type !== "table" && e.t <= flight.t);
      if (bounced && !reached && Math.hypot(ev.clientX - bx, ev.clientY - by) <= SWAT_PX) {
        startSwat();
        sendBlock(true);
        return;
      }
      const id = cupAt(ev, true);
      if (id != null && !flight.knocked.has(id)) {
        flight.knocked.add(id);
        rimSound();
      }
    }

    function down(ev) {
      if (flight?.defending) {
        defend(ev);
        return;
      }
      if (L.picking && !flight) {
        const id = cupAt(ev, true);
        if (id != null) L.onPick?.(id);
        return;
      }
      if (!L.canThrow || flight) return;
      canvas.setPointerCapture?.(ev.pointerId);
      drag = { id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, pts: [[ev.clientX, ev.clientY, performance.now()]], ballX: 0, ballY: 0 };
    }
    function move(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      drag.pts.push([ev.clientX, ev.clientY, performance.now()]);
      const h = canvas.clientHeight;
      drag.ballX = ((ev.clientX - drag.x0) / h) * 0.35;
      drag.ballY = (-(ev.clientY - drag.y0) / h) * 0.25;
    }
    function up(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      const dx = ev.clientX - d.x0;
      const dy = d.y0 - ev.clientY; // up is positive
      const h = canvas.clientHeight;
      if (Math.hypot(dx, dy) < 12) {
        const id = cupAt(ev);
        if (id != null) L.onCall?.(L.called === id ? null : id);
        return;
      }
      if (dy < h * 0.06) return; // not a throw: too short or downward
      // How far up you swiped is the power, the line from start to end is
      // the aim, and how far the middle of the swipe bowed out is the curve.
      const power = Math.min(1, Math.max(0, dy / (h * 0.72)));
      const aim = Math.max(-1, Math.min(1, dx / dy / 0.8));
      let bow = 0;
      const len = Math.hypot(dx, dy);
      for (const [px, py] of d.pts) {
        const off = ((px - d.x0) * dy - (d.y0 - py) * dx) / len; // + = bowed right
        if (Math.abs(off) > Math.abs(bow)) bow = off;
      }
      const curve = Math.max(-1, Math.min(1, bow / (len * 0.25)));
      const w = wobble(performance.now() / 1000);
      const swipe = {
        power: Math.round(Math.min(1, Math.max(0, power + w.power)) * 1000) / 1000,
        aim: Math.round(Math.max(-1, Math.min(1, aim + w.aim)) * 1000) / 1000,
        // A bow to the right means the ball was swung around from the left,
        // so it bends back left: like a real flick with spin.
        curve: Math.abs(curve) < 0.15 ? 0 : Math.round(-curve * 1000) / 1000,
        stand: L.stand || 0,
        bounce: Boolean(L.bounce),
      };
      const g = L.game;
      const seat = g.me;
      const n = g.turn.n;
      // Show a guess straight away; the server's real flight takes over.
      startFlight({ seat, swipe, wind: g.turn.wind, shake: null, cups: g.racks[1 - seat], called: L.called, n }, false);
      Promise.resolve(L.onThrow?.(swipe, n)).then((after) => {
        if (!after && flight && !flight.fromServer) flight = null;
      });
    }
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", () => (drag = null));

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      renderer.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        if (o.material) [].concat(o.material).forEach((m) => m.dispose?.());
      });
    };
  }, []);

  return (
    <div className="cf-table" ref={wrapRef}>
      <canvas ref={canvasRef} className="cf-canvas" />
    </div>
  );
}
