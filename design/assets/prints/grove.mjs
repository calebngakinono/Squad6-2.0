import { between, circle, cut, firs, H, heightAt, land, number, pine, poly, print, ridge, ripples, sky, sliver, stars, W } from "../kit/ink.mjs";
/** Exactly `k` firs along a ridge, evenly spread with a little life in it. */
const row = (r, pen, g, k, color, high, { from = 6, to = 114, sink = 1.5, lit } = {}) => {
  const t = [],
    l = [];
  for (let i = 0; i < k; i++) {
    const x = from + ((to - from) * (i + 0.5)) / k + between(r, -0.16, 0.16) * ((to - from) / k),
      h = between(r, ...high),
      y = heightAt(g, x) + sink;
    const seedling = pine(r, x, y, h);
    t.push(seedling);
    if (lit)
      for (let j = 0; j < 4; j++) {
        const q = 0.24 + j * 0.19;
        l.push(
          cut(x + (lit.side ?? -1) * h * 0.02, y - h * (1 - q), x + (lit.side ?? -1) * h * 0.2 * q * 1.05, y - h * (1 - q) + h * 0.1, h * 0.016),
        );
      }
  }
  pen(t, color);
  if (lit) pen(l, lit.color);
};
const drift = (r, pen, y1, y2, k, color, [a, b] = [0, W], w = 0.8) => {
  const c = [];
  for (let i = 0; i < k; i++) {
    const y = between(r, y1, y2),
      x = between(r, a - 8, b - 14),
      l = between(r, 10, 30);
    c.push(cut(x, y, x + l, y + l * between(r, -0.14, 0.02), w * between(r, 0.5, 1.1)));
  }
  pen(c, color);
};
const SEASON = {
  winter: { land: "#DDEEF3", mark: "#8FC4DA", fir: "#1D4F7C" },
  spring: { land: "#8CCB6B", mark: "#4F9E55", fir: "#1E6B4A" },
  summer: { land: "#F0B25E", mark: "#CE7F3E", fir: "#2C6A5E" },
  fall: { land: "#D9582F", mark: "#9C3527", fir: "#7A2434" },
};
const ridges = (r, pen, list, top, bottom, tall) =>
  list.forEach((name, i) => {
    const k = list.length,
      t = (i + 1) / k,
      y = top + (bottom - top) * Math.pow(i / Math.max(1, k - 1), 1.12),
      c = SEASON[name],
      g = ridge(r, [-4, y + between(r, -3, 3)], [W + 4, y + between(r, -4, 2)], 9, 1.3 + t);
    const h = tall[0] + (tall[1] - tall[0]) * t;
    row(r, pen, g, 13, c.fir, [h * 0.82, h * 1.14], { from: i % 2 ? 1 : 5, to: i % 2 ? 115 : 119 });
    pen(
      poly(
        g.concat([
          [W + 4, H + 4],
          [-4, H + 4],
        ]),
      ),
      c.land,
    );
    drift(r, pen, y + 3, y + 9 + t * 5, 9, c.mark, [0, W], 0.4 + t * 0.5);
  });
