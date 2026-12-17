// A mini golf flag in its cup with a ball, in the lucide style (lucide has
// no golf icon), for PuttFox: same 24px grid, stroke and props as the other
// app icons. Plain createElement so apps.js still loads in Node tests.
import { createElement as h } from "react";

const PARTS = [
  ["path", { d: "M9 20V3l8 3.5L9 10" }],
  ["ellipse", { cx: 9, cy: 20, rx: 5, ry: 1.6 }],
  ["circle", { cx: 18.5, cy: 17.5, r: 2.2 }],
];

export default function GolfFlag({ size = 24, strokeWidth = 2, color = "currentColor", className = "", ...rest }) {
  return h(
    "svg",
    { xmlns: "http://www.w3.org/2000/svg", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", className: `lucide lucide-golf-flag ${className}`, "aria-hidden": "true", ...rest },
    ...PARTS.map(([tag, props], i) => h(tag, { key: i, ...props }))
  );
}
