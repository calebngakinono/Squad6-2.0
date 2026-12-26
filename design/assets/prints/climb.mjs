import {
  between,
  circle,
  clouds,
  cut,
  firs,
  inks,
  land,
  massif,
  mirror,
  number,
  pine,
  poly,
  print,
  ridge,
  ripples,
  sky,
  stars,
  sweep,
} from "../kit/ink.mjs";
const NAVY = "#0D2744";
export const climb = {
  // 1 · the valley before sunrise: one edge of the sun, one light on the summit far away.
  workouts_1: print(
    "workouts_1",
    101,
    [
      [0, "#081229"],
      [0.42, "#13204A"],
      [0.6, "#4A2A5C"],
      [0.7, "#C74B3C"],
    ],
    (r, pen) => {
      stars(r, pen, 26, 66);
      pen(sweep(r, -8, 84, 74, 1.1, -12, 3), "#E8643C");
      pen(circle(40, 107, 17), "#FF5A24");
      pen.massif({
        top: [87, 71],
        left: [58, 100],
        right: [128, 96],
        base: 104,
        ink: { ...inks.dusk, lit: "#FFB48A" },
        size: 0.36,
        rough: 2.2,
        faces: 5,
        hatch: 0.5,
      });
      land(r, pen, 98, 95, "#2B2350", 1.8, 10);
      land(r, pen, 100, 106, "#1B1D45", 1.6, 9);
      const g = land(r, pen, 112, 108, "#13193A", 1.4, 9);
      firs(r, pen, g, "#13193A", { from: 4, high: [5, 11], gap: [3, 6] });
      const f = land(r, pen, 121, 116, "#0E1B3C", 1.2, 9);
      firs(r, pen, f, "#0E1B3C", { from: 58, high: [13, 22] });
      number(pen, "1");
    },
  ),
  // 5 · the trail goes into the trees.
  workouts_5: print(
    "workouts_5",
    105,
    [
      [0, "#0B1A3D"],
      [0.36, "#2B2F6B"],
      [0.56, "#8C3F69"],
      [0.7, "#EC6B49"],
    ],
    (r, pen) => {
      stars(r, pen, 9, 34);
      sky(r, pen, [58, 70, 78, 50], ["#F7864F", "#FFB57E", "#F7864F"], { angle: -14, thick: [0.7, 1.6] });
      pen(circle(36, 82, 19), "#FF5A24");
      pen.massif({ top: [84, 52], left: [34, 96], right: [132, 88], base: 104, ink: inks.dusk, size: 0.56, faces: 6, hatch: 0.8 });
      land(r, pen, 90, 97, "#4A2F66", 1.8, 10);
      const a = land(r, pen, 99, 101, "#2E2A5B", 1.6, 9);
      firs(r, pen, a, "#2E2A5B", { from: -2, high: [6, 12], gap: [3, 5.5] });
      land(r, pen, 110, 108, "#1D2650", 1, 9);
      pen(
        "M80 107Q67 111 71 116Q80 121 66 126Q50 132 62 141Q66 146 64 154L100 154Q97 144 90 138Q78 131 88 125Q97 119 84 114Q76 111 81 107Z",
        "#E9A27C",
      );
      pen(
        [
          cut(70, 113, 77, 113.6, 0.5),
          cut(74, 120, 88, 119, 0.6),
          cut(63, 130, 78, 129, 0.7),
          cut(66, 143, 88, 141, 0.9),
          cut(70, 136, 82, 135, 0.6),
        ],
        "#A85C6E",
      );
      pen(
        [pine(r, 104, 146, 48, 0.4), pine(r, 116, 150, 58), pine(r, 93, 131, 27), pine(r, 58, 128, 24), pine(r, 47, 124, 19), pine(r, 39, 126, 23)],
        "#121D42",
      );
      pen(
        poly([
          [-4, 122],
          [20, 121],
          [46, 124],
          [58, 131],
          [60, 142],
          [62, 154],
          [-4, 154],
        ]),
        "#121D42",
      );
      number(pen, "5");
    },
  ),
  // 10 · the river, with the mountain at its head.
  workouts_10: print(
    "workouts_10",
    110,
    [
      [0, "#0A2147"],
      [0.4, "#17527C"],
      [0.62, "#3E90A0"],
      [0.74, "#F2B37A"],
    ],
    (r, pen) => {
      sky(r, pen, [40, 58, 66, 30, 74], ["#F9A067", "#FFD0A0", "#F58A4B"], { angle: -17 });
      pen(circle(33, 70, 18), "#FF5A24");
      pen.massif({ top: [76, 47], left: [16, 98], right: [134, 88], base: 106, ink: inks.snow, size: 0.66, faces: 6 });
      const a = land(r, pen, 96, 97, "#1F5C78", 2, 10);
      firs(r, pen, a, "#1F5C78", { from: -2, high: [6, 11], gap: [3, 5] });
      pen(
        poly([
          [-4, 104],
          [52, 103],
          [124, 101],
          [124, 154],
          [-4, 154],
        ]),
        "#174662",
      );
      const river =
        "M72 102Q50 106 62 110Q82 114 68 120Q42 128 66 138Q78 145 76 154L124 154L124 146Q100 142 92 134Q82 126 94 120Q104 113 82 109Q66 106 73 102Z";
      pen(river, "#7FD2DD");
      pen.within(river, () => {
        ripples(r, pen, 108, 150, 26, "#D8F3F1", { x: [58, 112], len: [6, 18], w: 0.6 });
        ripples(r, pen, 109, 150, 14, "#FFB98A", { x: [60, 100], len: [5, 14], w: 0.55 });
      });
      firs(
        r,
        pen,
        [
          [-4, 112],
          [56, 110],
        ],
        "#103452",
        { from: -2, to: 54, high: [12, 22], gap: [5, 8] },
      );
      pen([pine(r, 110, 132, 40), pine(r, 119, 138, 50), pine(r, 101, 124, 26)], "#103452");
      pen(
        poly([
          [-4, 116],
          [30, 113],
          [48, 117],
          [50, 124],
          [46, 131],
          [58, 139],
          [68, 146],
          [70, 154],
          [-4, 154],
        ]),
        "#0E2C4A",
      );
      number(pen, "10");
    },
  ),
  // 25 · the last trees before the rock.
  workouts_25: print(
    "workouts_25",
    125,
    [
      [0, "#0B2752"],
      [0.45, "#1C6390"],
      [0.75, "#59B2BE"],
    ],
    (r, pen) => {
      sky(r, pen, [30, 44, 58, 22, 66], ["#FFC08A", "#F58A4B"], { angle: -21 });
      pen(circle(88, 47, 19), "#FF5A24");
      pen.massif({ top: [48, 38], left: [-24, 104], right: [130, 100], base: 116, sun: 1, ink: inks.snow, size: 0.84, faces: 7 });
      const a = land(r, pen, 106, 103, "#2A6E95", 1.8, 9);
      firs(r, pen, a, "#23618A", { from: -3, high: [10, 17], gap: [3.4, 6] });
      const b = land(r, pen, 116, 113, "#174B73", 1.5, 9);
      firs(r, pen, b, "#174B73", { from: -3, high: [16, 26], gap: [5, 8.5] });
      pen([pine(r, 6, 150, 88), pine(r, 113, 150, 104), pine(r, 99, 152, 66), pine(r, -3, 150, 62)], NAVY);
      land(r, pen, 121, 124, NAVY, 1.2, 9);
      number(pen, "25");
    },
  ),
  // 50 · the high lake holds the mountain twice.
  workouts_50: print(
    "workouts_50",
    150,
    [
      [0, "#0E3266"],
      [0.32, "#2B7FA8"],
      [0.52, "#8FD0CB"],
      [0.56, "#FFD9A6"],
    ],
    (r, pen) => {
      sky(r, pen, [22, 34, 46, 14, 54], ["#FFE0B8", "#FFB27A"], { angle: -19 });
      pen(circle(35, 55, 17), "#FF6129");
      const shore = 88,
        face = [];
      const keep = (d, c) => {
        face.push([d, c]);
        pen(d, c);
      };
      for (const [color, d] of massif(r, { top: [74, 28], left: [6, 90], right: [132, 80], base: shore + 1, ink: inks.noon, size: 0.74, faces: 7 }))
        keep(d, color);
      const g = ridge(r, [-4, 82], [124, 80], 10, 1.4);
      const trees = [];
      for (let x = -2; x < 122; x += between(r, 3, 5.4)) if (x < 40 || x > 82) trees.push(pine(r, x, 87, between(r, 7, 14)));
      keep(
        poly(
          g
            .map(([x, y]) => [x, x > 38 && x < 84 ? 86.4 : y + 2])
            .concat([
              [124, shore],
              [-4, shore],
            ]),
        ),
        "#1D5C80",
      );
      keep(trees.join(""), "#1D5C80");
      pen(`M-4 ${shore}H124V154H-4Z`, "#3C93B0");
      const dim = {
        "#FFF6E3": "#BFE3DF",
        "#FFDFA6": "#E3CFA6",
        "#5EA6C8": "#4B9DB8",
        "#2A5B8C": "#235F86",
        "#3A7DB3": "#2F7FA3",
        "#A9E2EA": "#78C4CF",
        "#22527F": "#1D587D",
        "#1D5C80": "#174F70",
      };
      pen(circle(35, 116, 14.6), "#F0885A");
      for (const [d, c] of face) pen(mirror(d, shore, 0.86), dim[c] ?? c);
      ripples(r, pen, shore + 1.5, 150, 44, "#3C93B0", { len: [10, 40], w: 0.75 });
      ripples(r, pen, shore + 3, 150, 16, "#CFEFEA", { len: [6, 22], w: 0.45 });
      land(r, pen, 121, 133, "#123F61", 1.6, 9);
      pen([pine(r, 109, 140, 44), pine(r, 118, 146, 62), pine(r, 99, 138, 24)], "#123F61");
      number(pen, "50");
    },
  ),
  // 100 · under the face.
  workouts_100: print(
    "workouts_100",
    111,
    [
      [0, "#0A1F42"],
      [0.45, "#0F3E68"],
      [0.72, "#236C8C"],
    ],
    (r, pen) => {
      sky(r, pen, [36, 50, 62, 28, 74, 84, 56], ["#FFC08A", "#F58A4B", "#F58A4B"]);
      pen(circle(42, 60, 23), "#FF4F1E");
      pen.massif({ top: [79, 33], left: [-8, 112], right: [150, 96], base: 124, ink: inks.snow, size: 1 });
      const a = land(r, pen, 116, 108, "#1C4A73", 1.6, 9);
      firs(r, pen, a, "#1C4A73", { from: 2, high: [6, 11], gap: [3.2, 6] });
      const b = land(r, pen, 124, 117, NAVY, 1.3, 9);
      firs(r, pen, b, NAVY, { from: 56, high: [14, 28] });
      number(pen, "100");
    },
  ),
  // 250 · on the ridge, with the clouds below.
  workouts_250: print(
    "workouts_250",
    252,
    [
      [0, "#1A2A63"],
      [0.3, "#7A3F78"],
      [0.52, "#EC6A4E"],
      [0.72, "#FFC286"],
    ],
    (r, pen) => {
      sky(r, pen, [24, 34, 46, 54, 14, 62], ["#FFB07A", "#FFD8A8"], { angle: -18 });
      pen(circle(31, 60, 20), "#FFE3B0");
      pen.massif({ top: [16, 82], left: [-14, 100], right: [52, 104], base: 112, sun: 1, ink: inks.ember, size: 0.4, faces: 4, hatch: 0.5 });
      clouds(r, pen, 97, 11, 6, "#F9B58C", "#E98A72", "#FFE3BE");
      clouds(r, pen, 108, 12, 5, "#FFD3A6", "#F0A07E", "#FFF1DA");
      pen.massif({ top: [97, 24], left: [2, 146], right: [150, 74], base: 156, ink: inks.ember, size: 1.12, faces: 10, rough: 2.4 });
      pen(
        poly([
          [-4, 113],
          [9, 112],
          [20, 116],
          [33, 114],
          [47, 119],
          [60, 126],
          [74, 131],
          [88, 142],
          [102, 147],
          [112, 154],
          [-4, 154],
        ]),
        "#3A2350",
      );
      // Tracks along the crest, up to the top.
      const steps = [];
      for (let i = 0; i < 15; i++) {
        const t = i / 15,
          x = 24 + 66 * t,
          y = 124 - 90 * Math.pow(t, 1.08) + between(r, -0.6, 0.6);
        steps.push(cut(x, y, x + 2.4 * (1 - t * 0.6), y - 1.7 * (1 - t * 0.6), 0.75 * (1 - t * 0.55)));
      }
      pen(steps, "#6B3F70");
      number(pen, "250");
    },
  ),
  // 500 · above the clouds.
  workouts_500: print(
    "workouts_500",
    500,
    [
      [0, "#2F7FA8"],
      [0.34, "#9BD3CC"],
      [0.62, "#FFE1AE"],
    ],
    (r, pen) => {
      sky(r, pen, [16, 27, 38, 48], ["#FFF3DC", "#FFD29C"], { angle: -12 });
      pen(circle(80, 41, 21), "#FF7A33");
      pen.massif({ top: [22, 70], left: [-24, 104], right: [56, 104], base: 110, sun: 1, ink: inks.noon, size: 0.5, faces: 5, hatch: 0.6 });
      clouds(r, pen, 90, 9, 7, "#FFE9CB", "#F6BE90", "#FFF8EA");
      pen.massif({ top: [58, 46], left: [8, 118], right: [112, 112], base: 124, sun: 1, ink: inks.noon, size: 0.72, faces: 7 });
      clouds(r, pen, 105, 13, 6, "#FFF1DA", "#F4C49C", "#FFFFFF");
      pen.massif({ top: [108, 84], left: [80, 118], right: [140, 116], base: 124, sun: -1, ink: inks.noon, size: 0.36, faces: 4, hatch: 0.4 });
      clouds(r, pen, 118, 14, 5, "#8CC3CC", "#5E9FB4", "#CDEAE6");
      clouds(r, pen, 131, 13, 5, "#2D6E92", "#215877", "#5E9FB4");
      number(pen, "500");
    },
  ),
  // 1,000 · the top. Six stones, and the whole sun.
  workouts_1000: print(
    "workouts_1000",
    1000,
    [
      [0, "#F0722E"],
      [0.36, "#FFB04E"],
      [0.66, "#FFE3A3"],
    ],
    (r, pen) => {
      sky(r, pen, [14, 24, 34, 58, 68, 78], ["#FFD48A", "#FFC163"], { angle: -14, len: [50, 96] });
      pen(circle(60, 57, 37), "#FFF4D6");
      pen.massif({
        top: [14, 88],
        left: [-26, 112],
        right: [46, 112],
        base: 118,
        sun: 1,
        ink: { ...inks.ember, shade: "#C4664F", deep: "#A94F49", ice: "#DB8A64", half: "#E39A6C", rock: "#B55A4C" },
        size: 0.42,
        faces: 4,
        hatch: 0.5,
      });
      pen.massif({
        top: [106, 84],
        left: [72, 112],
        right: [146, 110],
        base: 118,
        sun: -1,
        ink: { ...inks.ember, shade: "#C4664F", deep: "#A94F49", ice: "#DB8A64", half: "#E39A6C", rock: "#B55A4C" },
        size: 0.42,
        faces: 4,
        hatch: 0.5,
      });
      clouds(r, pen, 111, 9, 7, "#FFD592", "#F2A25E", "#FFF1CC");
      pen.massif({
        top: [60, 82],
        left: [-14, 142],
        right: [134, 142],
        base: 156,
        ink: { lit: "#8A3B3E", gold: "#C25B41", half: "#5B2A44", rock: "#3B1D3C", shade: "#4A2341", ice: "#6E3246", deep: "#2E1735" },
        size: 1.02,
        faces: 9,
      });
      // Six stones, stacked by hand.
      const stones = [
        [8.4, 2.5],
        [6.9, 2.3],
        [5.9, 2.1],
        [4.6, 1.9],
        [3.5, 1.7],
        [2.3, 1.7],
      ];
      let y = 85.5;
      const s = [];
      for (const [w, h] of stones) {
        const j = between(r, -0.6, 0.6);
        s.push(
          `M${(60 + j - w).toFixed(1)} ${(y - h).toFixed(1)}Q${(60 + j - w * 0.9).toFixed(1)} ${(y - 2 * h).toFixed(1)} ${(60 + j).toFixed(1)} ${(y - 2 * h - 0.2).toFixed(1)}Q${(60 + j + w * 0.95).toFixed(1)} ${(y - 2 * h).toFixed(1)} ${(60 + j + w).toFixed(1)} ${(y - h).toFixed(1)}Q${(60 + j + w * 0.8).toFixed(1)} ${y.toFixed(1)} ${(60 + j).toFixed(1)} ${y.toFixed(1)}Q${(60 + j - w * 0.8).toFixed(1)} ${y.toFixed(1)} ${(60 + j - w).toFixed(1)} ${(y - h).toFixed(1)}Z`,
        );
        y -= 2 * h - 0.25;
      }
      pen(s, "#2E1735");
      pen(
        poly([
          [-4, 126],
          [30, 128],
          [58, 134],
          [84, 142],
          [96, 154],
          [-4, 154],
        ]),
        "#2E1735",
      );
      number(pen, "1,000", "#FFF1DF", 19);
    },
  ),
};
