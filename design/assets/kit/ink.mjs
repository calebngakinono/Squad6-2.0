// The drawing tools of Squad Six's artwork: flat shapes that look cut with a knife and printed in a few inks.
// Everything takes a seeded random, so a drawing comes out the same every time. Coordinates are in units of a
// 120 x 150 block. ../README.md explains the style.
import { readFileSync } from "node:fs";
export const rng = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const between = (r, a, b) => a + (b - a) * r();
const n = (v) => {
  const s = (Math.round(v * 10) / 10).toString();
  return s === "-0" ? "0" : s;
};
export const poly = (pts) => "M" + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join("L") + "Z";
export const line = (pts) => "M" + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join("L");
export const circle = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
/** One cut of the knife: pointed at both ends, thickest a little before the middle. */
export const cut = (x1, y1, x2, y2, w, bend = 0) => {
  const dx = x2 - x1,
    dy = y2 - y1,
    l = Math.hypot(dx, dy) || 1,
    nx = -dy / l,
    ny = dx / l,
    mx = x1 + dx * 0.45,
    my = y1 + dy * 0.45;
  return `M${n(x1)} ${n(y1)}Q${n(mx + nx * (bend + w))} ${n(my + ny * (bend + w))} ${n(x2)} ${n(y2)}Q${n(mx + nx * (bend - w))} ${n(my + ny * (bend - w))} ${n(x1)} ${n(y1)}Z`;
};
/** A jagged way from a to b: long flat steps and short drops, like a ridge. */
export const ridge = (r, [ax, ay], [bx, by], steps, rough) => {
  const pts = [[ax, ay]];
  for (let i = 1; i < steps; i++) {
    const t = (i + between(r, -0.28, 0.28)) / steps,
      e = i % 2 ? 1 : -1;
    pts.push([ax + (bx - ax) * t, ay + (by - ay) * t + e * rough * between(r, 0.35, 1) * Math.min(1, 1.6 - t)]);
  }
  pts.push([bx, by]);
  return pts;
};
/** A chiselled face: a sharp start, angular sides and a torn end. (dx, dy) is the way it runs. */
export const sliver = (r, x, y, dx, dy, w, teeth = 2) => {
  const len = Math.hypot(dx, dy),
    ux = dx / len,
    uy = dy / len,
    px = -uy,
    py = ux,
    steps = Math.max(3, Math.round(len / 5));
  const at = (t, s) => [x + ux * len * t + px * s, y + uy * len * t + py * s];
  const left = [],
    right = [];
  let drift = 0;
  for (let i = 1; i <= steps; i++) {
    const t = (i / steps) * 0.86,
      half = w * Math.pow(t, 0.75) * between(r, 0.62, 1.1);
    drift += between(r, -0.22, 0.22) * w;
    left.push(at(t + between(r, -0.03, 0.03), drift - half * between(r, 0.7, 1.25)));
    right.push(at(t + between(r, -0.03, 0.03), drift + half * between(r, 0.7, 1.25)));
  }
  const l = left.at(-1),
    q = right.at(-1),
    end = [];
  for (let i = 0; i <= teeth * 2; i++) {
    const s = i / (teeth * 2),
      long = i % 2 ? between(r, 0.1, 0.24) : between(r, -0.08, 0.02);
    end.push([l[0] + (q[0] - l[0]) * s + ux * len * long, l[1] + (q[1] - l[1]) * s + uy * len * long]);
  }
  return poly([[x, y], ...left, ...end, ...right.reverse()]);
};
/** A fir: a thin tip and drooping, uneven branches. */
export const pine = (r, x, y, h, lean = 0) => {
  const tiers = Math.max(4, Math.round(h / 3.2)),
    L = [],
    R = [],
    w = h * between(r, 0.2, 0.25);
  for (let i = 1; i <= tiers; i++) {
    const t = i / tiers,
      yy = y - h + h * 0.94 * t,
      half = w * Math.pow(t, 0.85);
    const a = half * between(r, 0.72, 1.12),
      b = half * between(r, 0.72, 1.12),
      cx = x + lean * (1 - t);
    L.push([cx - a, yy + h * 0.018], [cx - a * 0.42, yy - h * 0.012]);
    R.push([cx + b, yy + h * 0.018], [cx + b * 0.42, yy - h * 0.012]);
  }
  const trunk = h * 0.028;
  return poly([
    [x + lean, y - h],
    ...L,
    [x - trunk, y - h * 0.05],
    [x - trunk, y + 1.5],
    [x + trunk, y + 1.5],
    [x + trunk, y - h * 0.05],
    ...R.reverse(),
  ]);
};
/** Swept cloud: a few overlapping cuts along one direction, thick towards the sun. */
export const sweep = (r, x, y, len, w, angle, strands = 4) => {
  const a = (angle * Math.PI) / 180,
    ux = Math.cos(a),
    uy = Math.sin(a),
    out = [];
  for (let i = 0; i < strands; i++) {
    const s = between(r, 0, 0.45) * len,
      l = len * between(r, 0.4, 1),
      off = between(r, -1, 1) * w * 1.4;
    const x1 = x + ux * s - uy * off,
      y1 = y + uy * s + ux * off;
    out.push(cut(x1, y1, x1 + ux * l, y1 + uy * l, w * between(r, 0.35, 1), between(r, -0.6, 0.6)));
  }
  return out.join("");
};
const glyphs = JSON.parse(readFileSync(new URL("./digits.json", import.meta.url)));
const move = (d, sx, tx, ty) =>
  d.replace(
    /-?\d+(\.\d+)?/g,
    (
      (i) => (v) =>
        n(Number(v) * sx + (i++ % 2 ? ty : tx))
    )(0),
  );
