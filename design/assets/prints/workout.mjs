// The sun comes up: the parts of the picture a live workout draws of itself. Every exercise is a mountain, as high as it
// has sets, and each set that is logged brings the light further down it. The sun is the rest between two sets.
// The app puts the parts together (features/workout/sunrise.tsx), so nothing here knows how many there will be.
import { between, circle, cut, firs, inks, land, massif, poly, ridge, rng, sweep } from "../kit/ink.mjs";

/** An app drawing without a block around it. `draw` gets a seeded random and a pen that knows how wide and tall it is. */
const part = (name, seed, [w, h], draw) => () => {
  const art = [], pen = (d, color) => art.push([color, [d].flat().join("")]);
  Object.assign(pen, { w, h });
  draw(rng(seed), pen);
  return { name, w, h, sky: { stops: [] }, art };
};

// Mountains, 120 wide and 100 high, lit from the right. Each has a main summit and some have lower ones beside it, so a
// range of them never looks like a row of the same. Printed in tones: the app inks them, by night or in the season's light.
const TONES = Object.fromEntries(Object.keys(inks.night).map((tone) => [tone, tone]));
/** One summit: where its top is, where its ridges reach the ground, and how much is cut into it. */
const summit = (seed, x, y, left, right, faces, size) => ({ seed, top: [x, y], left: [left, 100], right: [right, 100], faces, size });
const MOUNTAINS = [
  [summit(688, 56, 0, -8, 126, 6, 0.72)],
  [summit(1096, 70, 0, 6, 132, 6, 0.72), summit(116, 26, 40, -14, 66, 4, 0.5)],
  [summit(592, 46, 0, -10, 108, 6, 0.72), summit(218, 88, 30, 46, 136, 5, 0.56)],
  [summit(13, 74, 0, -10, 126, 7, 0.72)],
  [summit(1024, 40, 8, -14, 100, 5, 0.66), summit(1198, 80, 0, 22, 136, 6, 0.7)],
  [summit(1305, 60, 0, -2, 124, 6, 0.72), summit(1, 20, 52, -16, 58, 4, 0.44), summit(24, 104, 48, 66, 140, 4, 0.44)],
  [summit(1247, 50, 0, -8, 122, 6, 0.72), summit(56, 92, 44, 54, 136, 4, 0.48)],
  [summit(910, 66, 0, -4, 118, 7, 0.72), summit(132, 30, 26, -14, 74, 5, 0.56)],
];
const mountain = (summits) => (_, pen) => {
  for (const { seed, ...s } of summits) for (const [tone, d] of massif(rng(seed), { ...s, base: 104, sun: 1, ink: TONES, hatch: 0 })) pen(d, tone);
};

const WIDE = 400;
export const workout = {
  ...Object.fromEntries(MOUNTAINS.map((summits, i) => [`mountain_${i + 1}`, part(`mountain_${i + 1}`, 0, [120, 100], mountain(summits))])),
  // What the range stands on: dark ground from edge to edge, firs at both sides and room in the middle.
  ground: part("ground", 21, [WIDE, 70], (r, pen) => {
    const g = land(r, pen, 32, 37, "ground", 2.4, 14);
    firs(r, pen, g, "ground", { from: -2, to: WIDE * 0.2, gap: [8, 15], high: [14, 34] });
    firs(r, pen, g, "ground", { from: WIDE * 0.87, to: WIDE + 4, gap: [8, 14], high: [16, 40] });
  }),
  // Low hills far behind it, for a workout with one or two exercises.
  hills: part("hills", 3, [WIDE, 40], (r, pen) => pen(poly([...ridge(r, [-4, 16], [WIDE + 4, 10], 16, 7), [WIDE + 4, 44], [-4, 44]]), "hills")),
  // None where the phone's own clock and the countdown stand: between figures they read as dust or as a point.
  stars: part("stars", 5, [WIDE, 170], (r, pen) => {
    const sky = Array.from({ length: 44 }, () => [between(r, 6, WIDE - 6), between(r, 16, 166), between(r, 0.5, 1.1)]);
    const text = [[26, 116, 14, 56], [276, 376, 14, 56], [12, 196, 60, 170]];
    pen(sky.filter(([x, y]) => !text.some(([left, right, top, bottom]) => x > left && x < right && y > top && y < bottom)).map((star) => circle(...star)), "stars");
  }),
  // Morning cloud, swept up to the right like every cloud in these pictures.
  cloud: part("cloud", 9, [WIDE, 170], (r, pen) => {
    for (const [i, y] of [116, 146, 170].entries()) pen(sweep(r, between(r, WIDE * 0.2, WIDE * 0.7), y, between(r, 120, 220), between(r, 1, 2.6), -21, 4), i % 2 ? "warm" : "cool");
  }),
};

/** The same mountain before it is lit. Quieter than the prints' night, because a number stands in front of it. */
const night = { ...inks.night, lit: "#40659A", gold: "#4B72A6", half: "#24477A", ice: "#305A8E", hills: "#1A3560", stars: "#CFE3F4", ground: "#071421" };
/**
 * What each season's sun does to it. White figures stand in the sky between two and three fifths of the way down, so the
 * light parts stay below that: every sky keeps 3:1 behind them (docs/v2-review/live-workout).
 */
export const daylight = {
  night: { sun: "#F8ECCB", sky: [[0, "#071421"], [0.5, "#0E2547"], [1, "#24406F"]], ink: night },
  winter: {
    sun: "#FF6A32",
    sky: [[0, "#123A66"], [0.56, "#35799F"], [0.88, "#F7C08E"]],
    ink: { ...inks.snow, cool: "#7CC3D8", warm: "#FFC08A" },
  },
  spring: {
    sun: "#FFB23F",
    sky: [[0, "#2A4A7E"], [0.56, "#6B7AA2"], [0.88, "#F8B48A"]],
    ink: { ...inks.noon, cool: "#F79A6E", warm: "#FFC79A" },
  },
  summer: {
    sun: "#FF5F45",
    sky: [[0, "#2B2C66"], [0.5, "#A0557E"], [0.75, "#F77F52"], [0.92, "#FFCB7D"]],
    ink: { lit: "#FFE0B0", gold: "#FFC070", half: "#C9695A", rock: "#5B2F55", shade: "#7E4468", ice: "#D08A84", deep: "#47264C", cool: "#FF9A62", warm: "#FFCB92" },
  },
  fall: {
    sun: "#FFC02E",
    sky: [[0, "#1C2A62"], [0.42, "#5C3F82"], [0.68, "#D9545A"], [0.85, "#FFA45C"]],
    ink: { lit: "#FFD0A0", gold: "#FFB060", half: "#A85A78", rock: "#43285C", shade: "#61397A", ice: "#B4789C", deep: "#352050", cool: "#E8694F", warm: "#FFA76B" },
  },
};
