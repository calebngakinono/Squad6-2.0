import { circle, firs, inks, land, number, poly, print, ridge, rng, sky, stars, W } from "../kit/ink.mjs";
// Six summits, always the same six. Dawn reaches the highest first and comes further down with every milestone.
const SIX = [
  // back to front
  { top: [35, 48], left: [-10, 112], right: [84, 104], size: 0.66, faces: 5, k: 1 },
  { top: [86, 43], left: [40, 104], right: [138, 108], size: 0.68, faces: 5, k: 2 },
  { top: [11, 66], left: [-30, 108], right: [50, 112], size: 0.5, faces: 4, k: 3 },
  { top: [112, 61], left: [74, 110], right: [152, 108], size: 0.52, faces: 4, k: 4 },
  { top: [61, 58], left: [20, 116], right: [104, 116], size: 0.62, faces: 5, k: 5 },
  { top: [92, 79], left: [58, 116], right: [132, 116], size: 0.42, faces: 4, k: 6 },
];
const range = (seed, sun, dark, light, down) => (r, pen) => {
  const line = down >= 1 ? null : ridge(r, [-4, 43 + 72 * down], [W + 4, 46 + 72 * down], 11, 2.2);
  for (const { k, ...m } of SIX) {
    const same = () => rng(seed * 100 + k),
      all = (ink) => pen.massifOf(same(), { ...m, base: 118, sun, ink, hatch: 0.35 });
    if (down >= 1) all(light);
    else {
      all(dark);
      if (m.top[1] < 43 + 72 * down) pen.within(poly([...line, [W + 4, -4], [-4, -4]]), () => all(light));
    }
  }
};
const base = (r, pen, far, near) => {
  const a = land(r, pen, 108, 105, far, 1.7, 9);
  firs(r, pen, a, far, { from: -2, high: [5, 10], gap: [3, 5.4] });
  const b = land(r, pen, 118, 114, near, 1.3, 9);
  firs(r, pen, b, near, { from: 58, high: [11, 22] });
};
const gold = { lit: "#FFF0CF", gold: "#FFCB78", half: "#E08A52", rock: "#A9493F", shade: "#C2604A", ice: "#F0A96C", deep: "#96403F" };
export const squads = {
  squad_workouts_50: print(
    "squad_workouts_50",
    350,
    [
      [0, "#081229"],
      [0.45, "#14265A"],
      [0.72, "#4C3A74"],
    ],
    (r, pen) => {
      stars(r, pen, 24, 40);
      range(41, -1, inks.night, { ...inks.dusk, lit: "#FF9C6E" }, 0.13)(r, pen);
      base(r, pen, "#122A52", "#0C1C3E");
      number(pen, "50");
    },
  ),
  squad_workouts_100: print(
    "squad_workouts_100",
    351,
    [
      [0, "#0E1C48"],
      [0.42, "#4A3A7C"],
      [0.7, "#E0685A"],
    ],
    (r, pen) => {
      stars(r, pen, 10, 28);
      sky(r, pen, [18, 30, 24], ["#E8765A", "#FFB57E"], { angle: -15, thick: [0.6, 1.3] });
      range(
        41,
        -1,
        { ...inks.dusk, lit: "#5B5794", gold: "#6D68A6", half: "#464483", ice: "#5C5FA0" },
        { ...inks.dusk, lit: "#FFB48A" },
        0.32,
      )(r, pen);
      base(r, pen, "#2A2B62", "#171B45");
      number(pen, "100");
    },
  ),
  squad_workouts_250: print(
    "squad_workouts_250",
    352,
    [
      [0, "#0B2550"],
      [0.42, "#1F6A92"],
      [0.72, "#F4B07C"],
    ],
    (r, pen) => {
      sky(r, pen, [16, 28, 36, 22], ["#FFC08A", "#F58A4B"], { angle: -18 });
      range(41, -1, { ...inks.snow, lit: "#5A97BF", gold: "#76ADCF", half: "#3A77A8", ice: "#5C9BC4" }, inks.snow, 0.56)(r, pen);
      base(r, pen, "#1B4B73", "#0D2744");
      number(pen, "250");
    },
  ),
  squad_workouts_500: print(
    "squad_workouts_500",
    353,
    [
      [0, "#1D5F90"],
      [0.4, "#79C0C6"],
      [0.7, "#FFE0AC"],
    ],
    (r, pen) => {
      sky(r, pen, [14, 26, 34], ["#FFF0D6", "#FFC58C"], { angle: -16 });
      pen(circle(61, 45, 17), "#FF7A33");
      range(41, -1, inks.noon, inks.noon, 1)(r, pen);
      base(r, pen, "#2A6E95", "#164A70");
      number(pen, "500");
    },
  ),
  squad_workouts_1000: print(
    "squad_workouts_1000",
    354,
    [
      [0, "#EE6C2E"],
      [0.36, "#FFAE4C"],
      [0.68, "#FFE6AC"],
    ],
    (r, pen) => {
      sky(r, pen, [12, 22, 32], ["#FFD48A", "#FFC163"], { angle: -14, len: [50, 96] });
      pen(circle(61, 46, 30), "#FFF6DD");
      range(41, -1, gold, gold, 1)(r, pen);
      base(r, pen, "#7C3340", "#3B1A2E");
      number(pen, "1,000", "#FFF1DF", 19);
    },
  ),
};