/** Numbers as outlines of Barlow Condensed ExtraBold Italic (digits.json, SIL Open Font License): baseline at y, `cap` high. */
export const text = (s, x, y, cap, align = "left", track = 0) => {
  const k = cap / 70,
    wide = [...s].reduce((a, c) => a + glyphs[c].w * k + track, -track);
  let cx = align === "right" ? x - wide : align === "center" ? x - wide / 2 : x;
  return [...s]
    .map((c) => {
      const d = move(glyphs[c].d, k, cx, y);
      cx += glyphs[c].w * k + track;
      return d;
    })
    .join("");
};
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const along = (pts, t) => {
  const i = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
  return lerp(pts[i], pts[i + 1], t * (pts.length - 1) - i);
};
/**
 * A mountain in five flat inks, lit from the side the sun is on (-1 left, 1 right).
 * top, left and right are the summit and where its ridges leave; base is the height the faces run down to.
 */
export const massif = (r, { top, left, right, base, sun = -1, ink, size = 1, rough = 2.6, faces = 7, hatch = 1 }) => {
  const near = sun < 0 ? left : right,
    far = sun < 0 ? right : left,
    s = sun,
    high = base - top[1];
  const A = ridge(r, top, near, Math.max(5, Math.round(12 * size)), rough * size),
    B = ridge(r, top, far, Math.max(5, Math.round(10 * size)), rough * 1.05 * size);
  // The edge between light and shade comes down the front in a zigzag, drifting away from the sun.
  const spine = [top];
  for (let i = 1, k = 7; i <= k; i++) {
    const t = i / k;
    spine.push([top[0] - s * high * (0.05 * t + (i % 2 ? -0.035 : 0.045)), top[1] + high * Math.pow(t, 0.92)]);
  }
  const out = [];
  const add = (list, color) => list.length && out.push([color, list.join("")]);
  add(
    [
      poly(
        [...A].reverse().concat(B.slice(1), [
          [far[0], base + 2],
          [near[0], base + 2],
        ]),
      ),
    ],
    ink.shade,
  );
  add([poly([...A].reverse().concat(spine.slice(1), [[near[0], base]]))], ink.lit);
  const half = [],
    rock = [],
    gold = [],
    ice = [],
    deep = [],
    glint = [],
    knife = [],
    spark = [];
  for (let i = 0; i < faces; i++) {
    const t = (i + 0.35) / faces,
      [x, y] = along(A, t * 0.92),
      len = (base - y) * between(r, 0.42, 0.72),
      out1 = s * len * between(r, 0.3, 0.62);
    half.push(sliver(r, x - s * 2 * size, y + 2.5 * size, out1, len, (2.2 + 2.2 * (1 - t)) * size, 3));
    if (i % 3 !== 2) rock.push(sliver(r, x - s * 1.4 * size, y + 1.4 * size, out1 * 0.5, len * 0.46, (1.3 + 0.9 * (1 - t)) * size, 2));
    if (i % 2) gold.push(sliver(r, x - s * 5 * size, y + 5 * size, out1 * 0.7, len * 0.5, 1.5 * size, 2));
  }
  for (let i = 1; i < 6; i++) {
    const [x, y] = spine[i],
      len = (base - y) * between(r, 0.45, 0.7);
    half.push(sliver(r, x + s * 1.2 * size, y, s * len * 0.34, len, 2.7 * size, 3));
  }
  for (let i = 0; i < faces - 1; i++) {
    const t = (i + 0.2) / faces,
      [x, y] = along(B, t * 0.8),
      len = (base - y) * between(r, 0.42, 0.68),
      away = -s * len * between(r, 0.42, 0.8);
    ice.push(sliver(r, x + s * 1.6 * size, y + 2.2 * size, away, len, (1.8 + 1.6 * (1 - t)) * size, 3));
    if (i % 2 === 0) glint.push(sliver(r, x + s * 0.6 * size, y + 1.2 * size, away * 0.55, len * 0.42, 0.9 * size, 2));
  }
  for (let i = 0; i < 6; i++) {
    const [x, y] = spine[i],
      len = (base - y) * between(r, 0.5, 0.78);
    deep.push(sliver(r, x - s * (i ? 2.2 : 0.8) * size, y + (i ? 0 : 3) * size, -s * len * between(r, 0.3, 0.62), len, (2.1 + i * 0.18) * size, 3));
  }
  for (let i = 0; i < 26 * hatch; i++) {
    const a = along(A, between(r, 0.05, 0.95)),
      b = along(spine, between(r, 0.1, 0.95)),
      [x, y] = lerp(a, b, between(r, 0.12, 0.9)),
      l = between(r, 4, 11) * size;
    if (y + l < base) knife.push(cut(x, y, x + s * l * 0.42, y + l, 0.34 * size));
    const c = along(B, between(r, 0.05, 0.9)),
      [u, v] = lerp(c, along(spine, between(r, 0.2, 0.95)), between(r, 0.1, 0.85)),
      m = between(r, 4, 12) * size;
    if (v + m < base) spark.push(cut(u, v, u - s * m * 0.6, v + m, 0.34 * size));
  }
  add(gold, ink.gold);
  add(half, ink.half);
  add(rock, ink.rock);
  add(knife, ink.half);
  add(ice, ink.ice);
  add(deep, ink.deep);
  add(glint, ink.lit);
  add(spark, ink.ice);
  return out;
};
/** The block: rounded by hand, a little uneven on every side. */
export const plate = (r, w, h, m = 1, c = 7) => {
  const j = () => between(r, -0.45, 0.45),
    pts = [],
    arc = (cx, cy, a) => {
      for (let i = 0; i <= 3; i++) {
        const q = a + (i / 3) * (Math.PI / 2);
        pts.push([cx + Math.cos(q) * c + j() * 0.5, cy + Math.sin(q) * c + j() * 0.5]);
      }
    };
  const run = (x1, y1, x2, y2, k) => {
    for (let i = 1; i < k; i++) pts.push([x1 + ((x2 - x1) * i) / k + (y1 === y2 ? 0 : j()), y1 + ((y2 - y1) * i) / k + (y1 === y2 ? j() : 0)]);
  };
  arc(w - m - c, m + c, -Math.PI / 2);
  run(w - m, m + c, w - m, h - m - c, 9);
  arc(w - m - c, h - m - c, 0);
  run(w - m - c, h - m, m + c, h - m, 7);
  arc(m + c, h - m - c, Math.PI / 2);
  run(m, h - m - c, m, m + c, 9);
  arc(m + c, m + c, Math.PI);
  run(m + c, m, w - m - c, m, 7);
  return poly(pts);
};
export const W = 120,
  H = 150;
