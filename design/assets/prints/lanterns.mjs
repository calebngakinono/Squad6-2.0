// A squad's line: one lantern for every athlete, over a lake at night. Someone who has trained today lights theirs, and
// it shines on the water. An open place is an empty hook, and an invitation hangs a sign on the first of them. Once everybody
// has shown up, the sun comes up between them.
// The app hangs the lanterns and puts the parts together (components/lantern-line.tsx).
import { between, circle, cut, firs, inks, land, massif, poly, ridge, rng } from "../kit/ink.mjs";
import { daylight } from "./workout.mjs";

/** An app drawing without a block around it, in tones that the app inks for the season and the hour. */
const part = (seed, [w, h], draw) => () => {
  const art = [], pen = (d, tone) => art.push([tone, [d].flat().join("")]);
  Object.assign(pen, { w, h });
  draw(rng(seed), pen);
  return { w, h, sky: { stops: [] }, art };
};

const WIDE = 400;
const TONES = Object.fromEntries(Object.keys(inks.night).map((tone) => [tone, tone]));
/** Where the water begins in the drawings that end there. */
const SHORE = { range: 124, woods: 26 };
/** The lamps hang at a sixth of the width each, so the summits stand in between and none is behind a lamp. */
const SUMMITS = [
  { seed: 21, top: [76, 40], left: [-44, SHORE.range], right: [190, SHORE.range], size: 1.1, faces: 8 },
  { seed: 592, top: [203, 74], left: [112, SHORE.range], right: [300, SHORE.range], size: 0.78, faces: 6 },
  { seed: 8, top: [328, 18], left: [196, SHORE.range], right: [470, SHORE.range], size: 1.35, faces: 9 },
];

// A paper lantern, 2.8 times five units wide. It hangs from the middle of its upper edge.
const S = 2.8, HALF = 18, R = 5 * S, TALL = 13 * S, TOP = 5;
const side = (from, bulge) => `Q${HALF + bulge * R} ${TOP + TALL / 2} ${HALF + from * R} ${TOP + TALL}`;
const hook = (x) => [cut(x, 0, x, 10, 0.95), `M${x} 9a4.4 4.4 0 1 1 -4.4 4.4L${x - 2.5} 13.4a2.5 2.5 0 1 0 2.5 -2.5Z`];
const box = (half, y, h, foot = half) => poly([[HALF - half, y], [HALF + half, y], [HALF + foot, y + h], [HALF - foot, y + h]]);

export const lanterns = {
  stars: part(77, [WIDE, 180], (r, pen) => pen(Array.from({ length: 38 }, () => circle(between(r, 6, 394), between(r, 6, 170), between(r, 0.5, 1.1))), "star")),
  range: part(0, [WIDE, 130], (_, pen) => {
    for (const { seed, ...summit } of SUMMITS)
      for (const [tone, d] of massif(rng(seed), { ...summit, base: SHORE.range + 4, sun: 1, ink: TONES, hatch: 0.4 })) pen(d, tone);
  }),
  // The far shore: low hills, and a wood along the water.
  woods: part(5, [WIDE, 28], (r, pen) => {
    const down = [[WIDE + 4, SHORE.woods + 1.5], [-4, SHORE.woods + 1.5]];
    pen(poly([...ridge(r, [-4, 12], [WIDE + 4, 16], 18, 3.4), ...down]), "hill");
    const near = ridge(r, [-4, 19], [WIDE + 4, 21], 22, 2.4);
    firs(r, pen, near, "wood", { from: 4, to: WIDE - 4, gap: [5, 13], high: [7, 16], sink: 2 });
    pen(poly([...near, ...down]), "wood");
  }),
  water: part(9, [WIDE, 50], (r, pen) => {
    const cuts = [[], []];
    for (let i = 0; i < 66; i++) {
      const y = 3 + 44 * (i / 66) ** 1.1, long = between(r, 10, 46), x = between(r, -10, WIDE - 10);
      cuts[i % 3 ? 0 : 1].push(cut(x, y, x + long, y + between(r, -0.3, 0.3), 0.5 + y * 0.012));
    }
    pen(cuts[0], "wave");
    pen(cuts[1], "gleam");
  }),
  // The near shore, where the words stand.
  bank: part(21, [WIDE, 96], (r, pen) => {
    const g = land(r, pen, 58, 62, "ground", 3, 16);
    firs(r, pen, g, "ground", { from: -4, to: 32, gap: [10, 16], high: [30, 60] });
    firs(r, pen, g, "ground", { from: 374, to: 406, gap: [9, 14], high: [34, 58] });
  }),
  lantern: part(0, [2 * HALF, 48], (_, pen) => {
    pen(cut(HALF, 0, HALF, TOP + 2, 0.9), "cord");
    pen(`M${HALF - 0.62 * R} ${TOP + 4}${side(-0.62, -1.25)}L${HALF + 0.62 * R} ${TOP + TALL}Q${HALF + 1.25 * R} ${TOP + TALL / 2} ${HALF + 0.62 * R} ${TOP + 4}Z`, "paper");
    pen(`M${HALF + 0.2 * R} ${TOP + 4}${side(0.2, 0.55)}L${HALF + 0.62 * R} ${TOP + TALL}Q${HALF + 1.25 * R} ${TOP + TALL / 2} ${HALF + 0.62 * R} ${TOP + 4}Z`, "side");
    pen(circle(HALF - 0.14 * R, TOP + TALL * 0.57, 0.5 * R), "flame");
    pen([0.26, 0.43, 0.6, 0.77].map((t) => cut(HALF - 0.9 * R, TOP + TALL * t, HALF + 0.9 * R, TOP + TALL * t, 0.2 * S, 0.55 * S)), "rib");
    pen([box(3.4 * S, TOP, 1.9 * S), box(3.2 * S, TOP + TALL - 0.6 * S, 1.9 * S, 2.5 * S)], "cap");
  }),
  hook: part(0, [16, 20], (_, pen) => pen(hook(8), "cord")),
  // On the first open place in an invitation. The app writes on it (components/lantern-lake.tsx).
  sign: part(0, [48, 48], (_, pen) => {
    pen([...hook(24), cut(24, 16.6, 6, 28.6, 0.75), cut(24, 16.6, 42.4, 27, 0.75)], "cord");
    pen(poly([[2.2, 29], [46, 26.6], [46.6, 45.4], [3, 47.8]]), "edge");
    pen(poly([[2.2, 27.4], [45.6, 25], [46.6, 43.2], [3, 45.7]]), "board");
  }),
  // What one lamp puts on the water, around its middle.
  shine: part(3, [64, 46], (r, pen) =>
    pen(Array.from({ length: 9 }, (_, i) => {
      const y = 4 + i * 4.5, half = 9 + i * 1.5 + between(r, -3, 3);
      return cut(32 - half + between(r, -3, 3), y, 32 + half + between(r, -3, 3), y + between(r, -0.4, 0.4), 0.9 + i * 0.09);
    }), "shine"),
  ),
};

