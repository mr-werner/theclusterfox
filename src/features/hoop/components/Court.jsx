import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";

import { BALL, BOARD, CAGE, RELEASE, RIM, simulate } from "../model/physics.js";
import { MIN_GAP } from "../model/game.js";
import { boardSound, bounceSound, rimSound, swishSound } from "./sound.js";

// The arcade lane in 3D, drawn with three.js from simple shapes (no model
// files to download). You stand at the foot of the lane; the hoop hangs at
// the far end under a lit marquee. Put a finger on the screen and swipe up
// to shoot: how far you swipe is how hard you shoot, the swipe's direction
// is your aim. Several balls can be in the air at once.
//
// Props:
//   canShoot     whether a swipe shoots now
//   onShot(swipe) → { pts } or null; called the moment the ball leaves
//   onBasket(pts) when a ball drops through the net
//   marquee      text for the sign over the hoop

// Physics has +x on the shooter's right; a camera looking down +z sees
// world +x on its left, so x flips on the way in.
const W = (x, y, z) => new THREE.Vector3(-x, y, z);
const ROLL_BACK = 0.9; // seconds for a ball to roll back down the lane

function ballTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#ff8a3a");
  grad.addColorStop(0.5, "#f06a1c");
  grad.addColorStop(1, "#d4560f");
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  // Pebbled leather.
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    g.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = "#1a0c06";
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(0, 128);
  g.lineTo(512, 128);
  for (const x of [128, 384]) {
    g.moveTo(x, 0);
    g.lineTo(x, 256);
  }
  g.stroke();
  // The two curved seams.
  for (const cx of [0, 256, 512]) {
    g.beginPath();
    g.ellipse(cx, 128, 70, 128, 0, 0, Math.PI * 2);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function floorTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#1b1530";
  g.fillRect(0, 0, 256, 512);
  // Grooves running down the ramp.
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = "rgba(255,255,255,0.05)";
    g.fillRect(x, 0, 3, 512);
  }
  // A lane stripe and a fox-orange arrow pointing at the hoop.
  g.fillStyle = "rgba(143,107,255,0.35)";
  g.fillRect(0, 0, 10, 512);
  g.fillRect(246, 0, 10, 512);
  g.fillStyle = "rgba(255,122,46,0.55)";
  g.beginPath();
  g.moveTo(128, 120);
  g.lineTo(178, 200);
  g.lineTo(146, 200);
  g.lineTo(146, 300);
  g.lineTo(110, 300);
  g.lineTo(110, 200);
  g.lineTo(78, 200);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function signTexture(text) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#120d22";
  g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = "#8f6bff";
  g.lineWidth = 14;
  g.strokeRect(14, 14, 996, 228);
  g.font = "900 150px 'Bungee', 'Arial Black', system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.shadowColor = "#ff7a2e";
  g.shadowBlur = 30;
  g.fillStyle = "#ffb27a";
  g.fillText(text, 512, 136);
  g.shadowBlur = 0;
  g.fillStyle = "#fff4e8";
  g.fillText(text, 512, 136);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function boardTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 372;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(235,240,255,0.92)";
  g.fillRect(0, 0, 512, 372);
  g.strokeStyle = "#ff7a2e";
  g.lineWidth = 16;
  g.strokeRect(8, 8, 496, 356);
  // The shooter's square over the rim.
  g.lineWidth = 12;
  g.strokeRect(170, 170, 172, 132);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function netGeometry(stretch = 1) {
  // Strands from the rim down to a narrower ring, criss-crossed.
  const pts = [];
  const strands = 14;
  const rows = 5;
  const depth = 0.34 * stretch;
  const ring = (row, i) => {
    const t = row / rows;
    const r = RIM.r * (1 - 0.42 * t);
    const a = (i / strands) * Math.PI * 2 + (row % 2) * (Math.PI / strands);
    return new THREE.Vector3(Math.cos(a) * r, -t * depth, Math.sin(a) * r);
  };
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < strands; i++) {
      pts.push(ring(row, i), ring(row + 1, i));
      pts.push(ring(row, i + 1), ring(row + 1, i));
    }
  return new THREE.BufferGeometry().setFromPoints(pts);
}