export const inks = {
  snow: { lit: "#FCE9D2", gold: "#FFC58C", half: "#4C93BE", rock: "#1B4170", shade: "#2B66A1", ice: "#8FD5E5", deep: "#153862" },
  dusk: { lit: "#F7B08A", gold: "#FFD3A1", half: "#7A5B8F", rock: "#2C2B5C", shade: "#3C4684", ice: "#7F86BE", deep: "#232A5C" },
  night: { lit: "#5F86B4", gold: "#7FA6CC", half: "#2C5286", rock: "#12284E", shade: "#1B3865", ice: "#3B6699", deep: "#102447" },
  noon: { lit: "#FFF6E3", gold: "#FFDFA6", half: "#5EA6C8", rock: "#2A5B8C", shade: "#3A7DB3", ice: "#A9E2EA", deep: "#22527F" },
  ember: { lit: "#FFD9B0", gold: "#FFB36B", half: "#A85C6E", rock: "#4B2C57", shade: "#6B3F70", ice: "#C07F92", deep: "#3E2550" },
};
/**
 * A print: ink on a block, upright unless it gets another size. `draw` gets a seeded random and a pen, and adds flat
 * shapes from back to front. The pen knows how wide and tall the block is.
 */
export const print =
  (name, seed, sky, draw, tilt = 0.25, [w, h] = [W, H]) =>
  () => {
    const r = rng(seed),
      art = [[]],
      pen = (d, color, opacity) => {
        const list = (Array.isArray(d) ? d : [d]).join("");
        if (list) art.at(-1).push(opacity ? [color, list, opacity] : [color, list]);
      };
    pen.w = w;
    pen.h = h;
    pen.within = (clip, inside) => {
      art.push([]);
      inside();
      const group = art.pop();
      art.at(-1).push({ clip, art: group });
    };
    pen.massifOf = (own, o) => {
      for (const m of massif(own, o)) pen(m[1], m[0]);
    };
    pen.massif = (o) => {
      pen.massifOf(r, o);
    };
    // The sky stops a hair inside the block's edge. Otherwise its bright foot would shine through around dark ground.
    const edge = (inset) => plate(rng(seed + 900), w, h, 1 + inset);
    draw(r, pen);
    return { name, w, h, edge: edge(0), sky: { tilt, stops: sky, d: edge(0.35) }, art: art[0], number: pen.number };
  };
