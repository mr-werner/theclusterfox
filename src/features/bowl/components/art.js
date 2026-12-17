import * as THREE from "three";

import { LANE } from "../model/physics.js";

// Textures drawn on canvases, so nothing has to download.

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
}

function finish(c, { repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/**
 * The lane from the foul line to the pit: 39 maple boards, the target
 * arrows at 15 ft, the dots, and the pin spots. The canvas runs from the
 * foul line (bottom) to the pit (top).
 */
export function laneTexture(spots) {
  const W = 312;
  const H = 4096;
  const [c, g] = canvas(W, H);
  const len = LANE.pit;
  const zy = (z) => H - (z / len) * H;
  const xx = (x) => ((x + LANE.half) / (LANE.half * 2)) * W;
  const board = W / 39;
  for (let i = 0; i < 39; i++) {
    const shade = 200 + ((i * 37) % 23) - 11;
    g.fillStyle = `rgb(${shade + 22}, ${shade - 12}, ${shade - 70})`;
    g.fillRect(i * board, 0, board + 1, H);
    g.fillStyle = "rgba(90, 50, 10, 0.18)";
    g.fillRect(i * board, 0, 1, H);
  }
  // Grain and the joins between pieces of board.
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(110, 60, 20, ${0.03 + ((i * 13) % 7) / 100})`;
    g.fillRect(((i * 97) % 39) * board, (i * 523) % H, board, 6 + ((i * 7) % 30));
  }
  // The oil: a faint sheen over the front of the lane.
  const oil = g.createLinearGradient(0, zy(0), 0, zy(LANE.oil));
  oil.addColorStop(0, "rgba(255,255,255,0.10)");
  oil.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = oil;
  g.fillRect(0, zy(LANE.oil), W, zy(0) - zy(LANE.oil));
  // The pin deck is a lighter piece.
  g.fillStyle = "rgba(255, 240, 210, 0.35)";
  g.fillRect(0, zy(LANE.pit), W, zy(LANE.deck) - zy(LANE.pit));
  // The foul line.
  g.fillStyle = "#1b1410";
  g.fillRect(0, zy(0) - 10, W, 10);
  // The dots at 7 ft, the arrows at 15 ft (every fifth board).
  g.fillStyle = "#3a2414";
  for (const b of [3, 5, 8, 11, 14]) {
    for (const side of [-1, 1]) {
      const x = W / 2 + side * (19.5 - b) * board;
      g.beginPath();
      g.arc(x, zy(2.13), 3.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.fillStyle = "#6b1c1c";
  for (let k = 0; k < 7; k++) {
    const b = 5 + k * 5; // boards 5, 10 … 35 from the right
    const x = W - (b - 0.5) * board;
    const depth = (3 - Math.abs(3 - k)) * 0.3; // the middle arrow sits furthest down the lane
    const tip = zy(4.57 + depth);
    g.beginPath();
    g.moveTo(x, tip);
    g.lineTo(x - board * 0.55, tip + 70);
    g.lineTo(x + board * 0.55, tip + 70);
    g.closePath();
    g.fill();
  }
  // Pin spots.
  g.fillStyle = "rgba(60, 30, 10, 0.45)";
  for (const s of spots) {
    g.beginPath();
    g.ellipse(xx(s.x), zy(s.z), 5, 8, 0, 0, Math.PI * 2);
    g.fill();
  }
  return finish(c);
}

/** The approach, where bowlers walk up: lighter boards. */
export function approachTexture() {
  const [c, g] = canvas(256, 256);
  for (let i = 0; i < 16; i++) {
    const s = 214 + ((i * 29) % 17) - 8;
    g.fillStyle = `rgb(${s + 18}, ${s - 6}, ${s - 52})`;
    g.fillRect(i * 16, 0, 16, 256);
  }
  return finish(c, { repeat: true });
}

/** White plastic with two red neck stripes, wrapped on the pin's lathe. */
export function pinTexture() {
  const [c, g] = canvas(16, 256);
  g.fillStyle = "#fbfaf7";
  g.fillRect(0, 0, 16, 256);
  // The lathe's v runs from the base (bottom of the canvas when flipped).
  g.fillStyle = "#d3202a";
  g.fillRect(0, 256 - 0.66 * 256, 16, 9);
  g.fillRect(0, 256 - 0.71 * 256, 16, 9);
  return finish(c);
}

/** A swirly urethane ball in this colour, with its three holes. */
export function ballTexture(color) {
  const [c, g] = canvas(512, 256);
  const base = new THREE.Color(color);
  const dark = base.clone().multiplyScalar(0.45);
  g.fillStyle = `#${base.getHexString()}`;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = i % 2 ? `#${dark.getHexString()}` : "rgba(255,255,255,0.35)";
    g.lineWidth = 6 + (i % 5) * 4;
    g.globalAlpha = 0.45;
    g.beginPath();
    const y = (i * 53) % 256;
    g.moveTo(-20, y);
    g.bezierCurveTo(140, y - 60 + (i % 3) * 40, 300, y + 70, 540, y - 20);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = "#14100c";
  for (const [x, y, r] of [
    [256, 86, 13],
    [236, 60, 10],
    [276, 60, 10],
  ]) {
    g.beginPath();
    g.ellipse(x, y, r, r * 1.6, 0, 0, Math.PI * 2);
    g.fill();
  }
  return finish(c);
}

/** The lit sign over the pins. */
export function signTexture(text) {
  const [c, g] = canvas(1024, 256);
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#14284a");
  grad.addColorStop(1, "#0a1428");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 256);
  // Stars, a nod to retro alley carpet.
  g.fillStyle = "rgba(255, 216, 77, 0.65)";
  for (let i = 0; i < 26; i++) {
    const x = (i * 197) % 1024;
    const y = 18 + ((i * 89) % 220);
    g.beginPath();
    g.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
    g.fill();
  }
  g.font = "bold 128px 'Righteous', 'Arial Black', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.shadowColor = "#ff3fa4";
  g.shadowBlur = 28;
  g.fillStyle = "#ffe14d";
  g.fillText(text, 512, 134);
  return finish(c);
}
