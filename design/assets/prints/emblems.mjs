import { circle, cut, pine, poly, print, ridge, sweep, W } from "../kit/ink.mjs";
import { goose } from "./moon.mjs";
// A squad's shield: the shape approved for Concept D with one bold scene in it. Every scene names tones, and a color set
// says what they are, so twelve scenes make ninety-six emblems. They have to work at 32 points: few shapes, big ones.

/** The approved shield (36 × 40) on the kit's grid, and the same outline further in. */
const SHIELD = "M60 3.3L113.3 20V66.7Q110 106.7 60 130Q10 106.7 6.7 66.7V20Z";
const SCENE = "M60 11.4L105.4 25.6V66.2Q102 98.8 60 119.8Q18 98.8 14.6 66.2V25.6Z";
const GAP = "M60 9L107.6 23.9V66.4Q104.2 101 60 122.6Q15.8 101 12.4 66.4V23.9Z";

const ink = { lit: "lit", gold: "lit", half: "mid", rock: "shade", shade: "shade", ice: "mid", deep: "dark" };
const ground = (r, pen, y1, y2, tone = "dark", rough = 1.6) => pen(poly([...ridge(r, [-4, y1], [W + 4, y2], 8, rough), [W + 4, 140], [-4, 140]]), tone);
const streaks = (r, pen, list) => pen(list.map(([x, y, len, w]) => sweep(r, x, y, len, w, -21, 3)), "air");
const stones = [[27, 7.4], [21, 6.6], [16.4, 6], [10.6, 5.2]];

