// A whole season as one place: what stands in front of its weeks, and what hangs into its sky. The weeks themselves are mountains,
// the ones a workout has (workout.mjs), as many and as high as somebody trained. The app puts the parts together
// (features/recaps/season-range.tsx), on the page of a season and on the picture of it that people share.
import { between, circle, cut, firs, heightAt, land, poly, rng, sliver, sweep } from "../kit/ink.mjs";

const WIDE = 400;
/** How far down in a land the mountains have their feet, where it is all ground, and how tall it is. */
export const LAND = { feet: 44, ground: 96, tall: 130 };

/** An app drawing without a block around it. */
const part = (seed, [w, h], draw) => () => {
  const art = [], pen = (d, tone, ...opacity) => { const list = [d].flat().join(""); if (list) art.push([tone, list, ...opacity]); };
  Object.assign(pen, { w, h });
  draw(rng(seed), pen);
  return { w, h, sky: { stops: [] }, art };
};
const f = (v) => String(Math.round(v * 10) / 10);
const many = (k, one) => Array.from({ length: k }, (_, i) => one(i));

/** Rolling ground: humps along the width, with a few cuts of light on it. */
const hill = (r, pen, y, [from, waves], amp, color, mark, lean, k) => {
  const pts = many(41, (i) => { const x = -4 + 408 * (i / 40); return [x, y - amp * Math.sin(from + (x / WIDE) * waves) + between(r, -0.4, 0.4)]; });
  pen(poly([...pts, [WIDE + 4, pen.h + 4], [-4, pen.h + 4]]), color);
  pen(many(k, () => { const x = between(r, 4, 370), v = heightAt(pts, x) + between(r, 3, 8); return cut(x, v, x + lean * between(r, 24, 60), v + between(r, 7, 17), between(r, 0.9, 2.4)); }), mark);
};
/** A wood of round trees from edge to edge. */
const grove = (r, pen, y, k, size, color, mark) => {
  const crowns = [], trunks = [], light = [];
  for (let i = 0; i < k; i++) {
    const x = -8 + 416 * ((i + 0.5) / k) + between(r, -5, 5), v = y + between(r, -3.5, 3.5), s = size * between(r, 0.8, 1.2);
    crowns.push(`M${f(x - s)} ${f(v)}Q${f(x - s * 1.15)} ${f(v - s * 1.1)} ${f(x - s * 0.3)} ${f(v - s * 1.75)}Q${f(x + s * 0.3)} ${f(v - s * 2.1)} ${f(x + s * 0.8)} ${f(v - s * 1.2)}Q${f(x + s * 1.3)} ${f(v - s * 0.4)} ${f(x + s * 0.9)} ${f(v + s * 0.3)}Z`);
    trunks.push(cut(x, v - s * 0.6, x, v + s * 1.5, s * 0.13));
    light.push(cut(x - s * 0.5, v - s * 0.4, x + s * 0.3, v - s * 1.3, s * 0.16), cut(x, v, x + s * 0.7, v - s * 0.7, s * 0.14));
  }
  pen(crowns, color);
  pen(light, mark);
  pen(trunks, "#F3DCC0");
};
const blossom = (x, y, s, turn) => many(5, (i) => { const a = turn + (i / 5) * Math.PI * 2; return circle(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.46); });
const LEAF = [[0, -1], [0.17, -0.6], [0.36, -0.72], [0.3, -0.26], [0.6, -0.5], [0.68, -0.33], [1, -0.4], [0.86, -0.12], [1.02, 0.03], [0.5, 0.31], [0.56, 0.48], [0.07, 0.4], [0.05, 1.02]];
const maple = (x, y, s, turn) => {
  const c = Math.cos(turn), q = Math.sin(turn), all = [...LEAF, ...LEAF.slice(1).reverse().map(([a, b]) => [-a, b])];
  return poly(all.map(([a, b]) => [x + (a * c - b * q) * s, y + (a * q + b * c) * s]));
};

