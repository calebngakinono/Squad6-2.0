// The standings: three ledges of one rock, seen against the season the points were earned in. It is the rock a champion's cup
// stands on (titles.mjs), from further back. A season has its sun behind the first place and a month its moon.
// The app puts the parts together and sets each ledge as high as its place (components/summit.tsx).
// And the rock for the champion's cup itself, in the Hall of Fame (components/cup-stand.tsx), and the mantel for all the cups
// somebody has won, in their trophy cabinet (components/mantel.tsx).
import { between, circle, cut, firs, heightAt, inks, land, massif, poly, ridge, rng, sliver, sweep } from "../kit/ink.mjs";

const WIDE = 400;
/** How tall a place is. The top of the highest ledge is 120 units down in it. */
const TALL = 214;

/** An app drawing without a block around it. */
const part = (seed, [w, h], draw) => () => {
  const art = [], pen = (d, tone, ...opacity) => { const list = [d].flat().join(""); if (list) art.push([tone, list, ...opacity]); };
  Object.assign(pen, { w, h });
  draw(rng(seed), pen);
  return { w, h, sky: { stops: [] }, art };
};
const peaks = (pen, list, ink) => { for (const { seed, ...m } of list) for (const [color, d] of massif(rng(seed), { ink, ...m })) pen(d, color); };
const down = [[WIDE + 4, TALL + 4], [-4, TALL + 4]];
/** Rolling ground: humps along the width, with a few cuts of light on it. */
const hill = (r, pen, y, [from, waves], amp, color, mark, lean, k) => {
  const pts = Array.from({ length: 41 }, (_, i) => { const x = -4 + 408 * (i / 40); return [x, y - amp * Math.sin(from + (x / WIDE) * waves) + between(r, -0.5, 0.5)]; });
  pen(poly([...pts, ...down]), color);
  pen(Array.from({ length: k }, () => { const x = between(r, 4, 380), v = heightAt(pts, x) + between(r, 4, 12); return cut(x, v, x + lean * between(r, 20, 52), v + between(r, 16, 42), between(r, 1, 2.6)); }), mark);
  return pts;
};
const blossom = (x, y, s, turn) => Array.from({ length: 5 }, (_, i) => { const a = turn + (i / 5) * Math.PI * 2; return circle(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.46); });

const maple = (x, y, s, turn) => {
  const c = Math.cos(turn), q = Math.sin(turn), all = [...LEAF, ...LEAF.slice(1).reverse().map(([a, b]) => [-a, b])];
  return poly(all.map(([a, b]) => [x + (a * c - b * q) * s, y + (a * q + b * c) * s]));
};
const LEAF = [[0, -1], [0.17, -0.6], [0.36, -0.72], [0.3, -0.26], [0.6, -0.5], [0.68, -0.33], [1, -0.4], [0.86, -0.12], [1.02, 0.03], [0.5, 0.31], [0.56, 0.48], [0.07, 0.4], [0.05, 1.02]];
/** A wood of round trees, from one height at the left edge to another at the right one. */
const grove = (r, pen, [y1, y2], k, size, color, mark) => {
  const crowns = [], trunks = [], light = [];
  for (let i = 0; i < k; i++) {
    const u = (i + 0.5) / k, x = -8 + 416 * u + between(r, -5, 5), y = y1 + (y2 - y1) * u + between(r, -4, 4), s = size * between(r, 0.8, 1.2);
    crowns.push(`M${f(x - s)} ${f(y)}Q${f(x - s * 1.15)} ${f(y - s * 1.1)} ${f(x - s * 0.3)} ${f(y - s * 1.75)}Q${f(x + s * 0.3)} ${f(y - s * 2.1)} ${f(x + s * 0.8)} ${f(y - s * 1.2)}Q${f(x + s * 1.3)} ${f(y - s * 0.4)} ${f(x + s * 0.9)} ${f(y + s * 0.3)}Z`);
    trunks.push(cut(x, y - s * 0.6, x, y + s * 1.5, s * 0.13));
    light.push(cut(x - s * 0.5, y - s * 0.4, x + s * 0.3, y - s * 1.3, s * 0.16), cut(x, y, x + s * 0.7, y - s * 0.7, s * 0.14));
  }
  pen(crowns, color);
  pen(light, mark);
  pen(trunks, "#F3DCC0");
};
const f = (v) => String(Math.round(v * 10) / 10);

