// The 3D push-up: BodyFox's anatomy, posed by pushupRig, with each muscle
// turning red as it works. Plain three.js, kept out of React.
//
// The muscle model is shared with BodyFox (public/anatomy), so there is
// nothing new to download once someone has opened either app.

import * as THREE from "three";
import { TrackballControls } from "three/addons/controls/TrackballControls.js";

import { fetchLayer } from "../../body/viewer/loadLayer";
import { RIGS_3D } from "./rigs";
import { efforts, muscleForPart, repFor } from "../data/activation";
import { FLOOR_MARK_GAP } from "../model/bodyPoses";
import { MAX_SLOTS, muscleMaterial, shade } from "./material";

// The look of the stage. A theme passed in can change any of these, and
// how each muscle's effort turns into the number the shader colours by.
const DEFAULT_THEME = {
  hemi: [0xfff4ee, 0x2a0d0a, 1.25],
  rim: [0xff3b2a, 1.6],
  floor: ["rgba(255,40,30,0.32)", "rgba(140,10,10,0.14)", "rgba(255,255,255,0.05)"],
  mark: 0xff4a36,
  prop: 0x2b2524,
  material: undefined,
  efforts: null, // (movement, rep) => { id: level }, default activation.js
  slotValue: null, // (muscle, level) => shader value, default the level
};

// Where the camera starts, from the body's centre: front-left and a little above.
const START_VIEW = new THREE.Vector3(1.8, 0.44, 0.68);

