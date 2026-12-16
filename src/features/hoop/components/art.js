// Pictures painted on canvases for the 3D scenes, so nothing has to download.
import * as THREE from "three";

/** A basketball: `money` gives the cream-and-purple money ball. */
export function ballTexture(money = false) {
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
  if (money) {
    // Panels alternate cream and violet, like a contest money ball.
    const panels = ["#fff4e8", "#8f6bff", "#fff4e8", "#8f6bff"];
    panels.forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(i * 128, 0, 128, 256);
    });
  }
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

export function floorTexture() {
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

export function signTexture(text) {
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

export function boardTexture() {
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

/** A net hanging from a rim of radius `r`. */
export function netGeometry(r, stretch = 1) {
  // Strands from the rim down to a narrower ring, criss-crossed.
  const pts = [];
  const strands = 14;
  const rows = 5;
  const depth = r * 1.6 * stretch;
  const ring = (row, i) => {
    const t = row / rows;
    const rr = r * (1 - 0.42 * t);
    const a = (i / strands) * Math.PI * 2 + (row % 2) * (Math.PI / strands);
    return new THREE.Vector3(Math.cos(a) * rr, -t * depth, Math.sin(a) * rr);
  };
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < strands; i++) {
      pts.push(ring(row, i), ring(row + 1, i));
      pts.push(ring(row, i + 1), ring(row + 1, i));
    }
  return new THREE.BufferGeometry().setFromPoints(pts);
}


/**
 * A hardwood half court with its lines, seen from above: x from −half to
 * +half, z from `near` (toward half court) to `far` (behind the baseline).
 * The hoop's centre is at x = 0, z = 0.
 */
export function courtTexture({ half, near, far, baseline }) {
  const W = 1536;
  const H = Math.round((W * (far - near)) / (2 * half));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const px = W / (2 * half);
  const X = (x) => (x + half) * px;
  const Z = (z) => (z - near) * px;
  // Maple boards.
  const plank = 0.12 * px;
  for (let i = 0; i * plank < W; i++) {
    const shade = 200 + ((i * 37) % 23);
    g.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.68)}, ${Math.round(shade * 0.42)})`;
    g.fillRect(i * plank, 0, plank + 1, H);
    g.fillStyle = "rgba(0,0,0,0.06)";
    for (let y = (i * 53) % 200; y < H; y += 260) g.fillRect(i * plank, y, plank, 2);
  }
  // The paint, the key and the free-throw circle.
  const keyW = 4.88;
  const ft = baseline - 5.8;
  g.fillStyle = "rgba(110, 76, 230, 0.78)";
  g.fillRect(X(-keyW / 2), Z(ft), keyW * px, (baseline - ft) * px);
  g.strokeStyle = "#fff8ee";
  g.lineWidth = 0.05 * px;
  g.strokeRect(X(-keyW / 2), Z(ft), keyW * px, (baseline - ft) * px);
  g.beginPath();
  g.arc(X(0), Z(ft), 1.8 * px, Math.PI, 2 * Math.PI);
  g.stroke();
  g.beginPath();
  g.arc(X(0), Z(0), 1.22 * px, Math.PI, 2 * Math.PI);
  g.stroke();
  // The three-point line: straight in the corners, then the arc.
  const r3 = 7.24;
  const cx = 6.71;
  const cz = -Math.sqrt(r3 * r3 - cx * cx);
  g.lineWidth = 0.06 * px;
  g.beginPath();
  g.moveTo(X(-cx), Z(baseline));
  g.lineTo(X(-cx), Z(cz));
  const alpha = Math.atan2(-cz, cx);
  g.arc(X(0), Z(0), r3 * px, Math.PI + alpha, 2 * Math.PI - alpha, false);
  g.lineTo(X(cx), Z(baseline));
  g.stroke();
  // The baseline and sidelines.
  g.beginPath();
  g.moveTo(0, Z(baseline));
  g.lineTo(W, Z(baseline));
  g.stroke();
  g.fillStyle = "#1a1236";
  g.fillRect(0, Z(baseline) + g.lineWidth / 2, W, H);
  // A fox-orange stripe behind the baseline.
  g.fillStyle = "rgba(255,122,46,0.8)";
  g.fillRect(0, Z(baseline) + 0.3 * px, W, 0.12 * px);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
