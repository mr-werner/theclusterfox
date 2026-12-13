// A figure in a side-bend stretch in the lucide style (lucide has none), for
// LimberFox: same 24px grid, stroke and props as the other app icons. Plain
// createElement so apps.js still loads in Node tests.
import { createElement as h } from "react";

const PARTS = [
  ["circle", { cx: 14.6, cy: 10.4, r: 1.7 }],
  ["path", { d: "M8.5 21c-.8-5 .2-9.6 3-13.2C13.4 5.4 16 4 19.5 3.5" }],
  ["path", { d: "M9.3 15.2L13.5 21" }],
  ["path", { d: "M9.4 13l3.4 2.6" }],
];

export default function Stretch({ size = 24, strokeWidth = 2, color = "currentColor", className = "", ...rest }) {
  return h(
    "svg",
    { xmlns: "http://www.w3.org/2000/svg", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", className: `lucide lucide-stretch ${className}`, "aria-hidden": "true", ...rest },
    ...PARTS.map(([tag, props], i) => h(tag, { key: i, ...props }))
  );
}
