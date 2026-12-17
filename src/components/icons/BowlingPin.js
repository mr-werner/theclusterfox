// A bowling pin and ball in the lucide style (lucide has none), for BowlFox:
// same 24px grid, stroke and props as the other app icons. Plain
// createElement so apps.js still loads in Node tests.
import { createElement as h } from "react";

const PARTS = [
  ["path", { d: "M9 2.5c-1.4 0-2 1.3-1.6 2.9.3 1.1.5 1.7-.1 3C6 10.6 5.3 13 5.6 16c.3 2.6 1 4.4 1.5 5.5h3.8c.5-1.1 1.2-2.9 1.5-5.5.3-3-.4-5.4-1.7-7.6-.6-1.3-.4-1.9-.1-3C11 3.8 10.4 2.5 9 2.5Z" }],
  ["path", { d: "M7.6 7h2.8" }],
  ["circle", { cx: 17.5, cy: 17.5, r: 4 }],
  ["path", { d: "M16.6 16.2h.01M18.4 16.2h.01M17.5 17.8h.01" }],
];

export default function BowlingPin({ size = 24, strokeWidth = 2, color = "currentColor", className = "", ...rest }) {
  return h(
    "svg",
    { xmlns: "http://www.w3.org/2000/svg", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", className: `lucide lucide-bowling-pin ${className}`, "aria-hidden": "true", ...rest },
    ...PARTS.map(([tag, props], i) => h(tag, { key: i, ...props }))
  );
}