const violet = { lit: "#D9C3E6", gold: "#F0D9DE", half: "#8D74B4", rock: "#4A3A7C", shade: "#6A549A", ice: "#A28CC6", deep: "#4A3A7C" };
const places = {
  winter: (r, pen) => {
    peaks(pen, [
      { seed: 31, top: [-8, 96], left: [-120, 200], right: [92, 200], base: 206, sun: 1, size: 0.9, faces: 6 },
      { seed: 21, top: [104, 44], left: [-14, 200], right: [214, 200], base: 206, sun: 1, size: 1.25, faces: 8 },
      { seed: 8, top: [314, 22], left: [186, 200], right: [440, 200], base: 206, sun: -1, size: 1.5, faces: 9 },
    ], inks.snow);
    const g = land(r, pen, 176, 182, "#1C4A73", 3.4, 20);
    firs(r, pen, g, "#1C4A73", { from: -4, high: [14, 34], gap: [6, 13] });
  },
  spring: (r, pen) => {
    peaks(pen, [{ seed: 12, top: [92, 62], left: [-30, 170], right: [214, 170], base: 176, sun: 1, size: 1.15, faces: 7, hatch: 0.6 }], inks.noon);
    hill(r, pen, 132, [2.5, 3.6], 26, "#4FA25A", "#7CC26A", -0.6, 10);
    hill(r, pen, 152, [5.3, 3.1], 20, "#8CCB6B", "#C5E07A", 0.8, 12);
    const near = hill(r, pen, 178, [1.2, 4.2], 12, "#3B8C57", "#6DB45F", 0.6, 10);
    firs(r, pen, near, "#1F5E4B", { from: -2, to: 46, high: [22, 44], gap: [9, 15] });
    firs(r, pen, near, "#1F5E4B", { from: 352, to: 404, high: [16, 34], gap: [9, 15] });
    pen([cut(412, 22, 308, 62, 3), cut(372, 38, 352, 20, 2), cut(412, 74, 356, 92, 2.4)], "#5A3A3C");
    const bloom = [[311, 60, 11], [335, 49, 14], [352, 21, 11], [365, 38, 16], [361, 91, 12], [388, 78, 15], [386, 14, 12], [402, 44, 14]];
    pen(bloom.flatMap(([x, y, s], i) => blossom(x, y, s, i)), "#FFB9AE");
    pen(bloom.map(([x, y, s]) => circle(x, y, s * 0.26)), "#E0605E");
    pen([[290, 88], [276, 58], [318, 112], [268, 100]].map(([x, y], i) => sliver(r, x, y, 8, 5 + i, 2.6, 1)), "#FFB9AE");
  },
  summer: (r, pen) => {
    const sea = 112;
    pen(poly([[-4, sea], [404, sea], ...down]), "#1F7F9C");
    const wave = [[], []];
    for (let i = 0; i < 70; i++) { const t = (i / 70) ** 1.15, y = sea + 3 + 92 * t, l = between(r, 18, 70) * (0.5 + t * 0.7), x = between(r, -20, 380); wave[i % 4 ? 0 : 1].push(cut(x, y, x + l, y + between(r, -0.5, 0.5), 0.8 + 1.7 * t)); }
    pen(wave[0], "#7FD6D6");
    pen([...wave[1].slice(0, 6), ...Array.from({ length: 13 }, (_, i) => { const y = sea + 4 + i * 5.4, w = 20 + i * 5 + between(r, -8, 8); return cut(200 - w + between(r, -9, 9), y, 200 + w + between(r, -9, 9), y, 1.1 + i * 0.12); })], "#FFD08A");
    // The cliff on the right with its pine, and a stack on the left.
    pen(poly([[410, 58], [392, 55], [368, 62], [348, 64], [338, 80], [322, 85], [312, 110], [298, 118], [290, 142], [274, 154], [262, 174], [410, 182]]), "#D9783F");
    pen([sliver(r, 372, 65, -16, 92, 9, 3), sliver(r, 342, 80, -20, 78, 8, 3), sliver(r, 398, 60, -8, 108, 10, 3), sliver(r, 312, 113, -16, 50, 6, 2)], "#8A3F36");
    pen([sliver(r, 357, 67, -16, 70, 5, 2), sliver(r, 329, 87, -18, 62, 5, 2), sliver(r, 386, 58, -9, 82, 5, 2)], "#FFB46A");
    pen([cut(396, 62, 370, 24, 2.4), cut(377, 34, 354, 24, 1.8), cut(383, 44, 408, 18, 1.8), "M326 28Q340 8 364 14Q380 2 402 9Q418 13 424 28Q398 20 377 28Q352 21 326 28Z", "M362 42Q382 26 414 34L418 46Q388 38 362 42Z"], "#1D3B40");
    pen(poly([[34, 150], [40, 96], [52, 74], [70, 66], [84, 72], [92, 92], [104, 104], [110, 134], [122, 150]]), "#C96A3A");
    pen([sliver(r, 62, 74, -10, 62, 7, 3), sliver(r, 44, 104, -6, 40, 5, 2)], "#8A3F36");
    pen([sliver(r, 78, 70, 8, 58, 6, 3), sliver(r, 98, 104, 8, 38, 4, 2)], "#FFB46A");
    const foam = [];
    for (let i = 0; i < 12; i++) { const x = between(r, 22, 112), y = between(r, 146, 156); foam.push(cut(x, y, x + between(r, 16, 38), y - between(r, 0, 5), between(r, 1.6, 4), 2)); }
    for (let i = 0; i < 16; i++) { const x = between(r, 240, 350), y = between(r, 158, 182); foam.push(cut(x, y, x + between(r, 18, 46), y - between(r, 2, 10), between(r, 1.8, 4.6), 2)); }
    pen(foam, "#F3FBF7");
  },
  fall: (r, pen) => {
    peaks(pen, [
      { seed: 17, top: [100, 58], left: [-24, 160], right: [216, 160], base: 166, sun: 1, size: 1.1, faces: 7 },
      { seed: 26, top: [306, 40], left: [186, 160], right: [430, 160], base: 166, sun: -1, size: 1.25, faces: 8 },
    ], violet);
    land(r, pen, 144, 140, "#A8323A", 4, 14);
    grove(r, pen, [142, 136], 19, 15, "#F2A233", "#FFD06B");
    grove(r, pen, [166, 160], 16, 18, "#D9502F", "#F58A4B");
    land(r, pen, 188, 184, "#8A2B3A", 4, 14);
    pen([cut(414, 16, 336, 48, 2.6), cut(414, 74, 352, 90, 2.2)], "#3B1A2E");
    pen([maple(340, 50, 17, 0.5), maple(374, 33, 21, -0.25), maple(356, 90, 15, 0.9), maple(394, 72, 18, -0.5)], "#E23B2E");
    pen([maple(400, 24, 14, 1.2)], "#F07A2C");
    pen([maple(46, 38, 11, 0.9), maple(284, 34, 9, -0.7)], "#F2A233");
  },
};