const foot = (r, pen, y, color) => land(r, pen, y, y + 5, color, 1.3, 9);
export const grove = {
  streak_4: print(
    "streak_4",
    204,
    [
      [0, "#0B1F45"],
      [0.5, "#1F5F8A"],
      [0.72, "#F2A071"],
    ],
    (r, pen) => {
      stars(r, pen, 8, 34);
      sky(r, pen, [42, 54, 64], ["#F58A4B", "#FFC08A"], { angle: -16 });
      pen(circle(86, 74, 20), "#FF5A24");
      land(r, pen, 88, 84, "#3E86B0", 2, 9);
      const g = ridge(r, [-4, 104], [W + 4, 96], 8, 1.2);
      row(r, pen, g, 4, "#123B63", [40, 54], { from: 6, to: 112, sink: 3, lit: { color: "#4C93BE", side: 1 } });
      pen(
        poly(
          g.concat([
            [W + 4, 154],
            [-4, 154],
          ]),
        ),
        "#E4F1F4",
      );
      drift(r, pen, 104, 116, 14, "#8FC4DA");
      const s = [];
      for (let i = 0; i < 4; i++) {
        const x = 6 + (106 * (i + 0.5)) / 4;
        s.push(sliver(r, x - 1, 102 - i, -18, 13, 2.4, 2));
      }
      pen(s, "#A9D3E2");
      foot(r, pen, 117, "#123B63");
      number(pen, "4");
    },
  ),
  streak_8: print(
    "streak_8",
    208,
    [
      [0, "#10305C"],
      [0.46, "#2F7F93"],
      [0.72, "#FFD08F"],
    ],
    (r, pen) => {
      sky(r, pen, [30, 42, 54, 66], ["#FFC08A", "#F79A5E"], { angle: -18 });
      pen(circle(36, 72, 19), "#FFA640");
      land(r, pen, 84, 88, "#5FA39A", 2.2, 9);
      const g = ridge(r, [-4, 94], [W + 4, 103], 8, 1.3);
      row(r, pen, g, 8, "#17553F", [28, 40], { from: 3, to: 117, sink: 3, lit: { color: "#6DB45F" } });
      pen(
        poly(
          g.concat([
            [W + 4, 154],
            [-4, 154],
          ]),
        ),
        "#8CCB6B",
      );
      drift(r, pen, 101, 117, 16, "#4F9E55");
      foot(r, pen, 117, "#134636");
      number(pen, "8");
    },
  ),
  streak_12: print(
    "streak_12",
    212,
    [
      [0, "#143263"],
      [0.4, "#7B4A78"],
      [0.6, "#F0764E"],
      [0.7, "#FFC27C"],
    ],
    (r, pen) => {
      sky(r, pen, [26, 38, 50, 60, 18], ["#FF9A62", "#FFCB92"], { angle: -20 });
      pen(circle(76, 70, 21), "#FF5B33");
      pen("M-4 80H124V120H-4Z", "#2B8AA3");
      ripples(r, pen, 81, 112, 24, "#8FDAD8", { w: 0.6 });
      ripples(r, pen, 81, 112, 12, "#FFC27C", { x: [58, 96], len: [6, 18], w: 0.7 });
      const g = ridge(r, [-4, 92], [W + 4, 108], 8, 1.4);
      row(r, pen, g, 12, "#1E3F4C", [20, 30], { from: 1, to: 119, sink: 3, lit: { color: "#D9894A", side: 1 } });
      pen(
        poly(
          g.concat([
            [W + 4, 154],
            [-4, 154],
          ]),
        ),
        "#EFA654",
      );
      drift(r, pen, 101, 118, 16, "#C9743C");
      foot(r, pen, 118, "#1E3348");
      number(pen, "12");
    },
  ),
  // A season is 13 weeks. Half a year is two ridges, a year is four, two years are eight.
  streak_26: print(
    "streak_26",
    226,
    [
      [0, "#0D2A55"],
      [0.4, "#2E7C97"],
      [0.66, "#FFCE95"],
    ],
    (r, pen) => {
      sky(r, pen, [22, 34, 46, 14], ["#FFC08A", "#F58A4B"], { angle: -18 });
      pen(circle(82, 53, 20), "#FF7A33");
      ridges(r, pen, ["winter", "spring"], 78, 102, [19, 27]);
      foot(r, pen, 119, "#134636");
      number(pen, "26");
    },
  ),
  streak_52: print(
    "streak_52",
    252,
    [
      [0, "#12386A"],
      [0.34, "#4FA3B4"],
      [0.52, "#FFDFAE"],
    ],
    (r, pen) => {
      sky(r, pen, [16, 27, 38], ["#FFE0B8", "#FFB27A"], { angle: -17 });
      pen(circle(40, 42, 18), "#FF7A33");
      ridges(r, pen, ["winter", "spring", "summer", "fall"], 61, 107, [12, 21]);
      foot(r, pen, 121, "#3B1A2E");
      number(pen, "52");
    },
  ),
  streak_104: print(
    "streak_104",
    304,
    [
      [0, "#F2803A"],
      [0.26, "#FFC56E"],
      [0.46, "#FFEBBE"],
    ],
    (r, pen) => {
      sky(r, pen, [10, 18, 26], ["#FFE0A8", "#FFD08A"], { angle: -14 });
      pen(circle(76, 30, 18), "#FFF6DD");
      ridges(r, pen, ["winter", "spring", "summer", "fall", "winter", "spring", "summer", "fall"], 41, 111, [6, 17]);
      foot(r, pen, 122, "#3B1A2E");
      number(pen, "104");
    },
  ),
};