// Parts that several scenes share.
export const land = (r, pen, y1, y2, color, rough = 1.6, steps = 9) => {
  const g = ridge(r, [-4, y1], [pen.w + 4, y2], steps, rough);
  pen(
    poly(
      g.concat([
        [pen.w + 4, pen.h + 4],
        [-4, pen.h + 4],
      ]),
    ),
    color,
  );
  return g;
};
export const heightAt = (g, x) => {
  for (let i = 1; i < g.length; i++)
    if (g[i][0] >= x) {
      const [a, b] = [g[i - 1], g[i]];
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1);
    }
  return g.at(-1)[1];
};
export const firs = (r, pen, g, color, { from = 0, to = pen.w, gap = [4.5, 8.5], high = [12, 24], sink = 3 } = {}) => {
  const t = [];
  for (let x = from; x < to; x += between(r, ...gap)) t.push(pine(r, x, heightAt(g, x) + sink, between(r, ...high), between(r, -0.4, 0.4)));
  pen(t, color);
};
export const sky = (r, pen, list, colors, { x = [-20, 70], angle = -21, len = [40, 80], thick = [0.7, 1.9], strands = 4 } = {}) => {
  for (let i = 0; i < list.length; i++)
    pen(sweep(r, between(r, ...x), list[i], between(r, ...len), between(r, ...thick), angle, strands), colors[i % colors.length]);
};
export const stars = (r, pen, k, y, color = "#CFE3F4") => {
  const s = [];
  for (let i = 0; i < k; i++) {
    const x = between(r, 8, pen.w - 8),
      v = between(r, 8, y),
      q = between(r, 0.28, 0.62);
    s.push(circle(x, v, q));
    if (i % 5 === 0) s.push(cut(x - 2.4, v, x + 2.4, v, 0.24), cut(x, v - 2.6, x, v + 2.6, 0.24));
  }
  pen(s, color);
};
/** Still water: level cuts, denser towards the light. */
export const ripples = (r, pen, y1, y2, k, color, { x = [0, pen.w], len = [8, 34], w = 0.7 } = {}) => {
  const c = [];
  for (let i = 0; i < k; i++) {
    const t = Math.pow(i / k, 1.15),
      y = y1 + (y2 - y1) * t,
      l = between(r, ...len) * (0.5 + t * 0.8),
      a = between(r, x[0] - l * 0.3, x[1] - l * 0.7);
    c.push(cut(a, y, a + l, y + between(r, -0.25, 0.25), w * (0.5 + t)));
  }
  pen(c, color);
};
/** The number in a print's corner, over everything else. It is kept apart from the picture, because a poster says it in words. */
export const number = (pen, s, color = "#FFF1DF", cap = 21) => {
  pen.number = [color, text(s, 9, 141, cap)];
};