/** Cloud in long cuts that rise to the right, like in every print of a season. Where it is always night, the Milky Way. */
const streaks = part(12, [WIDE, TALL], (r, pen) => {
  const at = (list, tone) => pen(list.map(([x, y, long, w]) => sweep(r, x, y, long, w, -21, 4)), tone);
  at([[212, 76, 178, 3.2], [-46, 128, 170, 3]], "warm");
  at([[250, 104, 160, 2.4], [-66, 84, 140, 2.2]], "glow");
});

// The ledges. The rock is the page's own ground, so the page grows out of it. What catches the light is near the edges:
// a place's number stands in the middle of its ledge.
// Under it the rock goes straight down, so that nothing of the place behind it shows below even the highest ledge.
const LEDGE = { w: 140, h: 104, foot: 130, top: 14 };
const ledge = (seed, { from, to, out: [left, right], sun, hang = 1 }) => part(seed, [LEDGE.w, LEDGE.foot], (r, pen) => {
  const y = LEDGE.top, wide = to - from, top = [[from, y + between(r, 4, 7)], [from + 5, y + 1]];
  for (let i = 1; i < 8; i++) top.push([from + 5 + ((wide - 10) * i) / 8 + between(r, -3, 3), y + between(r, -1.1, 1.3)]);
  top.push([to - 5, y + 0.8], [to, y + between(r, 4, 7)]);
  const L = ridge(r, top[0], [left, LEDGE.h], 9, 3), R = ridge(r, top.at(-1), [right, LEDGE.h], 9, 3);
  pen(poly([...top, ...R.slice(1), [right, LEDGE.foot], [left, LEDGE.foot], ...[...L].reverse()]), "rock");
  const mid = (from + to) / 2, face = { deep: [], half: [], lit: [] };
  for (const [tone, k, long, w] of [["deep", 5, [34, 66], [4, 6.5]], ["half", 6, [22, 50], [3.2, 5.6]], ["lit", 4, [12, 30], [2, 3.6]]])
    for (let i = 0; i < k; i++) {
      // More of it on the outer side, none in the middle, and nothing that would run on in the next ledge.
      const side = sun ? (i % 4 === 3 ? sun : -sun) : i % 2 ? 1 : -1, inner = side === sun, x = mid + side * wide * between(r, 0.26, inner ? 0.4 : 0.47), l = between(r, ...long) * hang * (inner ? 0.7 : 1);
      face[tone].push(sliver(r, x, y + 3, side * l * (inner ? -0.08 : between(r, 0.2, 0.5)), l, between(r, ...w), 3));
    }
  for (const tone of ["deep", "half", "lit"]) pen(face[tone], tone);
  // The edge itself: light that grazes it, broken in two or three places.
  const rim = [];
  for (let x = from + 2; x < to - 6; ) { const l = Math.min(to - 2 - x, between(r, 26, 58)); rim.push(cut(x, y + 0.6 + between(r, -0.4, 0.6), x + l, y + 0.6 + between(r, -0.4, 0.6), between(r, 1.5, 2.4), -0.6)); x += l * between(r, 0.8, 0.96); }
  pen(rim, "rim");
});
const ledges = {
  left: ledge(3, { from: 24, to: 140, out: [-26, 146], sun: 1 }),
  middle: ledge(7, { from: 4, to: 136, out: [-6, 146], sun: 0 }),
  right: ledge(12, { from: 0, to: 116, out: [-6, 180], sun: -1, hang: 0.72 }),
};
/**
 * The rock a champion's cup stands on, in front of a season's whole landscape (../originals): a flat place on the left, then
 * down in rough steps towards the sun, which is on the right in all four. Nearly black, as their foregrounds are, with light
 * only where the sun touches it.
 */
