import { circle, poly, print, ridge, sweep, W } from "../kit/ink.mjs";
import { metals } from "./titles.mjs";
// A struck coin, lit from the left. The peaks tell the level without its color: bronze has one, silver two, gold three.
const PEAKS = {
  bronze: [{ top: [58, 31], left: [4, 92], right: [116, 92], size: 1, faces: 6 }],
  silver: [
    { top: [80, 32], left: [36, 92], right: [128, 92], size: 0.82, faces: 6 },
    { top: [42, 42], left: [-6, 92], right: [86, 92], size: 0.74, faces: 5 },
  ],
  gold: [
    { top: [60, 24], left: [16, 90], right: [104, 90], size: 0.8, faces: 6 },
    { top: [33, 46], left: [-8, 92], right: [68, 92], size: 0.62, faces: 5 },
    { top: [88, 44], left: [54, 92], right: [132, 92], size: 0.62, faces: 5 },
  ],
};
const C = 60;
/** A strip along the coin's edge from one angle to another (0 is up), thickest in the middle. */
const crescent = (r, from, to, thick) => {
  const at = (rad, a) => [C + rad * Math.sin((a * Math.PI) / 180), C - rad * Math.cos((a * Math.PI) / 180)];
  const steps = Array.from({ length: 25 }, (_, i) => i / 24);
  return poly([...steps.map((t) => at(r, from + (to - from) * t)), ...steps.reverse().map((t) => at(r - thick * Math.sin(Math.PI * t), from + (to - from) * t))]);
};
const coin = (name, metal, seed) =>
  Object.assign(
    () => ({
      ...print(name, seed, [], (r, pen) => {
        const { glint, top, mid, deep, line } = metals[metal];
        pen(circle(C, C, 58.6), line);
        pen(circle(C, C, 57), mid);
        pen(crescent(57, -110, 30, 4.4), top);
        pen(crescent(57, 70, 210, 4.4), deep);
        pen(circle(C, C, 48.6), deep);
        pen(circle(C, C, 47), mid);
        pen.within(circle(C, C, 47), () => {
          for (const [x, y, w] of [[6, 46, 1.8], [40, 33, 1.3], [14, 62, 1.2]]) pen(sweep(r, x, y, 62, w, -21, 4), top);
          for (const p of PEAKS[name]) pen.massif({ ...p, base: 96, sun: -1, ink: { lit: glint, gold: top, half: mid, rock: line, shade: deep, ice: mid, deep: line } });
          const g = ridge(r, [-4, 86], [W + 4, 83], 9, 1.6);
          pen(poly([...g, [W + 4, 124], [-4, 124]]), line);
        });
      })(),
      h: 120,
    }),
  );
export const medals = { bronze: coin("bronze", 3, 611), silver: coin("silver", 2, 612), gold: coin("gold", 1, 613) };