/** A bank of cloud seen from above: rounded heads, torn feet, and a shaded underside. */
export const billow = (r, x1, x2, y, high, heads) => {
  let d = `M${x1.toFixed(1)} ${(y + 60).toFixed(1)}L${x1.toFixed(1)} ${y.toFixed(1)}`,
    x = x1;
  const step = (x2 - x1) / heads,
    tops = [];
  for (let i = 0; i < heads; i++) {
    const w = step * between(r, 0.75, 1.25),
      q = Math.min(x2 - x, w),
      h = high * between(r, 0.45, 1),
      yy = y + between(r, -1.6, 1.6);
    if (q <= 0.5) break;
    d += `C${(x + q * 0.02).toFixed(1)} ${(yy - h).toFixed(1)} ${(x + q * 0.92).toFixed(1)} ${(yy - h * 1.08).toFixed(1)} ${(x + q).toFixed(1)} ${yy.toFixed(1)}`;
    tops.push([x + q * 0.5, yy - h * 0.78, q, h]);
    x += q;
  }
  return { d: d + `L${x2.toFixed(1)} ${(y + 60).toFixed(1)}Z`, tops };
};
export const clouds = (r, pen, y, high, heads, color, shade, lit) => {
  const b = billow(r, -10, pen.w + 12, y, high, heads);
  pen(b.d, color);
  const s = [],
    l = [];
  for (const [x, t, q, h] of b.tops) {
    for (let i = 0; i < 4; i++) {
      const yy = t + h * (0.62 + i * 0.32),
        len = q * between(r, 0.5, 1.15);
      s.push(cut(x - len * 0.2 + between(r, -2, 2), yy, x + len * 0.8, yy + between(r, -0.8, 0.8), between(r, 0.4, 0.9)));
    }
    if (lit) l.push(cut(x - q * 0.36, t + h * 0.2, x + q * 0.12, t + h * 0.04, h * 0.1, -h * 0.1));
  }
  pen(s, shade);
  if (lit) pen(l, lit);
};
/** A path of straight lines and curves, turned upside down at `y` and flattened. */
export const mirror = (d, y, squash = 0.8) => {
  let i = 0;
  return d.replace(/[MLQCZ]|-?\d+(\.\d+)?/g, (v) =>
    /[A-Z]/.test(v) ? ((i = 0), v) : i++ % 2 ? String(Math.round((y + (y - Number(v)) * squash) * 10) / 10) : v,
  );
};