export default class MuscleStage {
  constructor(container, { movement, lite = false, baseUrl = "/anatomy", onFrame, onStatus, theme }) {
    this.container = container;
    this.theme = { ...DEFAULT_THEME, ...theme };
    this.movement = movement;
    this.lite = lite;
    this.baseUrl = baseUrl;
    this.onFrame = onFrame;
    this.onStatus = onStatus;
    this.playing = true;
    this.speed = 1;
    this.clock = 0;
    this.last = null;
    this.frame = null;
    this.visible = true;
    this.manualDepth = null;
    this.abort = new AbortController();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.75 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;
    this.rig = RIGS_3D[movement.rig](movement.rigOptions);
    const focus = new THREE.Vector3(...(this.rig.focus?.toArray?.() ?? [0, 0.28, 0.82]));
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
    camera.position.copy(START_VIEW).add(focus);
    this.camera = camera;

    scene.add(new THREE.HemisphereLight(...this.theme.hemi));
    const key = new THREE.DirectionalLight(0xffffff, 2.1);
    key.position.set(2, 3, 2.5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(...this.theme.rim);
    rim.position.set(-2.5, 1.2, -1.5);
    scene.add(rim);
    // A soft light from below, so the body isn't a silhouette when you turn it over.
    const under = new THREE.DirectionalLight(0xffffff, 0.7);
    under.position.set(0.5, -3, 1);
    scene.add(under);

    // Floor: a soft red pool of light under the body.
    const floorTex = this.floorTexture();
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(1.25, 64),
      new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.001, focus.z - 0.22);
    scene.add(floor);

    // Benches and steps the movement uses: plain dark blocks.
    this.props = (this.rig.props ?? []).map(p => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(...p.size),
        new THREE.MeshStandardMaterial({ color: this.theme.prop, roughness: 0.85, metalness: 0 }),
      );
      box.position.set(...p.center);
      // A sloping pad turns in the side-on plane, the same way the trunk leans.
      box.rotation.x = p.tilt ?? 0;
      scene.add(box);
      return box;
    });

    // A move that walks: marks across the floor slide back under the feet
    // while the view keeps up with the person.
    this.floorMarks = [];
    if (this.rig.walks) {
      for (let k = 0; k < 6; k++) {
        const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.022), new THREE.MeshBasicMaterial({ color: this.theme.mark, transparent: true, opacity: 0.35, depthWrite: false }));
        mark.rotation.x = -Math.PI / 2;
        mark.position.y = 0.001;
        scene.add(mark);
        this.floorMarks.push(mark);
      }
    }

    // Weights that move with the body (a barbell, dumbbells, a kettlebell).
    this.gear = (this.rig.gearKinds ?? []).map(kind => {
      const mesh = gearMesh(kind);
      scene.add(mesh);
      return mesh;
    });

    // Trackball, not orbit: you can turn the body any way at all, over the
    // top and underneath as well as round the sides. "Reset view" puts it
    // back upright.
    const controls = new TrackballControls(camera, renderer.domElement);
    controls.target.copy(focus);
    controls.rotateSpeed = 3;
    controls.zoomSpeed = 1;
    controls.noPan = true;
    controls.dynamicDampingFactor = 0.15;
    controls.minDistance = 1.2;
    controls.maxDistance = 5;
    controls.keys = []; // no A/S/D shortcuts: they'd fire while typing elsewhere
    // Trackball only moves the camera inside update(), so keep drawing while
    // a finger or mouse is down. "change" keeps it going while it glides.
    controls.addEventListener("change", () => this.requestRender());
    controls.addEventListener("start", () => {
      this.userMoved = true;
      this.dragging = true;
      this.requestRender();
    });
    controls.addEventListener("end", () => {
      this.dragging = false;
      this.requestRender();
    });
    this.controls = controls;

    this.uniforms = { efforts: { value: new Float32Array(MAX_SLOTS) } };
    this.material = muscleMaterial(this.uniforms, this.theme.material);

    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(container);
    this.io = new IntersectionObserver(entries => {
      this.visible = entries.some(e => e.isIntersecting);
      if (this.visible) this.requestRender();
    });
    this.io.observe(container);
    this.resize();
    this.load();
  }

  floorTexture() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(128, 128, 4, 128, 128, 128);
    const [inner, outer, grid] = this.theme.floor;
    grad.addColorStop(0, inner);
    grad.addColorStop(0.55, outer);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = grid;
    for (let i = 0; i <= 256; i += 16) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, 256);
      g.moveTo(0, i);
      g.lineTo(256, i);
      g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  async load() {
    this.onStatus?.("loading");
    try {
      const { signal } = this.abort;
      const suffix = this.lite ? "-lite" : "";
      const [index, muscles, skeleton] = await Promise.all([
        fetch(`${this.baseUrl}/index.json`, { signal }).then(r => {
          if (!r.ok) throw new Error(`index.json ${r.status}`);
          return r.json();
        }),
        fetchLayer(`${this.baseUrl}/muscles${suffix}.bin`, { signal }),
        fetchLayer(`${this.baseUrl}/skeleton-lite.bin`, { signal }),
      ]);
      if (this.disposed) return;
      const partsOf = layer => index.parts.filter(p => p.layer === layer);
      this.layers = [this.build(muscles, partsOf("muscles"), true), this.build(skeleton, partsOf("skeleton"), false)];
      this.applyFrame();
      this.onStatus?.("ready");
      this.requestRender();
    } catch (err) {
      if (err.name === "AbortError" || this.disposed) return;
      console.error(err);
      this.onStatus?.("error");
    }
  }

  // One layer (muscles or bones) as a mesh that can be posed every frame.
  build(layer, parts, isMuscle) {
    const { positions, partIndex, index } = layer;
    const n = positions.length / 3;
    const slotOfMuscle = new Map(this.movement.muscles.map((m, i) => [m.id, i + 1]));
    const partSlot = parts.map(p => (isMuscle ? slotOfMuscle.get(muscleForPart(this.movement, p.name)?.id) ?? 0 : 0));
    const partTone = parts.map(p => {
      const name = p.name.toLowerCase();
      if (!isMuscle) return /cartilage|disk|meniscus/.test(name) ? [0.5, 0.52, 0.55] : [0.6, 0.56, 0.5];
      const tendon = /tendon|aponeurosis|fascia|iliotibial|linea alba|raphe|retinaculum/.test(name);
      const k = shade(p.id);
      return tendon ? [0.93, 0.9, 0.85] : [0.8 * k, 0.775 * k, 0.76 * k];
    });

    const slot = new Float32Array(n);
    const color = new Float32Array(n * 3);
    for (let v = 0; v < n; v++) {
      const part = partIndex[v];
      slot[v] = partSlot[part] ?? 0;
      const tone = partTone[part] ?? [0.8, 0.78, 0.76];
      color[v * 3] = tone[0];
      color[v * 3 + 1] = tone[1];
      color[v * 3 + 2] = tone[2];
    }

    const restGeo = new THREE.BufferGeometry();
    restGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    restGeo.setIndex(new THREE.BufferAttribute(index, 1));
    restGeo.computeVertexNormals();
    const restNormals = restGeo.getAttribute("normal").array;
    restGeo.dispose();

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const normAttr = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", posAttr);
    geo.setAttribute("normal", normAttr);
    geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
    geo.setAttribute("slot", new THREE.BufferAttribute(slot, 1));
    geo.setIndex(new THREE.BufferAttribute(index, 1));

    const mesh = new THREE.Mesh(geo, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return { rest: positions, restNormals, binding: this.rig.bind(positions, partIndex, parts), posAttr, normAttr, geo };
  }

  /** Pose and colour the body for the current moment of the rep. */
  applyFrame() {
    if (!this.layers) return;
    const rep = this.manualDepth != null
      ? { depth: this.manualDepth, pressing: false, label: "Paused" }
      : repFor(this.movement, this.clock);
    const posed = this.rig.pose(rep.depth, rep);
    for (const l of this.layers) {
      this.rig.skin(l.rest, l.restNormals, l.binding, posed, l.posAttr.array, l.normAttr.array);
      l.posAttr.needsUpdate = true;
      l.normAttr.needsUpdate = true;
    }
    if (this.floorMarks.length && posed.flat?.travel != null) {
      const gap = FLOOR_MARK_GAP;
      const first = -3 * gap - (((posed.flat.travel % gap) + gap) % gap);
      this.floorMarks.forEach((m, k) => {
        m.position.z = this.rig.focus.z + first + k * gap;
      });
    }
    (posed.gear ?? []).forEach((g, i) => {
      const mesh = this.gear[i];
      if (!mesh) return;
      if (g.levers) {
        g.levers.forEach((l, k) => placeLever(mesh.children[k], l));
      } else if (g.kind === "roller") {
        placeRoller(mesh, g);
      } else if (g.points) {
        placeBand(mesh, g.points);
      } else if (g.positions) {
        mesh.children.forEach((c, k) => {
          c.position.copy(g.positions[k]);
          if (g.quaternions) c.quaternion.copy(g.quaternions[k]);
        });
      } else if (g.kind === "cable" || g.kind === "bandline" || g.kind === "towel") {
        const [line, handle] = mesh.children;
        line.position.copy(g.position);
        line.quaternion.copy(g.quaternion);
        line.scale.set(1, g.length, 1);
        handle.position.copy(g.handle);
      } else {
        mesh.position.copy(g.position);
        mesh.quaternion.copy(g.quaternion);
      }
    });
    const e = (this.theme.efforts ?? efforts)(this.movement, rep);
    const arr = this.uniforms.efforts.value;
    this.movement.muscles.forEach((m, i) => {
      arr[i] = this.theme.slotValue ? this.theme.slotValue(m, e[m.id]) : e[m.id];
    });
    this.onFrame?.(rep, e);
  }

  setPlaying(playing) {
    this.playing = playing;
    this.last = null;
    this.requestRender();
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  /** Jump to a point in the rep (0 to 1 of the cycle) and hold there. */
  seek(fraction) {
    this.clock = fraction * this.movement.cycleMs;
    this.applyFrame();
    this.requestRender();
  }

  requestRender() {
    if (this.frame == null && !this.disposed) this.frame = requestAnimationFrame(this.tick);
  }

  tick(now) {
    this.frame = null;
    if (this.disposed) return;
    // A hold is posed once, when it loads; nothing moves after that.
    const moving = this.playing && this.visible && this.layers && this.movement.hold == null;
    if (moving) {
      if (this.last != null) this.clock += (now - this.last) * this.speed;
      this.last = now;
      this.applyFrame();
    } else {
      this.last = null;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    if (moving || this.dragging) this.requestRender();
  }

  resize() {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = 30;
    // Step back on narrower screens so the whole body (about 1.8 m long) fits,
    // until someone moves the camera themselves.
    if (!this.userMoved) this.placeCamera(this.camera.position.clone().sub(this.controls.target));
    this.camera.updateProjectionMatrix();
    this.controls.handleResize();
    this.requestRender();
  }

  placeCamera(direction) {
    const w = this.container.clientWidth || 1;
    const h = this.container.clientHeight || 1;
    // A taller pose (hands on a bench, hips up) needs a little more room.
    const tall = Math.max(1, 0.6 + 0.6 * (this.rig.height ?? 0.64));
    // Standing: fit the height. Lying: fit the length (about 1.8 m).
    const dist = this.rig.upright
      ? ((this.rig.height + 0.35) / (2 * Math.tan(Math.PI / 12))) * Math.max(1, 0.75 / (w / h))
      : 2.45 * tall * Math.max(1, 1.75 / (w / h));
    this.camera.position.copy(this.controls.target).add(direction.normalize().multiplyScalar(Math.min(dist, 4.8)));
  }

  /** Back to the starting view: upright, from the front and a little above. */
  resetView() {
    this.userMoved = false;
    this.camera.up.set(0, 1, 0);
    this.placeCamera(START_VIEW.clone());
    this.camera.lookAt(this.controls.target);
    this.requestRender();
  }

  dispose() {
    this.disposed = true;
    this.abort.abort();
    if (this.frame != null) cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.io.disconnect();
    this.controls.dispose();
    this.layers?.forEach(l => l.geo.dispose());
    this.props.forEach(b => {
      b.geometry.dispose();
      b.material.dispose();
    });
    this.floorMarks.forEach(m => {
      m.geometry.dispose();
      m.material.dispose();
    });
    this.gear.forEach(g => g.traverse(o => {
      o.geometry?.dispose();
      o.material?.dispose();
    }));
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

// Plain dark metal shapes for the weights. A barbell and a dumbbell lie
// along x (across the body); "dumbbells" is a pair, one in each hand.
function gearMesh(kind) {
  const metal = () => new THREE.MeshStandardMaterial({ color: 0x3a3534, roughness: 0.5, metalness: 0.6 });
  const plate = () => new THREE.MeshStandardMaterial({ color: 0x1f1b1b, roughness: 0.7, metalness: 0.2 });
  const along = (geo, x = 0) => {
    const m = new THREE.Mesh(geo, metal());
    m.rotation.z = Math.PI / 2;
    m.position.x = x;
    return m;
  };
  const dumbbell = () => {
    const g = new THREE.Group();
    g.add(along(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 12)));
    for (const x of [-0.095, 0.095]) {
      const head = along(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), x);
      head.material = plate();
      g.add(head);
    }
    return g;
  };
  const group = new THREE.Group();
  if (kind === "barbell") {
    group.add(along(new THREE.CylinderGeometry(0.014, 0.014, 2.0, 12)));
    for (const x of [-0.8, 0.8]) {
      const p = along(new THREE.CylinderGeometry(0.225, 0.225, 0.06, 32), x);
      p.material = plate();
      group.add(p);
    }
  } else if (kind === "dumbbell") {
    group.add(dumbbell());
  } else if (kind === "dumbbells") {
    group.add(dumbbell(), dumbbell());
  } else if (kind === "bar") {
    // A pulldown bar: thin and a little wider than the shoulders.
    group.add(along(new THREE.CylinderGeometry(0.013, 0.013, 1.25, 12)));
  } else if (kind === "curlbar") {
    // A short straight bar on a cable.
    group.add(along(new THREE.CylinderGeometry(0.013, 0.013, 0.5, 12)));
  } else if (kind === "bandline") {
    // A stretched band: a flat yellow strip, nothing at the hand but the fist.
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 8), new THREE.MeshStandardMaterial({ color: 0xe0a21b, roughness: 0.6, metalness: 0 }));
    const end = new THREE.Object3D();
    group.add(line, end);
  } else if (kind === "towel") {
    // A rolled towel: a thick, soft, pale strip from the foot to the fist.
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 10), new THREE.MeshStandardMaterial({ color: 0xd9d2c8, roughness: 0.95, metalness: 0 }));
    const end = new THREE.Object3D();
    group.add(line, end);
  } else if (kind === "cable") {
    // A cable or band (unit length, stretched each frame) and its handle.
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 8), metal());
    group.add(line, along(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 12)));
  } else if (kind === "lever") {
    // A machine's two levers, each an arm with a handle on its end.
    for (let k = 0; k < 2; k++) {
      const lever = new THREE.Group();
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 12), metal());
      arm.name = "arm";
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 12), plate());
      handle.name = "handle";
      lever.add(arm, handle);
      group.add(lever);
    }
  } else if (kind === "roller") {
    // A leg machine's padded roller (unit wide, stretched to fit) on two arms.
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 20), new THREE.MeshStandardMaterial({ color: 0x24201f, roughness: 0.85, metalness: 0.05 }));
    pad.rotation.z = Math.PI / 2;
    const roller = new THREE.Group();
    roller.add(pad);
    group.add(roller);
    for (let k = 0; k < 2; k++) group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 12), metal()));
  } else if (kind === "sled") {
    // A leg press sled's plate: wide and flat, tipped to meet the soles.
    group.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.05), plate()));
  } else if (kind === "band") {
    // Rebuilt each frame to follow the hands (see placeBand).
    const band = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xe0a21b, roughness: 0.6, metalness: 0 }));
    group.add(band);
  } else if (kind === "kettlebell") {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), plate());
    bell.position.y = -0.06;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 8, 20), metal());
    handle.position.y = 0.02;
    group.add(bell, handle);
  }
  return group;
}