const stand = part(11, [WIDE, 98], (r, pen) => {
  const j = (v) => between(r, -v, v);
  const steps = [[[-4, 21], [24, 14.6], 4, 1.4], [[24, 14.6], [104, 13.6], 9, 0.8], [[104, 13.6], [186, 15.4], 9, 0.8], [[186, 15.4], [204, 44], 5, 3.2], [[204, 44], [240, 48.6], 6, 1.2], [[240, 48.6], [254, 65], 4, 2.4], [[254, 65], [298, 69], 6, 1.2], [[298, 69], [309, 81], 4, 1.8], [[309, 81], [352, 84], 6, 1], [[352, 84], [362, 91], 3, 1.2], [[362, 91], [WIDE + 4, 93], 5, 0.8]].map(([a, b, k, rough]) => ridge(r, a, b, k, rough));
  pen(poly([...steps.flatMap((p, i) => (i ? p.slice(1) : p)), [WIDE + 4, 102], [-4, 102]]), "rock");
  // The flat place, seen a little from above, with the cup's shadow on the side away from the sun.
  const near = ridge(r, [-4, 27], [192, 24], 14, 1.1);
  pen(poly([...steps[0], ...steps[1].slice(1), ...steps[2].slice(1), [192, 24], ...near.slice(1, -1).reverse(), [-4, 27]]), "deep", 0.55);
  pen(cut(52, 22.4, 134, 21.8, 2.6), "rock");
  // Fine cuts down its face, close together at the corners and none under the cup.
  const face = [];
  for (const [x, y, k, wide, long] of [[190, 28, 9, 30, 30], [244, 60, 7, 24, 20], [302, 78, 5, 18, 12], [12, 30, 6, 34, 26]])
    for (let i = 0; i < k; i++) { const u = i / k, x1 = x - wide * u + j(1.6), y1 = y + 4 * u + j(1.4), h = long * between(r, 0.5, 1) * (1 - 0.45 * u); face.push(cut(x1, y1, x1 + h * between(r, 0.12, 0.3), y1 + h, between(r, 0.6, 1.5))); }
  pen(face, "half", 0.6);
  // The light: along the near edge, and on the sides that look at the sun.
  const light = [], run = (pts, w, share) => { for (let i = 1; i < pts.length; i++) if (r() < share) { const [x1, y1] = pts[i - 1], [x2, y2] = pts[i]; light.push(cut(x1, y1 + 0.5, x2 + 1.2, y2 + 0.5, between(r, w * 0.6, w), -0.2)); } };
  run(near.slice(1), 1.7, 0.9);
  for (const [i, w] of [[3, 2.2], [4, 1.5], [5, 1.9], [6, 1.3], [7, 1.5], [8, 1.1], [9, 1.2], [10, 0.9]]) run(steps[i], w, i % 2 ? 1 : 0.75);
  pen(light, "rim");
});
/**
 * The mantel in a trophy cabinet: a stone shelf from edge to edge that goes on for as many cups as there are, so both of its ends
 * are the same height. Seen a little from above, with its front broken off in blocks. Under it is the page's own ground.
 */