const lands = {
  winter: (r, pen) => {
    land(r, pen, 40, 34, "#DCEAF2", 4, 26);
    pen(many(16, () => { const x = between(r, -10, 360), y = between(r, 44, 66); return cut(x, y, x + between(r, 26, 74), y + between(r, 1, 5), between(r, 1, 2.6)); }), "#8FBAD6");
    const wood = land(r, pen, 68, 62, "#1C4A73", 4, 24);
    firs(r, pen, wood, "#1C4A73", { from: -4, high: [18, 42], gap: [11, 24] });
    const near = land(r, pen, 90, 87, "ground", 3, 20);
    firs(r, pen, near, "ground", { from: -6, to: 76, high: [30, 58], gap: [12, 20] });
    firs(r, pen, near, "ground", { from: 326, to: 408, high: [30, 62], gap: [12, 20] });
  },
  spring: (r, pen) => {
    land(r, pen, 39, 37, "#3B8C57", 2, 22);
    hill(r, pen, 40, [2.3, 3.3], 9, "#4FA25A", "#7CC26A", -0.8, 9);
    hill(r, pen, 60, [5.4, 3.1], 10, "#8CCB6B", "#C5E07A", 0.9, 13);
    hill(r, pen, 76, [1.1, 4.2], 6, "#3B8C57", "#6DB45F", 0.8, 9);
    const near = land(r, pen, 92, 88, "ground", 2.6, 20);
    firs(r, pen, near, "ground", { from: -6, to: 50, high: [22, 46], gap: [11, 17] });
    firs(r, pen, near, "ground", { from: 352, to: 408, high: [20, 42], gap: [11, 17] });
  },
  summer: (r, pen) => {
    pen(`M-4 38H404V${pen.h + 4}H-4Z`, "#1F7F9C");
    // Surf around the feet of the rocks, then level water that comes closer.
    pen(many(26, () => { const x = between(r, -16, 380); return cut(x, 40 + between(r, -1, 2.4), x + between(r, 14, 44), 40 + between(r, -1, 2.4), between(r, 1, 2.6)); }), "#BFE9E4");
    pen(many(52, (i) => { const t = (i / 52) ** 1.15, y = 44 + 44 * t, l = between(r, 22, 74) * (0.5 + t * 0.7), x = between(r, -20, 380); return cut(x, y, x + l, y + between(r, -0.5, 0.5), 0.8 + 1.6 * t); }), "#7FD6D6");
    pen(many(15, () => { const x = between(r, 0, 360), y = between(r, 46, 82); return cut(x, y, x + between(r, 16, 48), y, between(r, 0.9, 1.9)); }), "#FFD08A");
    const shore = land(r, pen, 91, 87, "ground", 2.8, 22);
    pen(many(30, () => { const x = between(r, -12, 380), l = between(r, 16, 42); return cut(x, heightAt(shore, x) - between(r, -0.6, 4), x + l, heightAt(shore, x + l) - between(r, -0.6, 4), between(r, 1.2, 3.2), 1.4); }), "#F3FBF7");
  },
  fall: (r, pen) => {
    land(r, pen, 41, 38, "#A8323A", 3, 20);
    grove(r, pen, 45, 21, 13, "#F2A233", "#FFD06B");
    grove(r, pen, 63, 18, 15, "#D9502F", "#F58A4B");
    land(r, pen, 78, 74, "#8A2B3A", 3, 20);
    land(r, pen, 92, 88, "ground", 2.6, 20);
  },
};
/** The season's name and one line stand here, at the left. Behind letters a star reads as dust and a cut of cloud as a stroke. */
const NAME = { right: 316, top: 14, bottom: 122 };
/** What hangs into the sky, small enough to leave the name alone. Its upper right corner is the picture's. */
const skies = {
  winter: (r, pen) => {
    const all = many(46, () => [between(r, 6, WIDE - 6), between(r, 8, 190), between(r, 0.7, 1.7)]);
    pen(all.filter(([x, y]) => x > NAME.right || y < NAME.top || y > NAME.bottom).map((star) => circle(...star)), "#CFE3F4");
  },
  spring: (r, pen) => {
    pen([cut(414, 34, 322, 70, 3), cut(376, 48, 348, 30, 2), cut(414, 84, 366, 98, 2.2)], "#5A3A3C");
    const bloom = [[324, 69, 11], [346, 58, 13], [347, 30, 10], [375, 46, 15], [369, 97, 11], [394, 82, 14], [392, 24, 11], [406, 52, 13]];
    pen(bloom.flatMap(([x, y, s], i) => blossom(x, y, s, i)), "#FFB9AE");
    pen(bloom.map(([x, y, s]) => circle(x, y, s * 0.26)), "#E0605E");
    pen([[336, 128], [306, 140], [352, 150], [282, 158]].map(([x, y], i) => sliver(r, x, y, 8, 5 + i, 2.6, 1)), "#FFB9AE");
  },
  summer: (_, pen) => {
    // A pine that leans over the water, like the one on the cliff in summer's other pictures.
    pen([cut(418, 118, 384, 66, 3.2), cut(396, 84, 362, 84, 2), cut(404, 98, 424, 66, 2)], "#16323E");
    pen(["M340 66Q354 49 374 54Q390 43 408 49Q420 52 428 66Q402 59 384 66Q362 60 340 66Z", "M334 92Q350 79 368 84Q382 77 396 84L400 92Q372 86 334 92Z", "M398 106Q412 95 430 102L432 111Q414 104 398 106Z"], "#16323E");
  },
  fall: (_, pen) => {
    pen([cut(416, 12, 346, 56, 2.6), cut(414, 92, 368, 104, 2.2)], "#3B1A2E");
    pen([maple(348, 62, 18, 0.5), maple(382, 44, 23, -0.25), maple(366, 104, 16, 0.9), maple(400, 88, 18, -0.5)], "#E23B2E");
    pen([maple(336, 26, 15, 1.2)], "#F07A2C");
    pen([maple(292, 84, 10, 0.9)], "#F2A233");
  },
};
/** Cloud in long cuts that rise to the right, like in every picture of a season. */
const streaks = part(31, [WIDE, 220], (r, pen) => {
  const at = (list, tone) => pen(list.map(([x, y, long, w]) => sweep(r, x, y, long, w, -21, 4)), tone);
  at([[24, 186, 150, 3], [322, 40, 110, 2.2]], "warm");
  at([[206, 152, 120, 2.2], [262, 196, 150, 3.2]], "cool");
});

