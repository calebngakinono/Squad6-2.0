import { between, circle, cut, firs, inks, land, pine, poly, print, ridge, ripples, sliver, stars, sweep, W } from "../kit/ink.mjs";
const PALE = "#F8ECCB",
  MARK = "#E4D09C",
  LAMP = "#FFB04E";
const f = (v) => (Math.round(v * 10) / 10).toString();
/** The lit part of the moon. phase: 0 new, 0.5 full, 1 new again. */
export const lune = (x, y, q, phase) => {
  if (phase > 0.48 && phase < 0.52) return circle(x, y, q);
  const wax = phase < 0.5,
    c = Math.cos(2 * Math.PI * phase),
    rx = Math.abs(c) * q,
    out = wax ? 1 : 0,
    back = c > 0 ? 1 - out : out;
  return `M${f(x)} ${f(y - q)}A${f(q)} ${f(q)} 0 0 ${out} ${f(x)} ${f(y + q)}A${f(rx)} ${f(q)} 0 0 ${back} ${f(x)} ${f(y - q)}Z`;
};
const moon = (r, pen, x, y, q) => {
  pen(circle(x, y, q), PALE);
  const s = [];
  for (const [a, b, l, w] of [
    [-0.42, -0.3, 0.5, 0.1],
    [-0.1, -0.52, 0.42, 0.07],
    [0.1, -0.12, 0.62, 0.12],
    [-0.6, 0.1, 0.44, 0.09],
    [-0.28, 0.34, 0.7, 0.12],
    [0.18, 0.56, 0.34, 0.06],
    [0.3, 0.2, 0.36, 0.07],
    [-0.34, -0.06, 0.26, 0.05],
  ])
    s.push(cut(x + a * q, y + b * q, x + (a + l) * q, y + (b - l * 0.38) * q, w * q));
  pen(s, MARK);
};
const lamp = (pen, x, y, q = 1) => {
  pen(circle(x, y, 3.1 * q), LAMP, 0.28);
  pen(circle(x, y, 1.35 * q), "#FFE2A8");
};
const wisps = (r, pen, ys, color, angle = -9) => {
  for (const y of ys) pen(sweep(r, between(r, -14, 66), y, between(r, 44, 84), between(r, 0.6, 1.3), angle, 3), color);
};
const NIGHT = [
  [0, "#0A1030"],
  [0.45, "#1B2A66"],
  [0.75, "#40569B"],
];
// Wings up, neck stretched, flying up to the right.
export const goose = (x, y, s) => {
  const p = (list) => list.map(([a, b]) => `${f(x + a * s)} ${f(y + b * s)}`).join(" ");
  return [
    `M${p([[-0.6, 0.6]])}Q${p([
      [-2.2, -3.6],
      [-7, -4.6],
    ])}Q${p([
      [-3.6, -2.2],
      [-2.4, 1],
    ])}Z`,
    `M${p([[0.4, 0.3]])}Q${p([
      [-0.6, -4.2],
      [1.8, -7.6],
    ])}Q${p([
      [2.6, -3.4],
      [2.2, -0.2],
    ])}Z`,
    `M${p([[-4.4, 1.7]])}Q${p([
      [-0.4, -0.9],
      [3.2, -1.2],
    ])}Q${p([
      [5, -1.4],
      [6.6, -2.3],
    ])}Q${p([
      [7.6, -2.6],
      [7.5, -1.9],
    ])}Q${p([
      [5.6, -0.6],
      [3.4, 0.1],
    ])}Q${p([
      [0.4, 1.4],
      [-4.4, 1.7],
    ])}Z`,
  ];
};
export const months = {
  athlete_of_the_month: print("athlete_of_the_month", 401, NIGHT, (r, pen) => {
    stars(r, pen, 20, 70);
    moon(r, pen, 60, 52, 33);
    wisps(r, pen, [70, 40], "#7C8CC4");
    pen.massif({
      top: [63, 40],
      left: [-8, 124],
      right: [132, 122],
      base: 130,
      sun: -1,
      ink: { ...inks.night, lit: "#A9BFE4", gold: "#DCE4F5", half: "#5B78B4", ice: "#4A6AA8", shade: "#23397A", deep: "#16265A", rock: "#1B2D66" },
      size: 0.98,
      faces: 8,
    });
    lamp(pen, 55.6, 62, 1.15);
    const a = land(r, pen, 118, 110, "#152250", 1.6, 9);
    firs(r, pen, a, "#152250", { from: 50, high: [10, 22] });
    land(r, pen, 124, 121, "#0E1738", 1.2, 9);
  }),
  squad_of_the_month: print("squad_of_the_month", 402, NIGHT, (r, pen) => {
    stars(r, pen, 16, 46);
    moon(r, pen, 78, 46, 27);
    wisps(r, pen, [62, 34], "#7C8CC4");
    const ink = {
      ...inks.night,
      lit: "#A9BFE4",
      gold: "#DCE4F5",
      half: "#5B78B4",
      ice: "#4A6AA8",
      shade: "#23397A",
      deep: "#16265A",
      rock: "#1B2D66",
    };
    pen.massif({
      top: [100, 62],
      left: [54, 120],
      right: [150, 116],
      base: 126,
      sun: -1,
      ink: { ...ink, lit: "#7F9ACB", gold: "#A9BFE4" },
      size: 0.6,
      faces: 5,
    });
    pen.massif({ top: [44, 55], left: [-22, 122], right: [104, 124], base: 130, sun: 1, ink, size: 0.84, faces: 8 });
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      lamp(pen, 97 - 43 * t, 113 - 44 * Math.pow(t, 0.94) + (i % 2 ? 0.8 : -0.8), 1.1 - t * 0.3);
    }
    const a = land(r, pen, 116, 119, "#152250", 1.6, 9);
    firs(r, pen, a, "#152250", { from: -2, to: 46, high: [8, 18] });
    land(r, pen, 124, 123, "#0E1738", 1.2, 9);
  }),
  most_consistent: print(
    "most_consistent",
    403,
    [
      [0, "#0A1534"],
      [0.5, "#17406E"],
      [0.8, "#3A8197"],
    ],
    (r, pen) => {
      stars(r, pen, 14, 26);
      for (let i = 0; i < 7; i++) {
        const t = i / 6,
          a = Math.PI * (1.02 - t * 1.04),
          x = 60 + Math.cos(a) * 49,
          y = 84 - Math.sin(a) * 55,
          q = 5.6 + Math.sin(Math.PI * t) * 5.4;
        pen(circle(x, y, q), "#1F4F7E");
        pen(lune(x, y, q, 0.09 + t * 0.82), PALE);
      }
      pen.massif({
        top: [60, 74],
        left: [4, 116],
        right: [116, 116],
        base: 122,
        sun: -1,
        ink: { ...inks.snow, lit: "#BFDDE6", gold: "#EDF3EF", half: "#4F8FB4", ice: "#4E93B4", shade: "#22577F", deep: "#174061", rock: "#1C4A70" },
        size: 0.62,
        faces: 6,
      });
      const a = land(r, pen, 112, 109, "#16405F", 1.6, 9);
      firs(r, pen, a, "#16405F", { from: -2, high: [8, 16], gap: [4, 7] });
      land(r, pen, 122, 119, "#0D2A44", 1.2, 9);
    },
  ),
  most_improved: print(
    "most_improved",
    404,
    [
      [0, "#0D1238"],
      [0.48, "#3A2C70"],
      [0.78, "#8A4A80"],
    ],
    (r, pen) => {
      stars(r, pen, 18, 60);
      for (const [x, y, q, p] of [
        [22, 86, 7, 0.13],
        [49, 61, 11, 0.27],
        [85, 34, 18, 0.5],
      ]) {
        pen(circle(x, y, q), "#4B3B82");
        p === 0.5 ? moon(r, pen, x, y, q) : pen(lune(x, y, q, p), PALE);
      }
      const g = [
        [-4, 114],
        [8, 111],
        [20, 109],
        [31, 102],
        [43, 99],
        [55, 89],
        [66, 86],
        [79, 73],
        [90, 69],
        [103, 56],
        [112, 53],
        [124, 42],
      ];
      pen(
        poly(
          g.concat([
            [124, 154],
            [-4, 154],
          ]),
        ),
        "#5A4A92",
      );
      const s = [],
        d = [];
      for (let i = 1; i < 11; i++) {
        const [x, y] = g[i];
        s.push(sliver(r, x - 1, y + 2, 9, 26 + i * 2.4, 2.2 + i * 0.12, 3));
        d.push(sliver(r, x + 4, y + 5, 12, 34 + i * 2.6, 1.9, 3));
      }
      pen(s, "#8C7BC0");
      pen(d, "#37306E");
      pen(
        g.slice(0, -1).map(([x, y], i) => cut(x, y + 0.2, g[i + 1][0], g[i + 1][1] + 0.2, 0.75)),
        "#F3D9C4",
      );
      const a = land(r, pen, 120, 112, "#241F52", 1.5, 9);
      firs(r, pen, a, "#241F52", { from: 48, high: [9, 20] });
      land(r, pen, 125, 124, "#17163C", 1.1, 9);
    },
  ),
  most_improved_squad: print(
    "most_improved_squad",
    405,
    [
      [0, "#101A48"],
      [0.45, "#3B4A92"],
      [0.78, "#C77C86"],
    ],
    (r, pen) => {
      stars(r, pen, 12, 40);
      moon(r, pen, 74, 50, 32);
      wisps(r, pen, [84, 24], "#8F9AD0", -14);
      pen(
        [
          [91, 30, 1.25],
          [76, 39, 1.12],
          [98, 46, 1.12],
          [61, 49, 1],
          [103, 63, 1],
          [46, 60, 0.9],
        ].flatMap(([x, y, s]) => goose(x, y, s)),
        "#0E1738",
      );
      pen.massif({ top: [26, 86], left: [-24, 116], right: [80, 116], base: 122, sun: 1, ink: inks.dusk, size: 0.44, faces: 5, hatch: 0.6 });
      pen.massif({ top: [104, 92], left: [62, 116], right: [146, 114], base: 122, sun: -1, ink: inks.dusk, size: 0.38, faces: 4, hatch: 0.6 });
      const a = land(r, pen, 112, 111, "#262B62", 1.6, 9);
      firs(r, pen, a, "#262B62", { from: -2, high: [6, 13], gap: [3.4, 6] });
      land(r, pen, 121, 120, "#141A42", 1.2, 9);
    },
  ),
  unbroken_squad: print(
    "unbroken_squad",
    406,
    [
      [0, "#0B1233"],
      [0.5, "#1F3068"],
      [0.8, "#4C5E9E"],
    ],
    (r, pen) => {
      stars(r, pen, 18, 50);
      moon(r, pen, 60, 34, 19);
      land(r, pen, 104, 98, "#2B3F7C", 2, 9);
      land(r, pen, 112, 110, "#1D2C60", 1.5, 9);
      pen([pine(r, 7, 134, 104), pine(r, 113, 134, 112)], "#0E1738");
      const at = (t) => [10 + 100 * t, 62 + 60 * t * (1 - t) * 1.32 - 4 * t],
        rope = [];
      for (let i = 0; i < 24; i++) {
        const a = at(i / 24),
          b = at((i + 1) / 24);
        rope.push(
          cut(a[0], a[1], b[0], b[1], 0.42),
          cut((a[0] + b[0]) / 2 - 1.6, (a[1] + b[1]) / 2 - 0.2, (a[0] + b[0]) / 2 + 1.6, (a[1] + b[1]) / 2 + 0.2, 0.42),
        );
      }
      pen(rope, "#C9B79C");
      const body = [],
        caps = [],
        glow = [],
        cuts = [];
      for (let i = 0; i < 6; i++) {
        const [x, y0] = at((i + 0.8) / 6.6),
          y = y0 + 1.6,
          w = 5,
          h = 13;
        glow.push(circle(x, y + 7.4, 10.5));
        body.push(
          `M${f(x - w * 0.62)} ${f(y + 1.4)}Q${f(x - w * 1.25)} ${f(y + h * 0.5)} ${f(x - w * 0.62)} ${f(y + h)}L${f(x + w * 0.62)} ${f(y + h)}Q${f(x + w * 1.25)} ${f(y + h * 0.5)} ${f(x + w * 0.62)} ${f(y + 1.4)}Z`,
        );
        caps.push(
          poly([
            [x - 3.3, y],
            [x + 3.3, y],
            [x + 3.3, y + 1.7],
            [x - 3.3, y + 1.7],
          ]),
          poly([
            [x - 3.3, y + h - 0.5],
            [x + 3.3, y + h - 0.5],
            [x + 3.3, y + h + 1.2],
            [x - 3.3, y + h + 1.2],
          ]),
          cut(x, y - 1.8, x, y + 0.8, 0.4),
        );
        for (const q of [0.3, 0.52, 0.74]) cuts.push(cut(x - w * 0.9, y + h * q, x + w * 0.9, y + h * q, 0.36));
      }
      pen(glow, LAMP, 0.16);
      pen(body, "#FFB956");
      pen(cuts, "#E37A2F");
      pen(caps, "#5A2A2E");
      land(r, pen, 124, 122, "#0E1738", 1.2, 9);
    },
  ),
  rookie_of_the_month: print(
    "rookie_of_the_month",
    407,
    [
      [0, "#0A1534"],
      [0.5, "#1D4D7A"],
      [0.8, "#6CB0B4"],
    ],
    (r, pen) => {
      stars(r, pen, 22, 66);
      pen(circle(80, 40, 20), "#1B4470");
      pen(lune(80, 40, 20, 0.115), PALE);
      land(r, pen, 98, 90, "#4C94AC", 2.2, 9);
      land(r, pen, 104, 101, "#86C1CC", 1.8, 9);
      const g = land(r, pen, 109, 104, "#E4F1F4", 1.2, 8);
      void g;
      const s = [];
      for (let i = 0; i < 14; i++) {
        const x = between(r, -6, 104),
          y = between(r, 110, 120);
        s.push(cut(x, y, x + between(r, 10, 26), y - 1, 0.6));
      }
      pen(s, "#A9D3E2");
      pen(sliver(r, 48, 111, -26, 8, 2.2, 2), "#A9D3E2");
      pen(pine(r, 52, 112, 27), "#1E6B4A");
      pen([cut(53, 90, 57, 95, 0.5), cut(53, 95, 58, 101, 0.55), cut(53, 100, 59, 107, 0.6)], "#6DB45F");
      land(r, pen, 121, 119, "#123B63", 1.2, 9);
    },
  ),
  perfect_month: print(
    "perfect_month",
    408,
    [
      [0, "#0B1233"],
      [0.42, "#24407F"],
      [0.6, "#6F8FC4"],
    ],
    (r, pen) => {
      stars(r, pen, 18, 36);
      moon(r, pen, 60, 42, 24);
      wisps(r, pen, [58, 26], "#8FA6D6", -6);
      const shore = 72;
      const g = ridge(r, [-4, 66], [W + 4, 64], 12, 2.6);
      pen(
        poly(
          g.concat([
            [W + 4, shore],
            [-4, shore],
          ]),
        ),
        "#1A2B60",
      );
      pen(`M-4 ${shore}H124V154H-4Z`, "#2C4988");
      pen(
        poly(
          g
            .map(([x, y]) => [x, shore + (shore - y) * 0.8])
            .concat([
              [W + 4, shore],
              [-4, shore],
            ]),
        ),
        "#182858",
      );
      pen(circle(60, 99, 24), "#E9DDBB");
      ripples(r, pen, 77, 123, 32, "#2C4988", { x: [30, 90], len: [10, 40], w: 0.85 });
      ripples(r, pen, 76, 126, 16, "#7F9ACB", { len: [6, 20], w: 0.4 });
      pen([pine(r, 5, 88, 42), pine(r, 116, 90, 52), pine(r, 104, 86, 24), pine(r, 17, 85, 20)], "#101B45");
      pen(
        poly([
          [-4, 125],
          [16, 123],
          [40, 127],
          [66, 126],
          [92, 129],
          [124, 125],
          [124, 154],
          [-4, 154],
        ]),
        "#101B45",
      );
    },
  ),
};
export const special = {
  founding_athlete: print(
    "founding_athlete",
    501,
    [
      [0, "#0C4A5C"],
      [0.4, "#22A08E"],
      [0.68, "#A9F0DC"],
    ],
    (r, pen) => {
      for (const y of [20, 32, 42, 54])
        pen(sweep(r, between(r, -14, 50), y, between(r, 50, 86), between(r, 0.7, 1.7), -17, 4), y % 3 ? "#D7FBEF" : "#7FE3CC");
      pen(circle(80, 60, 19), "#FFF6DD");
      const ink = { lit: "#F4FFFB", gold: "#D2FBEE", half: "#58BFB3", rock: "#14606A", shade: "#2A8E90", ice: "#8FE3D6", deep: "#155D68" };
      pen.massif({ top: [104, 58], left: [58, 98], right: [150, 96], base: 104, sun: -1, ink, size: 0.5, faces: 5 });
      pen.massif({ top: [26, 66], left: [-24, 98], right: [74, 100], base: 104, sun: 1, ink, size: 0.44, faces: 5 });
      pen(
        poly(
          ridge(r, [-4, 97], [W + 4, 90], 8, 1.3).concat([
            [W + 4, 154],
            [-4, 154],
          ]),
        ),
        "#F1FFFA",
      );
      const s = [];
      for (let i = 0; i < 18; i++) {
        const x = between(r, -10, 100),
          y = between(r, 100, 124);
        s.push(cut(x, y, x + between(r, 14, 34), y - between(r, 0, 2), between(r, 0.4, 0.9)));
      }
      pen(s, "#BDEBE0");
      // One line of tracks, from here to the sun.
      const steps = [];
      for (let i = 0; i < 17; i++) {
        const t = i / 16,
          k = Math.pow(1 - t, 1.5),
          y = 95.5 + 32 * k,
          x = 81 + 14 * Math.sin(t * 5.2 + 0.4) * k + (i % 2 ? 1 : -1) * (0.35 + 2.7 * k),
          q = 0.35 + 2.4 * k;
        steps.push(
          `M${f(x - q * 0.62)} ${f(y)}Q${f(x - q * 0.7)} ${f(y - q * 1.5)} ${f(x + q * 0.1)} ${f(y - q * 1.6)}Q${f(x + q * 0.85)} ${f(y - q * 1.3)} ${f(x + q * 0.6)} ${f(y)}Q${f(x + q * 0.1)} ${f(y + q * 0.7)} ${f(x - q * 0.62)} ${f(y)}Z`,
        );
      }
      pen(steps, "#1E7F84");
      pen(
        poly([
          [-4, 121],
          [18, 119],
          [42, 122.5],
          [70, 124.5],
          [96, 122],
          [124, 123.5],
          [124, 154],
          [-4, 154],
        ]),
        "#0C4A5C",
      );
    },
  ),
};