const mantel = part(23, [WIDE, 74], (r, pen) => {
  const far = ridge(r, [0, 12.6], [WIDE, 12.6], 26, 0.9), near = ridge(r, [0, 21], [WIDE, 21], 30, 1.4), low = ridge(r, [0, 37], [WIDE, 37], 22, 4.2);
  const back = (pts) => [...pts].reverse();
  pen(poly([...far, [WIDE, 78], [0, 78]]), "rock");
  pen(poly([...far, ...back(near)]), "deep", 0.3);
  pen(poly([...near, ...back(low)]), "deep", 0.62);
  // Each block has a crack, and next to it the side that looks at the light.
  const cracks = [], half = [], lit = [];
  for (let x = between(r, 8, 20); x < 388; x += between(r, 26, 58)) {
    const lean = between(r, -5, 3), y = heightAt(low, x + lean);
    cracks.push(cut(x, 21, x + lean, y + 1, between(r, 1.2, 2.2)));
    half.push(poly([[x + 1.4, 22.4], [x + between(r, 9, 20), 22.4], [x + lean + between(r, 5, 9), Math.min(y, 35)], [x + lean + 1.4, y - 0.5]]));
    if (r() < 0.65) lit.push(cut(x + between(r, 5, 9), 23.5, x + between(r, 3, 6), 23.5 + between(r, 4, 9), between(r, 1, 1.8)));
  }
  pen(half, "half", 0.34);
  pen(lit, "lit", 0.6);
  pen(cracks, "rock");
  const rim = [];
  for (let i = 1; i < near.length; i++) if (r() < 0.88) { const [x1, y1] = near[i - 1], [x2, y2] = near[i]; rim.push(cut(x1, y1 + 0.5, Math.min(WIDE, x2 + 1.2), y2 + 0.5, between(r, 1.3, 2.1), -0.2)); }
  pen(rim, "rim");
});
/** What gives a moon its face: a few cuts, drawn for a radius of 40. */
const face = part(5, [80, 80], (_, pen) => pen([[-0.42, -0.3, 0.5, 0.1], [-0.1, -0.52, 0.42, 0.07], [0.1, -0.12, 0.62, 0.12], [-0.6, 0.1, 0.44, 0.09], [-0.28, 0.34, 0.7, 0.12], [0.18, 0.56, 0.34, 0.06], [0.3, 0.2, 0.36, 0.07], [-0.34, -0.06, 0.26, 0.05]].map(([a, b, l, w]) => cut(40 + a * 40, 40 + b * 40, 40 + (a + l) * 40, 40 + (b - l * 0.38) * 40, w * 40)), "mark"));

/** Over the words nothing is drawn, so these begin below them. */
const stars = part(77, [WIDE, 100], (r, pen) => pen(Array.from({ length: 24 }, () => circle(between(r, 6, 394), between(r, 6, 94), between(r, 0.5, 1.15))), "star"));

