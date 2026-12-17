import * as THREE from "three";

// Textures drawn on the fly on a canvas, so nothing has to download.

function canvasTexture(w, h, draw, { repeat = true } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 4;
  return tex;
}

/** Putting-green carpet: a base colour with fine speckle and faint mowing stripes. */
export function carpetTexture(base = "#2e9e4a", stripes = true) {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    if (stripes) {
      g.fillStyle = "rgba(255,255,255,0.045)";
      g.fillRect(0, 0, w, h / 2);
    }
    for (let i = 0; i < 9000; i++) {
      const v = Math.random();
      g.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.05 * Math.random()})` : `rgba(0,0,0,${0.09 * Math.random()})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4);
    }
  });
}

/** Grass for the park around the course. */
export function grassTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = "#4f8f3a";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 14000; i++) {
      const v = Math.random();
      g.fillStyle = v > 0.5 ? `rgba(190,230,120,${0.12 * Math.random()})` : `rgba(20,60,10,${0.18 * Math.random()})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1, 2.5);
    }
  });
}

export function sandTexture() {
  return canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = "#e8d29a";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = Math.random() > 0.5 ? "rgba(255,255,255,0.18)" : "rgba(120,90,30,0.16)";
      g.fillRect(Math.random() * w, Math.random() * h, 1, 1);
    }
  });
}

export function iceTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#b9ecff");
    grad.addColorStop(1, "#7fcbf2");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,0.5)";
    g.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      g.beginPath();
      let x = Math.random() * w;
      let y = Math.random() * h;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (Math.random() - 0.5) * 60;
        y += (Math.random() - 0.5) * 60;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
}

/** Chevrons for a conveyor belt or a launch pad. They scroll along the belt. */
export function chevronTexture(color = "#ffd23f", back = "#232a44") {
  return canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = back;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = color;
    g.lineWidth = 14;
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const y of [h * 0.3, h * 0.8]) {
      g.beginPath();
      g.moveTo(w * 0.18, y);
      g.lineTo(w * 0.5, y - h * 0.22);
      g.lineTo(w * 0.82, y);
      g.stroke();
    }
  });
}

/** Wooden rail boards. */
export function woodTexture() {
  return canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = "#9a5b2e";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(${60 + Math.random() * 40},${30 + Math.random() * 20},10,0.35)`;
      g.lineWidth = 1 + Math.random() * 2;
      g.beginPath();
      const y = Math.random() * h;
      g.moveTo(0, y);
      g.bezierCurveTo(w * 0.3, y + (Math.random() - 0.5) * 8, w * 0.6, y + (Math.random() - 0.5) * 8, w, y);
      g.stroke();
    }
  });
}

/** Little white flag cloth with the hole number on it. */
export function flagTexture(number, color = "#ff3b3b") {
  return canvasTexture(
    128,
    96,
    (g, w, h) => {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#fff";
      g.font = "bold 64px system-ui, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(number), w / 2, h / 2 + 4);
    },
    { repeat: false },
  );
}

/** A starry sky for the crazy course. */
export function skyTexture() {
  return canvasTexture(
    1024,
    512,
    (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#090321");
      grad.addColorStop(0.55, "#1d0b46");
      grad.addColorStop(1, "#3a0f4f");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      for (const [x, y, r, c] of [
        [0.2, 0.35, 220, "rgba(255,63,164,0.18)"],
        [0.75, 0.25, 260, "rgba(47,211,255,0.14)"],
        [0.55, 0.7, 200, "rgba(180,140,255,0.16)"],
      ]) {
        const n = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, r);
        n.addColorStop(0, c);
        n.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = n;
        g.fillRect(0, 0, w, h);
      }
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`;
        const s = Math.random() < 0.08 ? 2 : 1;
        g.fillRect(Math.random() * w, Math.random() * h, s, s);
      }
    },
    { repeat: false },
  );
}