const each = (table, seeds, size, name) => Object.fromEntries(Object.entries(table).map(([season, draw], i) => [name(season), part(seeds[i], size, draw)]));
export const season = {
  ...each(lands, [5, 7, 11, 4], [WIDE, LAND.tall], (name) => name),
  ...each(skies, [23, 3, 9, 6], [WIDE, 200], (name) => `${name}_sky`),
  streaks,
};
/**
 * Each season by day, from the top of its sky down to the feet of its mountains, and their inks. White words stand in the
 * upper third, so it stays dark there. `ground` is what a picture of the season stands on.
 */
export const seasons = {
  winter: { sun: "#FF4F1E", sky: [[0, "#0A1F42"], [0.5, "#0F3E68"], [1, "#3B8CA6"]], ground: "#0D2744" },
  spring: { sun: "#FFB23F", sky: [[0, "#14284F"], [0.52, "#4A5F86"], [1, "#F5A878"]], ground: "#123F35" },
  summer: { sun: "#FF5F45", sky: [[0, "#16285A"], [0.46, "#8A4C78"], [0.84, "#F77F52"], [1, "#FFCB7D"]], ground: "#10304C" },
  fall: { sun: "#FFC02E", sky: [[0, "#111C4A"], [0.46, "#4C3472"], [0.82, "#D9545A"], [1, "#FFA45C"]], ground: "#2B1838" },
};