const UP = new THREE.Vector3(0, 1, 0);

// A lever from its pivot to the handle in the fist.
function placeLever(lever, { from, to, handle }) {
  const arm = lever.getObjectByName("arm");
  const grip = lever.getObjectByName("handle");
  // The arm stops at the handle's outer end, beside the hand.
  const end = to.clone().addScaledVector(handle.clone().multiplyScalar(Math.sign(handle.x * to.x) || 1), 0.075);
  const span = end.clone().sub(from);
  arm.position.copy(from).addScaledVector(span, 0.5);
  arm.scale.set(1, span.length(), 1);
  arm.quaternion.setFromUnitVectors(UP, span.normalize());
  grip.position.copy(to);
  grip.quaternion.setFromUnitVectors(UP, handle.clone().normalize());
}

// The roller across the legs and its two arms down from the pivot.
function placeRoller(group, { position, arms, width }) {
  const [roller, ...sides] = group.children;
  roller.position.copy(position);
  roller.scale.set(width, 1, 1);
  arms.forEach(({ from, to }, k) => {
    const span = to.clone().sub(from);
    sides[k].position.copy(from).addScaledVector(span, 0.5);
    sides[k].scale.set(1, span.length(), 1);
    sides[k].quaternion.setFromUnitVectors(UP, span.normalize());
  });
}

// A flat band through the points, as a thin tube.
function placeBand(group, points) {
  const mesh = group.children[0];
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  mesh.geometry.dispose();
  mesh.geometry = new THREE.TubeGeometry(curve, 48, 0.009, 6, false);
}