/** A lamp that is lit, the same in every season. */
export const lamp = { paper: "#FFC25C", side: "#FF9A3D", flame: "#FFF1C9", rib: "#F0812E", cap: "#241820", shine: "#FFB65A" };
const ground = "#071421";
/** The sign is in the app's own accent: it means you. */
const sign = { board: "#3BE9C9", edge: "#1C9F8C" };
const night = (sky, far, near, unlit) => ({ sky, ink: { ...far, ...near, ...unlit, flame: unlit.paper, ground, ...sign } });
const dawn = (season, near) => {
  // Its morning clouds stay with the workout's sky.
  const { cool, warm, ...far } = daylight[season].ink;
  return { sun: daylight[season].sun, sky: daylight[season].sky, ink: { ...far, ...near, ground } };
};
/** The lake in each season: by night, with the lamps that aren't lit in its own colors, and at dawn. */
export const lakes = {
  winter: {
    night: night([[0, ground], [0.4, "#0D2347"], [0.72, "#1D3F74"]],
      { lit: "#557DB2", gold: "#6B93C6", half: "#2A5088", ice: "#3A659C", shade: "#1B3A68", deep: "#132C54", rock: "#15305A" },
      { hill: "#1A3661", wood: "#0C1F3D", water: "#16325C", wave: "#24497C", gleam: "#3A659C", star: "#CFE3F4", cord: "#93A7C0" },
      { paper: "#4F70AB", side: "#37558F", rib: "#2A477F", cap: "#0A182C" }),
    dawn: dawn("winter", { hill: "#24568A", wood: "#0F2E52", water: "#3E86AE", wave: "#5FA9C9", gleam: "#F9B98A" }),
  },
  spring: {
    night: night([[0, ground], [0.4, "#0E2A45"], [0.72, "#1F5168"]],
      { lit: "#5E97A6", gold: "#79B0B8", half: "#2F6678", ice: "#417F90", shade: "#1C4A5E", deep: "#143B4E", rock: "#184255" },
      { hill: "#184A55", wood: "#0B2A35", water: "#17414F", wave: "#256071", gleam: "#438696", star: "#D6EFE9", cord: "#8FB3B5" },
      { paper: "#4E8894", side: "#356C7A", rib: "#265663", cap: "#081D26" }),
    dawn: dawn("spring", { hill: "#3E5F86", wood: "#1A3552", water: "#6F87A8", wave: "#93A6BC", gleam: "#FFC79A" }),
  },
  summer: {
    night: night([[0, "#0A1428"], [0.4, "#1F2555"], [0.72, "#57407E"]],
      { lit: "#8A7BC0", gold: "#A892CC", half: "#554B95", ice: "#6B5EA9", shade: "#393674", deep: "#2B2A61", rock: "#322F69" },
      { hill: "#2D2C62", wood: "#17193F", water: "#2C2C63", wave: "#474286", gleam: "#7567AE", star: "#EFE3F4", cord: "#A79DCB" },
      { paper: "#7568B2", side: "#574B93", rib: "#463C7E", cap: "#121230" }),
    dawn: dawn("summer", { hill: "#6E3F69", wood: "#38234A", water: "#B8607A", wave: "#D98374", gleam: "#FFCB92" }),
  },
  fall: {
    night: night([[0, "#0A1322"], [0.4, "#26234A"], [0.72, "#5E3F5E"]],
      { lit: "#A47A8B", gold: "#C08F8C", half: "#664863", ice: "#7F5B74", shade: "#46334F", deep: "#372942", rock: "#3F2E49" },
      { hill: "#3A2A44", wood: "#1D1A30", water: "#352B47", wave: "#523C5A", gleam: "#8A6276", star: "#F4E6DD", cord: "#BFA0A6" },
      { paper: "#8B667C", side: "#6C4C63", rib: "#583C53", cap: "#17131F" }),
    dawn: dawn("fall", { hill: "#6B3C4C", wood: "#35202F", water: "#B26A4E", wave: "#D28E5C", gleam: "#FFD79A" }),
  },
};