export const summit = { ...Object.fromEntries(Object.entries(places).map(([name, draw], i) => [name, part(40 + i, [WIDE, TALL], draw)])), ...ledges, stand, mantel, streaks, stars, face };

/** What moonlight makes of the darkest and of the lightest color of each season. */
const moonlight = {
  winter: [[9, 22, 52], [146, 184, 230]],
  spring: [[6, 32, 50], [122, 194, 196]],
  summer: [[19, 20, 66], [160, 146, 222]],
  fall: [[30, 20, 54], [206, 152, 178]],
};
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
/** A color of the day by night: as light as it was, in the season's moonlight, with a little of itself left. */
const moonlit = (season, color) => {
  const own = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)), light = ((0.299 * own[0] + 0.587 * own[1] + 0.114 * own[2]) / 255) ** 1.3, [dark, pale] = moonlight[season];
  return hex(own.map((v, i) => (dark[i] + (pale[i] - dark[i]) * light) * 0.88 + v * 0.1));
};
const mix = (from, to, t) => hex(from.map((v, i) => v + (to[i] - v) * t));
const rock = "#071421";
const night = (season, sky) => {
  const [dark, pale] = moonlight[season], colors = new Set(summit[season]().art.map(([color]) => color));
  return {
    sky,
    ink: {
      ...Object.fromEntries([...colors].map((color) => [color, moonlit(season, color)])),
      star: "#DCE8F4", warm: mix(dark, pale, 0.36), glow: mix(dark, pale, 0.24),
      rock, rim: mix(dark, pale, 0.95), lit: mix(dark, pale, 0.52), half: mix(dark, pale, 0.3), deep: mix(dark, pale, 0.15),
    },
  };
};
/** The moon, and what gives it a face. */
export const moon = { disc: "#F8ECCB", mark: "#E4D09C" };
/** Each season by day and by night. The places are drawn in the colors of their day. */
export const summits = {
  winter: {
    day: {
      sun: "#FF4F1E",
      sky: [[0, rock], [0.36, "#0A1F42"], [0.66, "#0F3E68"], [0.92, "#2B7A97"]],
      ink: { warm: "#FFC08A", glow: "#F58A4B", rock, rim: "#FCE9D2", lit: "#4C93BE", half: "#2F6C9C", deep: "#1C4A73" },
    },
    night: night("winter", [[0, rock], [0.42, "#0A1534"], [0.72, "#1B2F66"], [0.95, "#3F5D98"]]),
  },
  spring: {
    day: {
      sun: "#FFB23F",
      sky: [[0, rock], [0.38, "#14284F"], [0.65, "#4A5F86"], [0.87, "#F5A878"]],
      ink: { warm: "#FFC79A", glow: "#F79A6E", rock, rim: "#C5E07A", lit: "#6DB45F", half: "#3C8C63", deep: "#1F5E4B" },
    },
    night: night("spring", [[0, rock], [0.42, "#0A2138"], [0.72, "#17505F"], [0.95, "#3F8F8E"]]),
  },
  summer: {
    day: {
      sun: "#FF5F45",
      sky: [[0, rock], [0.4, "#16285A"], [0.63, "#8A4C78"], [0.79, "#F77F52"], [0.86, "#FFCB7D"]],
      ink: { warm: "#FFCB92", glow: "#FF9A62", rock, rim: "#FFB46A", lit: "#E08A4C", half: "#B85C36", deep: "#7E3A34" },
    },
    night: night("summer", [[0, rock], [0.42, "#131A48"], [0.72, "#3A3286"], [0.95, "#7C66B8"]]),
  },
  fall: {
    day: {
      sun: "#FFC02E",
      sky: [[0, rock], [0.36, "#111C4A"], [0.6, "#4C3472"], [0.8, "#D9545A"], [0.92, "#FFA45C"]],
      ink: { warm: "#FFA76B", glow: "#E8694F", rock, rim: "#FFD06B", lit: "#D9582F", half: "#8A3340", deep: "#571F3C" },
    },
    night: night("fall", [[0, rock], [0.42, "#1A183E"], [0.72, "#4C2F62"], [0.95, "#96608A"]]),
  },
};