function makeScene(canvas, marquee) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0c0918");
  scene.fog = new THREE.Fog("#0c0918", 6, 14);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 40);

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

  // The lane floor, sloping gently back down toward you like a ramp.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(CAGE.half * 2, CAGE.back + 0.6), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (CAGE.back + 0.6) / 2 - 0.4);
  floor.receiveShadow = true;
  scene.add(floor);
  // The room around the cabinet.
  const room = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: "#151027", roughness: 1 }));
  room.rotation.x = -Math.PI / 2;
  room.position.set(0, -0.01, 2);
  scene.add(room);

  // The back wall, padded, behind the board.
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
    // Posts and the net panel.
    const netPts = [];
    const z0 = 0.6;
    const z1 = CAGE.back;
    for (let z = z0; z <= z1 + 1e-6; z += 0.12) netPts.push(new THREE.Vector3(0, 0.9, z), new THREE.Vector3(0, 3.4, z));
    for (let y = 0.9; y <= 3.4 + 1e-6; y += 0.12) netPts.push(new THREE.Vector3(0, y, z0), new THREE.Vector3(0, y, z1));
    const net = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(netPts),
      new THREE.LineBasicMaterial({ color: "#8f7bd8", transparent: true, opacity: 0.18 }),
    );
    net.position.x = side * CAGE.half;
    scene.add(net);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 3.4, 8), sideMat);
    post.position.set(side * CAGE.half, 1.7, z0);
    scene.add(post);
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.5, 8), neonOrange);
    upright.position.set(side * (CAGE.half - 0.02), 2.15, CAGE.back - 0.02);
    scene.add(upright);
  }

  // The marquee sign over the hoop.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: signTexture(marquee) }));
  sign.position.set(0, 3.15, CAGE.back - 0.01);
  sign.rotation.x = 0.12;
  scene.add(sign);

  // The backboard, the rim and its bracket.
  const boardH = BOARD.top - BOARD.bottom;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(BOARD.width, boardH, 0.03),
    [
      new THREE.MeshStandardMaterial({ color: "#c9cbe0" }),
      new THREE.MeshStandardMaterial({ color: "#c9cbe0" }),
      new THREE.MeshStandardMaterial({ color: "#c9cbe0" }),
      new THREE.MeshStandardMaterial({ color: "#c9cbe0" }),
      new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.25, metalness: 0.1 }),
      new THREE.MeshStandardMaterial({ color: "#2a2340" }),
    ],
  );
  board.rotation.y = Math.PI; // the textured face toward the shooter
  board.position.set(0, (BOARD.top + BOARD.bottom) / 2, BOARD.z + 0.015);
  board.receiveShadow = true;
  scene.add(board);

  const hoop = new THREE.Group();
  hoop.position.set(0, RIM.y, RIM.z);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM.r, RIM.tube, 10, 48), new THREE.MeshStandardMaterial({ color: "#ff5a12", roughness: 0.35, metalness: 0.5, emissive: "#5a1a00" }));
  rim.rotation.x = Math.PI / 2;
  hoop.add(rim);
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, BOARD.z - RIM.z - RIM.r), new THREE.MeshStandardMaterial({ color: "#ff5a12", metalness: 0.5, roughness: 0.4 }));
  bracket.position.set(0, -0.01, RIM.r + (BOARD.z - RIM.z - RIM.r) / 2);
  hoop.add(bracket);
  const net = new THREE.LineSegments(netGeometry(), new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85 }));
  hoop.add(net);
  scene.add(hoop);

  const ballGeo = new THREE.SphereGeometry(BALL.r, 32, 20);
  const ballMat = new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.7 });
  const makeBall = () => {
    const m = new THREE.Mesh(ballGeo, ballMat);
    m.castShadow = true;
    m.visible = false;
    scene.add(m);
    return m;
  };

  return { renderer, scene, camera, hoop, net, makeBall };
}

export default function Court({ canShoot, onShot, onBasket, marquee = "HOOPFOX" }) {
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const live = useRef({});
  useLayoutEffect(() => {
    Object.assign(live.current, { canShoot, onShot, onBasket });
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const { renderer, scene, camera, hoop, net, makeBall } = makeScene(canvas, marquee);
    const L = live.current;
    const hand = makeBall();
    const pool = [];
    const flights = [];
    let lastShot = -10;
    let drag = null;
    let raf = 0;
    let disposed = false;
    let swishAt = -10;
    let rimAt = -10;

    function resize() {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Tall phones need a wider view to fit the hoop and your hands.
      camera.fov = w / h < 0.7 ? 66 : w / h < 1.1 ? 58 : 46;
      camera.updateProjectionMatrix();
      const tall = w / h < 1.1;
      camera.position.copy(W(0, tall ? 1.55 : 1.6, tall ? -0.75 : -0.85));
      camera.lookAt(W(0, tall ? 1.72 : 1.8, RIM.z));
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const ballFrom = () => pool.pop() ?? makeBall();

    function launch(swipe, info) {
      const result = simulate(swipe);
      const mesh = ballFrom();
      mesh.visible = true;
      flights.push({ mesh, result, start: performance.now() / 1000, fired: new Set(), pts: info?.pts ?? 0, spin: 7 + swipe.power * 6 });
    }

    function frame() {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      const now = performance.now() / 1000;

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
          // Roll back down the lane toward you, then into the return.
          const u = Math.min(1, (t - end[3]) / ROLL_BACK);
          const e = u * u * (3 - 2 * u);
          f.mesh.position.copy(W(end[0] * (1 - e), BALL.r, end[2] + (0.55 - end[2]) * e));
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
        for (const [n, ev] of f.result.events.entries()) {
          if (ev.t <= t && !f.fired.has(n)) {
            f.fired.add(n);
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
      hoop.position.y = RIM.y + (rs < 0.4 ? 0.008 * Math.sin(rs * 70) * (1 - rs / 0.4) : 0);

      // The next ball, in your hands.
      if (L.canShoot && now - lastShot > MIN_GAP + 0.05) {
        hand.visible = true;
        let x = RELEASE.x;
        let y = RELEASE.y - 0.18;
        if (drag) {
          x += drag.ballX;
          y += drag.ballY;
        }
        hand.position.copy(W(x, y, RELEASE.z + 0.15));
      } else {
        hand.visible = false;
      }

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
      if (now - lastShot < MIN_GAP + 0.05) return;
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
        if (o.material) [].concat(o.material).forEach((m) => {
          m.map?.dispose?.();
          m.dispose?.();
        });
      });
    };
  }, [marquee]);

  return (
    <div className="hf-court" ref={wrapRef}>
      <canvas ref={canvasRef} className="hf-canvas" />
    </div>
  );
}
