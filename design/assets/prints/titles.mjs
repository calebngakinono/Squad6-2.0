import { between, circle, cut, firs, H, heightAt, inks, land, poly, print, ripples, sky, sliver, stars, W } from "../kit/ink.mjs";
const f = (v) => (Math.round(v * 10) / 10).toString();
// ---- The four seasons as places, each with its own sun. The cup covers the middle, so the scene lives at the sides.
const roll = (r, y, humps, amp) => {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const x = -4 + (W + 8) * (i / 24);
    pts.push([x, y - amp * Math.sin(humps[0] + (x / W) * humps[1]) + between(r, -0.25, 0.25)]);
  }
  return pts;
};
const field = (r, pen, pts, color, mark, lean, k = 9) => {
  pen(
    poly(
      pts.concat([
        [W + 4, H + 4],
        [-4, H + 4],
      ]),
    ),
    color,
  );
  const c = [];
  for (let i = 0; i < k; i++) {
    const x = between(r, 2, 112),
      y = heightAt(pts, x) + between(r, 1.2, 4);
    c.push(cut(x, y, x + lean * between(r, 8, 20), y + between(r, 8, 18), between(r, 0.5, 1.3)));
  }
  pen(c, mark);
};
const blossom = (x, y, s, turn = 0) => {
  const p = [];
  for (let i = 0; i < 5; i++) {
    const a = turn + (i / 5) * Math.PI * 2,
      cx = x + Math.cos(a) * s * 0.62,
      cy = y + Math.sin(a) * s * 0.62;
    p.push(circle(cx, cy, s * 0.46));
  }
  return p;
};
const LEAF = [
  [0, -1],
  [0.17, -0.6],
  [0.36, -0.72],
  [0.3, -0.26],
  [0.6, -0.5],
  [0.68, -0.33],
  [1, -0.4],
  [0.86, -0.12],
  [1.02, 0.03],
  [0.5, 0.31],
  [0.56, 0.48],
  [0.07, 0.4],
  [0.05, 1.02],
];
const maple = (x, y, s, turn) => {
  const c = Math.cos(turn),
    q = Math.sin(turn),
    all = LEAF.concat(
      LEAF.slice(1)
        .reverse()
        .map(([a, b]) => [-a, b]),
    );
  return poly(all.map(([a, b]) => [x + (a * c - b * q) * s, y + (a * q + b * c) * s]));
};
export const places = {
  winter: {
    sun: "#FF4F1E",
    sky: [
      [0, "#0A1F42"],
      [0.45, "#0F3E68"],
      [0.75, "#2B7A97"],
    ],
    ground: "#0D2744",
    rock: ["#2F6C9C", "#4C93BE", "#1C4A73"],
    draw: (r, pen) => {
      stars(r, pen, 8, 26);
      sky(r, pen, [28, 44, 60, 74], ["#FFC08A", "#F58A4B"]);
      return () => {
        pen.massif({ top: [100, 52], left: [44, 112], right: [152, 100], base: 118, ink: inks.snow, size: 0.62, faces: 6 });
        pen.massif({ top: [14, 62], left: [-34, 104], right: [66, 112], base: 118, sun: 1, ink: inks.snow, size: 0.52, faces: 5 });
        const a = land(r, pen, 109, 106, "#1C4A73", 1.6, 9);
        firs(r, pen, a, "#1C4A73", { from: -2, high: [7, 14], gap: [3.4, 6] });
      };
    },
  },
  spring: {
    sun: "#FFB23F",
    sky: [
      [0, "#14284F"],
      [0.42, "#4A5F86"],
      [0.72, "#F5A878"],
    ],
    ground: "#123F35",
    rock: ["#3C8C63", "#6DB45F", "#1F5E4B"],
    draw: (r, pen) => {
      sky(r, pen, [30, 44, 58, 70], ["#F79A6E", "#FFC79A"], { angle: -24 });
      return () => {
        pen.massif({ top: [18, 74], left: [-20, 100], right: [60, 100], base: 104, sun: 1, ink: inks.noon, size: 0.36, faces: 4, hatch: 0.5 });
        field(r, pen, roll(r, 96, [2.4, 3.4], 9), "#4FA25A", "#7CC26A", -0.6);
        field(r, pen, roll(r, 103, [5.4, 3], 7), "#8CCB6B", "#C5E07A", 0.8, 10);
        field(r, pen, roll(r, 111, [1.2, 4], 4), "#3B8C57", "#6DB45F", 0.6, 8);
        pen([cut(126, 22, 88, 33, 1), cut(108, 26, 96, 14, 0.7), cut(126, 40, 104, 44, 0.8)], "#5A3A3C");
        const bl = [
          [90, 32, 4.6],
          [99, 27, 5.4],
          [97, 14, 4.4],
          [109, 23, 5.8],
          [106, 43, 4.8],
          [116, 37, 5.6],
          [115, 17, 4.4],
        ];
        pen(
          bl.flatMap(([x, y, s], i) => blossom(x, y, s, i)),
          "#FFB9AE",
        );
        pen(
          bl.map(([x, y, s]) => circle(x, y, s * 0.26)),
          "#E0605E",
        );
        pen(
          [
            [84, 50],
            [73, 38],
            [92, 62],
            [110, 58],
          ].map(([x, y], i) => sliver(r, x, y, 2.4, 1.6 + i * 0.3, 0.8, 1)),
          "#FFB9AE",
        );
      };
    },
  },
  summer: {
    sun: "#FF5F45",
    sky: [
      [0, "#16285A"],
      [0.4, "#8A4C78"],
      [0.62, "#F77F52"],
      [0.72, "#FFCB7D"],
    ],
    ground: "#10304C",
    rock: ["#B85C36", "#E08A4C", "#7E3A34"],
    draw: (r, pen) => {
      sky(r, pen, [22, 36, 50, 62], ["#FF9A62", "#FFCB92"], { angle: -22 });
      return () => {
        pen("M-4 88H124V154H-4Z", "#1F7F9C");
        ripples(r, pen, 89, 118, 26, "#7FD6D6", { w: 0.7 });
        ripples(r, pen, 89, 116, 12, "#FFD08A", { x: [44, 78], len: [6, 16], w: 0.8 });
        pen(
          poly([
            [126, 58],
            [118, 57],
            [110, 61],
            [104, 62],
            [99, 69],
            [95, 71],
            [91, 82],
            [86, 86],
            [84, 96],
            [78, 101],
            [74, 108],
            [126, 110],
          ]),
          "#D9783F",
        );
        pen(
          [
            sliver(r, 111, 62, -5, 36, 3, 3),
            sliver(r, 101, 70, -7, 30, 2.6, 3),
            sliver(r, 119, 60, -3, 42, 3.4, 3),
            sliver(r, 92, 84, -6, 20, 2.2, 2),
          ],
          "#8A3F36",
        );
        pen([sliver(r, 106, 63, -5, 26, 1.7, 2), sliver(r, 97, 72, -6, 24, 1.6, 2), sliver(r, 115, 60, -3, 30, 1.7, 2)], "#FFB46A");
        pen(
          [
            cut(122, 61, 111, 46, 0.9),
            cut(114, 50, 105, 44, 0.7),
            cut(117, 54, 126, 42, 0.7),
            "M94 45Q99 38 108 40Q114 35 122 38Q128 40 130 45Q120 42 113 45Q103 43 94 45Z",
            "M108 51Q115 45 127 48L128 53Q117 50 108 51Z",
          ],
          "#1D3B40",
        );
        pen(
          poly([
            [-6, 97],
            [4, 96],
            [9, 101],
            [18, 103],
            [24, 109],
            [-6, 110],
          ]),
          "#A9502F",
        );
        pen([sliver(r, 5, 98, 3, 10, 1.6, 2)], "#FFB46A");
        const foam = [];
        for (let i = 0; i < 16; i++) {
          const x = between(r, 58, 112),
            y = between(r, 104, 112);
          foam.push(cut(x, y, x + between(r, 6, 15), y - between(r, 1, 4), between(r, 0.7, 1.6), 1));
        }
        for (let i = 0; i < 9; i++) {
          const x = between(r, -6, 24),
            y = between(r, 107, 113);
          foam.push(cut(x, y, x + between(r, 6, 13), y - between(r, 0, 2), between(r, 0.6, 1.3), 0.8));
        }
        pen(foam, "#F3FBF7");
      };
    },
  },
  fall: {
    sun: "#FFC02E",
    sky: [
      [0, "#111C4A"],
      [0.42, "#4C3472"],
      [0.64, "#D9545A"],
      [0.76, "#FFA45C"],
    ],
    ground: "#2B1838",
    rock: ["#8A3340", "#D9582F", "#571F3C"],
    draw: (r, pen) => {
      sky(r, pen, [24, 38, 50, 62], ["#E8694F", "#FFA76B"], { angle: -20 });
      return () => {
        const violet = { lit: "#D9C3E6", gold: "#F0D9DE", half: "#8D74B4", rock: "#4A3A7C", shade: "#6A549A", ice: "#A28CC6", deep: "#4A3A7C" };
        pen.massif({ top: [94, 62], left: [48, 104], right: [140, 98], base: 106, ink: violet, size: 0.46, faces: 5 });
        pen.massif({ top: [20, 68], left: [-22, 98], right: [64, 104], base: 106, sun: 1, ink: violet, size: 0.4, faces: 5 });
        const grove = (y1, y2, k, size, color, mark) => {
          const c = [],
            t = [],
            m = [];
          for (let i = 0; i < k; i++) {
            const u = (i + 0.5) / k,
              x = -4 + 128 * u + between(r, -2, 2),
              y = y1 + (y2 - y1) * u + between(r, -1.4, 1.4),
              s = size * between(r, 0.8, 1.2);
            c.push(
              `M${f(x - s)} ${f(y)}Q${f(x - s * 1.15)} ${f(y - s * 1.1)} ${f(x - s * 0.3)} ${f(y - s * 1.75)}Q${f(x + s * 0.3)} ${f(y - s * 2.1)} ${f(x + s * 0.8)} ${f(y - s * 1.2)}Q${f(x + s * 1.3)} ${f(y - s * 0.4)} ${f(x + s * 0.9)} ${f(y + s * 0.3)}Z`,
            );
            t.push(cut(x, y - s * 0.6, x, y + s * 1.5, s * 0.13));
            m.push(cut(x - s * 0.5, y - s * 0.4, x + s * 0.3, y - s * 1.3, s * 0.16), cut(x, y, x + s * 0.7, y - s * 0.7, s * 0.14));
          }
          pen(c, color);
          pen(m, mark);
          pen(t, "#F3DCC0");
        };
        land(r, pen, 100, 97, "#A8323A", 1.2, 9);
        grove(99, 95, 15, 5.4, "#F2A233", "#FFD06B");
        grove(107, 103, 13, 6.2, "#D9502F", "#F58A4B");
        land(r, pen, 112, 109, "#8A2B3A", 1.4, 9);
        pen([cut(128, 4, 97, 25, 0.9), cut(112, 15, 90, 13, 0.6), cut(127, 36, 104, 42, 0.8)], "#3B1A2E");
        pen([maple(97, 32, 8.6, 0.5), maple(112, 22, 10.4, -0.25), maple(104, 47, 7.6, 0.9), maple(118, 41, 7.8, -0.5)], "#E23B2E");
        pen([maple(87, 15, 7.4, 1.2)], "#F07A2C");
        pen([maple(20, 42, 5, 0.9), maple(33, 24, 4, -0.7)], "#F2A233");
      };
    },
  },
};
// ---- The cups. Turned metal, in flat inks: every part is a pair of outlines around the middle.
export const metals = {
  1: { glint: "#FFF7DC", top: "#FFE08A", mid: "#F2B33C", deep: "#B8741F", line: "#7A4513" },
  2: { glint: "#FFFFFF", top: "#E6EEF4", mid: "#A9BCCB", deep: "#6C8296", line: "#3E5268" },
  3: { glint: "#FFE9D2", top: "#F2B584", mid: "#CF7D48", deep: "#8E4A2A", line: "#5A2B1B" },
};
/** The same cup before anybody has won it: no sun on it yet. */
export const unlit = { glint: "#4A6480", top: "#2B435C", mid: "#1D3349", deep: "#12263A", line: "#0A1828" };
const smooth = (pts, k = 7) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[i],
      c = pts[i + 1],
      d = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k,
        h = (u) =>
          0.5 * (2 * b[u] + (c[u] - a[u]) * t + (2 * a[u] - 5 * b[u] + 4 * c[u] - d[u]) * t * t + (3 * b[u] - a[u] - 3 * c[u] + d[u]) * t * t * t);
      out.push([h(0), Math.max(0.2, h(1))]);
    }
  }
  out.push(pts.at(-1));
  return out;
};
/** The part of a turned shape between two places across its front (-1 left edge, 1 right edge). */
const facet = (profile, u1, u2, wob = () => 0) =>
  poly(profile.map(([y, w]) => [60 + u1 * w + wob(), y]).concat([...profile].reverse().map(([y, w]) => [60 + u2 * w + wob(), y])));
