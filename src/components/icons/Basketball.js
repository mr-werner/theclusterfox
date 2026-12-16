// A basketball in the lucide style (lucide has none), for HoopFox: same
// 24px grid, stroke and props as the other app icons. Plain createElement so
// apps.js still loads in Node tests.
import { createElement as h } from "react";

const PARTS = [
  ["circle", { cx: 12, cy: 12, r: 10 }],
  ["path", { d: "M2 12h20" }],
  ["path", { d: "M12 2v20" }],
  ["path", { d: "M4.9 4.9a10 10 0 0 1 0 14.2" }],
  ["path", { d: "M19.1 4.9a10 10 0 0 0 0 14.2" }],
];

export default function Basketball({ size = 24, strokeWidth = 2, color = "currentColor", className = "", ...rest }) {
  return h(
    "svg",
    { xmlns: "http://www.w3.org/2000/svg", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", className: `lucide lucide-basketball ${className}`, "aria-hidden": "true", ...rest },
    ...PARTS.map(([tag, props], i) => h(tag, { key: i, ...props }))
  );
}