const scenes = {
  summit: (r, pen) => {
    streaks(r, pen, [[4, 40, 58, 2.2], [14, 53, 40, 1.6]]);
    pen(circle(84, 46, 14), "disc");
    pen.massif({ top: [52, 31], left: [-4, 100], right: [112, 100], base: 104, sun: 1, ink, size: 1, faces: 5, hatch: 0.25 });
    ground(r, pen, 93, 89);
  },
  river: (r, pen) => {
    streaks(r, pen, [[6, 38, 46, 1.8]]);
    pen(circle(60, 46, 15), "disc");
    pen(poly([[-4, 58], [16, 50], [34, 56], [58, 66], [70, 72], [-4, 100]]), "mid");
    pen(poly([[124, 54], [102, 47], [86, 55], [62, 66], [50, 72], [124, 104]]), "shade");
    ground(r, pen, 74, 72, "dark", 1);
    pen("M58 65Q66 71 56 77Q36 88 52 98Q66 107 50 124L92 124Q96 102 76 95Q62 90 74 80Q82 72 63 65Z", "lit");
  },
  fir: (r, pen) => {
    pen(circle(60, 58, 31), "disc");
    streaks(r, pen, [[2, 42, 40, 1.6]]);
    ground(r, pen, 92, 89, "mid");
    pen([pine(r, 60, 104, 80), pine(r, 27, 101, 36), pine(r, 93, 100, 40)], "dark");
    ground(r, pen, 102, 101, "dark", 1);
  },
  lantern: (r, pen) => {
    pen(circle(60, 66, 33), "mid");
    pen(["M58.6 4H61.4V34H58.6Z", poly([[47, 40], [51, 32], [69, 32], [73, 40]]), poly([[41, 39], [79, 39], [77, 46], [80, 90], [82, 97], [38, 97], [40, 90], [43, 46]])], "dark");
    pen(poly([[48, 47], [72, 47], [75, 88], [45, 88]]), "shade");
    pen("M60 49Q73 63 71 74Q69 85 60 85Q51 85 49 74Q48 64 60 49Z", "disc");
    pen("M61 65Q66 71 65 77Q64 81 60 81Q55 81 55 76Q55 71 61 65Z", "lit");
  },
  geese: (r, pen) => {
    pen(circle(64, 52, 29), "disc");
    streaks(r, pen, [[0, 48, 44, 1.6], [64, 90, 50, 1.4]]);
    pen([goose(66, 48, 3.5), goose(35, 70, 2.4), goose(88, 78, 2)].flat(), "dark");
    ground(r, pen, 98, 94);
  },
  wave: (r, pen) => {
    pen(circle(80, 44, 15), "disc");
    streaks(r, pen, [[2, 36, 44, 1.6]]);
    pen("M-4 72Q18 70 30 56Q42 40 60 42Q76 44 78 57Q68 50 61 56Q54 63 62 72Q72 82 92 80Q110 78 124 70V140H-4Z", "mid");
    pen("M-4 72Q18 70 30 56Q42 40 60 42Q76 44 78 57Q66 47 55 51Q42 56 38 72Q34 88 14 90Q4 90 -4 88Z", "lit");
    pen("M-4 98Q16 92 32 98Q48 104 66 97Q84 90 98 97Q112 104 124 95V140H-4Z", "dark");
  },
  moon: (r, pen) => {
    pen("M66 22A27 27 0 1 0 88 62A25 25 0 0 1 66 22Z", "disc");
    pen.massif({ top: [32, 78], left: [-18, 112], right: [76, 112], base: 116, sun: 1, ink, size: 0.6, faces: 4, hatch: 0.2 });
    pen.massif({ top: [88, 80], left: [46, 112], right: [136, 112], base: 116, sun: -1, ink, size: 0.55, faces: 4, hatch: 0.2 });
    ground(r, pen, 102, 100);
  },
  sun: (r, pen) => {
    streaks(r, pen, [[0, 40, 46, 1.8], [62, 44, 60, 1.6]]);
    pen(circle(60, 66, 28), "disc");
    pen("M-4 68H124V140H-4Z", "mid");
    pen([[74, 27], [80.5, 23], [87, 17], [93, 11]].map(([y, half], i) => cut(60 - half + i, y, 60 + half - i, y, 3.4)), "disc");
    pen([[77, 14, 34], [84, 80, 104], [91, 24, 42]].map(([y, a, b]) => cut(a, y, b, y, 1.6)), "shade");
    ground(r, pen, 104, 106, "dark", 1);
  },
  cairn: (r, pen) => {
    pen(circle(60, 52, 32), "disc");
    streaks(r, pen, [[0, 52, 36, 1.6]]);
    ground(r, pen, 90, 88, "mid");
    let y = 96;
    for (const [w, h] of stones) {
      const c = 60 + (w % 2 ? -1.4 : 1.6);
      pen(`M${c - w} ${y - h}Q${c - w * 0.92} ${y - 2 * h} ${c - w * 0.2} ${y - 2 * h}Q${c + w * 0.94} ${y - 2 * h} ${c + w} ${y - h}Q${c + w * 0.94} ${y} ${c} ${y}Q${c - w * 0.94} ${y} ${c - w} ${y - h}Z`, "dark");
      pen(`M${c - w * 0.9} ${y - h * 1.2}Q${c - w * 0.8} ${y - 1.86 * h} ${c - w * 0.1} ${y - 1.86 * h}Q${c - w * 0.5} ${y - 1.4 * h} ${c - w * 0.5} ${y - 0.7 * h}Z`, "lit");
      y -= 2 * h + 0.9;
    }
    ground(r, pen, 98, 96, "dark", 1);
  },
  paddles: (r, pen) => {
    pen(circle(60, 62, 35), "mid");
    for (const side of [-1, 1]) {
      const a = (side * 36 * Math.PI) / 180, at = (x, y) => [60 + x * Math.cos(a) - y * Math.sin(a), 64 + x * Math.sin(a) + y * Math.cos(a)];
      const shape = (pts) => poly(pts.map(([x, y]) => at(x, y)));
      pen(shape([[-2.4, -40], [2.4, -40], [2.4, 14], [-2.4, 14]]), "lit");
      pen(shape([[-7, -41], [-5, -45], [5, -45], [7, -41], [5, -38], [-5, -38]]), "disc");
      pen(shape([[-3, 12], [3, 12], [8.6, 20], [9, 40], [5, 46], [-5, 46], [-9, 40], [-8.6, 20]]), "disc");
      pen(shape([[0, 14], [3, 12], [8.6, 20], [9, 40], [5, 46], [0, 46]]), "lit");
    }
    pen([[82, 9, 26], [90, 94, 112], [97, 50, 70]].map(([y, a2, b]) => cut(a2, y, b, y, 1.8)), "air");
  },
  lighthouse: (r, pen) => {
    pen(poly([[62, 40], [-4, 22], [-4, 56]]), "air");
    ground(r, pen, 88, 90, "shade", 1);
    pen(poly([[56, 50], [80, 50], [85, 104], [51, 104]]), "lit");
    pen(poly([[70, 50], [80, 50], [85, 104], [72, 104]]), "mid");
    pen([poly([[55, 60], [81, 60], [82, 71], [54, 71]]), poly([[53, 82], [83, 82], [84, 93], [52, 93]])], "shade");
    pen([poly([[52, 46], [84, 46], [82, 51], [54, 51]]), poly([[56, 33], [68, 21], [80, 33]]), poly([[59, 33], [61, 33], [61, 47], [59, 47]]), poly([[75, 33], [77, 33], [77, 47], [75, 47]])], "dark");
    pen(poly([[61, 33], [75, 33], [75, 46], [61, 46]]), "disc");
    ground(r, pen, 100, 98);
  },
  fire: (r, pen) => {
    pen("M60 24Q86 52 82 72Q78 94 60 94Q42 94 38 72Q36 60 48 50Q48 58 53 60Q50 42 60 24Z", "disc");
    pen("M62 52Q74 66 71 78Q68 90 60 90Q51 90 49 78Q49 70 56 66Q57 70 60 71Q58 62 62 52Z", "lit");
    pen([poly([[30, 88], [33, 82], [90, 100], [88, 107]]), poly([[90, 88], [87, 82], [30, 100], [32, 107]])], "dark");
    ground(r, pen, 105, 105, "dark", 1);
  },
};