const band = (pts, w) => {
  const L = [],
    R = [];
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = -(b[1] - a[1]) / l,
      ny = (b[0] - a[0]) / l,
      q = typeof w === "function" ? w(i / (pts.length - 1)) : w;
    L.push([x + nx * q, y + ny * q]);
    R.push([x - nx * q, y - ny * q]);
  });
  return poly(L.concat(R.reverse()));
};
const bez = (a, b, c, d, k = 16) =>
  Array.from({ length: k + 1 }, (_, i) => {
    const t = i / k,
      u = 1 - t;
    return [0, 1].map((j) => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t * t * t * d[j]);
  });
const flip = (pts) => pts.map(([x, y]) => [120 - x, y]);
const FORMS = {
  city: {
    bowl: [
      [45, 21],
      [49, 20.4],
      [58, 19.4],
      [67, 16.4],
      [74, 10.8],
      [78.5, 5],
    ],
    stem: [
      [78, 4.6],
      [81, 3],
      [84, 3.4],
      [86, 5.6],
      [88, 3.4],
      [92, 3],
      [96, 6],
      [99, 12],
    ],
    foot: [99, 15, 104],
    rim: 45,
    handles: [
      [
        [78.5, 49],
        [95, 44],
        [95, 66],
        [74.5, 69],
      ],
    ],
  },
  national: {
    bowl: [
      [39, 19],
      [44, 18.6],
      [54, 18.4],
      [64, 17],
      [73, 12.4],
      [78.5, 5],
    ],
    stem: [
      [78, 4.6],
      [81, 3],
      [84, 3.4],
      [86, 5.6],
      [88, 3.4],
      [92, 3],
      [96, 6],
      [99, 12],
    ],
    foot: [99, 15.5, 104],
    rim: 39,
    handles: [
      [
        [77, 43],
        [97, 34],
        [98, 62],
        [75, 68],
      ],
    ],
    lid: [
      [39, 19.8],
      [36, 17],
      [32, 10.5],
      [30, 5],
      [29, 3.4],
    ],
  },
};
const METAL = { glint: "glint", top: "top", mid: "mid", deep: "deep", line: "line" };
/** How far the dark key line reaches past the metal. */
const KEY = 0.75;
/** A cup without its metal: every shape names the tone it wants, and the app fills in gold, silver or bronze. */
export const cup = (form, squad) => () =>
  print(form, 77, [], (r, pen) => {
    const m = METAL,
      F = FORMS[form],
      bowl = smooth(F.bowl),
      stem = smooth(F.stem, 5),
      wob = () => between(r, -0.14, 0.14);
    const ears = F.handles.flatMap(([a, b, c, d]) => {
      const p = bez(a, b, c, d);
      return [p, flip(p)];
    });
    const wider = (profile) => profile.map(([y, w]) => [y, w + KEY]);
    const [footTop, footWide, footEnd] = F.foot;
    pen(
      [
        ...ears.map((p) => band(p, (t) => 2.5 + KEY - Math.abs(t - 0.45) * 1.3)),
        facet(wider(bowl), -1, 1),
        facet(wider(stem), -1, 1),
        facet(wider([[F.rim - 1.6 - KEY, F.bowl[0][1] + 0.9], [F.rim + 1.6, F.bowl[0][1] + 0.7]]), -1, 1),
        facet(wider([[footTop - KEY, footWide], [footEnd, footWide + 1.4]]), -1, 1),
        ...(F.lid ? [facet(wider(smooth(F.lid, 5)), -1, 1), poly([[60, 15.6], [64, 22], [65.6, 23.8], [68.6, 30], [51.4, 30], [54.8, 24], [56.2, 22.8]])] : []),
      ],
      m.line,
    );
    pen(
      ears.map((p) => band(p, (t) => 2.5 - Math.abs(t - 0.45) * 1.3)),
      m.deep,
    );
    pen(
      ears.map((p, i) =>
        band(
          p.slice(1, 13).map(([x, y]) => [x + (i % 2 ? 0.7 : -0.7), y - 0.7]),
          0.85,
        ),
      ),
      m.top,
    );
    if (F.lid) {
      const lid = smooth(F.lid, 5);
      pen(facet(lid, -1, 1), m.mid);
      pen([facet(lid, -0.78, -0.3, wob)], m.top);
      pen([facet(lid, 0.42, 1, wob)], m.deep);
      pen(
        poly([
          [60, 17],
          [63, 22.4],
          [64.6, 24],
          [67.4, 30],
          [52.6, 30],
          [55.8, 24.6],
          [57.2, 23.4],
        ]),
        m.mid,
      );
      pen(
        poly([
          [60, 17],
          [59.2, 22],
          [60.4, 25],
          [59.4, 30],
          [52.6, 30],
          [55.8, 24.6],
          [57.2, 23.4],
        ]),
        m.glint,
      );
    }
    pen([facet(stem, -1, 1)], m.mid);
    pen([facet(stem, -0.7, -0.2, wob)], m.top);
    pen([facet(stem, 0.4, 1, wob)], m.deep);
    pen(facet(bowl, -1, 1), m.mid);
    if (squad) {
      // Six lobes, one for each person.
      const edge = [-1, -0.8, -0.44, 0, 0.44, 0.8, 1],
        low = bowl.filter(([y]) => y > F.rim + 9);
      for (let i = 0; i < 6; i++) {
        const a = edge[i],
          b = edge[i + 1],
          c = (q) => a + (b - a) * q;
        pen(facet(low, c(0.1), c(0.44), wob), i < 4 ? m.top : m.mid);
        pen(facet(low, c(0.7), c(1), wob), i < 2 ? m.deep : m.deep);
        if (i === 1 || i === 2) pen(facet(low.slice(1, -6), c(0.2), c(0.32), wob), m.glint);
      }
      const collar = bowl.filter(([y]) => y <= F.rim + 9.6);
      pen([facet(collar, -0.84, -0.42, wob)], m.top);
      pen([facet(collar, -0.7, -0.58, wob)], m.glint);
      pen([facet(collar, 0.46, 0.92, wob)], m.deep);
    } else {
      pen([facet(bowl, -0.82, -0.36, wob)], m.top);
      pen([facet(bowl, 0.42, 0.9, wob)], m.deep);
      pen([facet(bowl.slice(3, -8), -0.66, -0.54, wob)], m.glint);
      const s = [];
      for (let i = 0; i < 9; i++) {
        const u = between(r, 0.16, 0.42),
          y = F.rim + between(r, 5, 24);
        s.push(cut(60 + u * 19, y, 60 + u * 14, y + between(r, 6, 11), 0.36));
      }
      pen(s, m.deep);
    }
    pen(
      [
        facet(
          [
            [F.rim - 1.6, F.bowl[0][1] + 0.9],
            [F.rim + 1.6, F.bowl[0][1] + 0.7],
          ],
          -1,
          1,
        ),
      ],
      m.top,
    );
    pen(
      [
        facet(
          [
            [F.rim + 1.6, F.bowl[0][1] + 0.7],
            [F.rim + 2.6, F.bowl[0][1] + 0.2],
          ],
          -1,
          1,
        ),
      ],
      m.line,
      0.55,
    );
    const [y, w, y2] = F.foot;
    pen(
      poly([
        [60 - w, y],
        [60 + w, y],
        [60 + w + 1.4, y2],
        [60 - w - 1.4, y2],
      ]),
      m.mid,
    );
    pen(
      poly([
        [60 - w + 2, y],
        [60 - w * 0.2, y],
        [60 - w * 0.2, y2],
        [60 - w + 1.4, y2],
      ]),
      m.top,
    );
    pen(
      poly([
        [60 + w * 0.45, y],
        [60 + w, y],
        [60 + w + 1.4, y2],
        [60 + w * 0.5, y2],
      ]),
      m.deep,
    );
  })();
/** Where a season's cup stands: its sun straight behind the bowl, and the last rock under the foot. */
export const place = (season) =>
  print(season, 600 + season.length * 7, places[season].sky, (r, pen) => {
    const p = places[season],
      scene = p.draw(r, pen);
    pen(circle(60, 62, 37), p.sun);
    scene();
    pen(
      poly([
        [37, 104.5],
        [43, 103.4],
        [77, 103.2],
        [83, 104.4],
        [92, 113],
        [104, 119],
        [126, 125],
        [126, 154],
        [-6, 154],
        [-6, 121],
        [14, 118],
        [26, 113],
      ]),
      p.ground,
    );
    pen([sliver(r, 40, 105, -12, 13, 2.4, 3), sliver(r, 52, 105, -7, 14, 2.6, 3), sliver(r, 30, 113, -14, 8, 1.8, 2)], p.rock[0]);
    pen([sliver(r, 70, 105, 10, 12, 2, 2)], p.rock[2]);
  });