/** What each tone is. The disc is always the lightest or warmest thing in the shield. */
export const sets = {
  frost: { rim: "#9ADFFA", sky: "#14406B", air: "#4C93BE", disc: "#FF6A32", lit: "#FCE9D2", mid: "#3E86B8", shade: "#1F5788", dark: "#0A1E38" },
  dusk: { rim: "#FFC48B", sky: "#5B3478", air: "#A266A0", disc: "#FFB86B", lit: "#FFE3C8", mid: "#A85A92", shade: "#74407F", dark: "#26123A" },
  meadow: { rim: "#BBEF98", sky: "#2F8E9C", air: "#8FD6CF", disc: "#FFD25E", lit: "#EAF7C8", mid: "#5DAE58", shade: "#2F7D4B", dark: "#0F3A32" },
  ember: { rim: "#FFC477", sky: "#D9582E", air: "#F79A55", disc: "#FFCB5E", lit: "#FFEFCF", mid: "#A83A31", shade: "#7E2A2F", dark: "#33101C" },
  night: { rim: "#C3CEF5", sky: "#1B2660", air: "#5468B4", disc: "#F9ECC8", lit: "#C6D3F7", mid: "#4A5DA8", shade: "#2F3D80", dark: "#0A1030" },
  mint: { rim: "#3BE9C9", sky: "#0D5662", air: "#3FB6A2", disc: "#FFF4DC", lit: "#D6FBEF", mid: "#23977F", shade: "#136C66", dark: "#052B33" },
  coast: { rim: "#FFC9A0", sky: "#2E8BB0", air: "#9AD8E6", disc: "#FF7C5C", lit: "#FFF0DA", mid: "#D98A4C", shade: "#A85C3A", dark: "#123450" },
  gold: { rim: "#F5CD77", sky: "#7A2E3E", air: "#C4614A", disc: "#FFC93C", lit: "#FFE7B4", mid: "#CF6A34", shade: "#98402F", dark: "#2E0F22" },
};

const emblem = (name, seed, draw) => () => {
  const drawn = print(name, seed, [], (r, pen) => {
    pen(SHIELD, "rim");
    pen(GAP, "dark");
    pen.within(SCENE, () => {
      pen("M0 0H120V134H0Z", "sky");
      draw(r, pen);
    });
  })();
  return { ...drawn, h: 133.4 };
};
export const emblems = Object.fromEntries(Object.entries(scenes).map(([name, draw], i) => [name, emblem(name, 700 + i, draw)]));
