// Scenes for a first day: what a list shows before there is anything in it. Wide, 5:3, and each waits for someone.
import { between, circle, cut, firs, inks, land, line, massif, pine, poly, print, ridge, ripples, sky, sliver, stars, sweep } from "../kit/ink.mjs";

const SIZE = [200, 120];
const scene = (name, seed, stops, draw, tilt = 0.12) => print(name, seed, stops, draw, tilt, SIZE);
const f = (v) => (Math.round(v * 10) / 10).toString();

/** A paper lantern hanging from (x, y), `s` times 13 units tall. */
const lantern = (x, y, s) => {
  const w = 5 * s, h = 13 * s;
  return {
    body: `M${f(x - w * 0.62)} ${f(y + 1.4 * s)}Q${f(x - w * 1.25)} ${f(y + h * 0.5)} ${f(x - w * 0.62)} ${f(y + h)}L${f(x + w * 0.62)} ${f(y + h)}Q${f(x + w * 1.25)} ${f(y + h * 0.5)} ${f(x + w * 0.62)} ${f(y + 1.4 * s)}Z`,
    side: `M${f(x + w * 0.2)} ${f(y + 1.4 * s)}Q${f(x + w * 0.55)} ${f(y + h * 0.5)} ${f(x + w * 0.2)} ${f(y + h)}L${f(x + w * 0.62)} ${f(y + h)}Q${f(x + w * 1.25)} ${f(y + h * 0.5)} ${f(x + w * 0.62)} ${f(y + 1.4 * s)}Z`,
    caps: [poly([[x - 3.4 * s, y], [x + 3.4 * s, y], [x + 3.4 * s, y + 1.8 * s], [x - 3.4 * s, y + 1.8 * s]]), poly([[x - 3.2 * s, y + h - 0.6 * s], [x + 3.2 * s, y + h - 0.6 * s], [x + 2.6 * s, y + h + 1.2 * s], [x - 2.6 * s, y + h + 1.2 * s]])],
    ribs: [0.3, 0.5, 0.7].map((t) => cut(x - w * 0.9, y + h * t, x + w * 0.9, y + h * t, 0.22 * s, 0.5 * s)),
  };
};

export const scenes = {
  // The badge "Unbroken Squad" is this line with all six burning.
  no_squad: scene("no_squad", 501, [[0, "#0B1233"], [0.5, "#22346F"], [0.85, "#5A68A8"]], (r, pen) => {
    stars(r, pen, 22, 44);
    pen(circle(150, 34, 17), "#F8ECCB");
    pen([cut(140, 32, 152, 27, 1.6), cut(146, 41, 160, 35, 1.9), cut(150, 26, 157, 23, 1)], "#E4D09C");
const far = { ...inks.night, lit: "#8CA5D6", gold: "#B4C7EC", half: "#4D6AA6", ice: "#3D5B9A", shade: "#2A4184", deep: "#1F3270", rock: "#253A7A" };
    pen.massif({ top: [66, 70], left: [18, 100], right: [116, 100], base: 104, sun: 1, ink: far, size: 0.42, faces: 5, hatch: 0.4 });
    pen.massif({ top: [120, 62], left: [72, 98], right: [178, 100], base: 104, sun: 1, ink: far, size: 0.5, faces: 6, hatch: 0.4 });
    land(r, pen, 88, 78, "#2B3F7C", 1.8, 11);
    const g = land(r, pen, 98, 94, "#1B2A5E", 1.6, 11);
    firs(r, pen, g, "#1B2A5E", { from: 40, to: 170, gap: [6, 14], high: [7, 14] });
    pen([pine(r, 12, 118, 100), pine(r, 189, 118, 108), pine(r, 24, 120, 52), pine(r, 178, 120, 44)], "#0B1430");
    const at = (t) => [13 + 176 * t, 38 + 62 * t * (1 - t) - 5 * t];
    pen(Array.from({ length: 30 }, (_, i) => { const a = at(i / 30), b = at((i + 1) / 30); return cut(a[0] - 0.4, a[1], b[0] + 0.4, b[1], 0.5); }), "#C9B79C");
    for (let i = 0; i < 6; i++) {
      const [x, y] = at((i + 0.9) / 6.8), lit = i === 1, l = lantern(x, y + 1.4, 1.42);
      pen(l.body, lit ? "#FFC25C" : "#4A5F9E");
      pen(l.side, lit ? "#FF9A3D" : "#33477F");
      pen(l.ribs, lit ? "#F0812E" : "#24356B");
      pen(l.caps, "#0B1430");
      if (lit) pen(circle(x - 1.2, y + 11.4, 3.4), "#FFF1C9");
    }
    land(r, pen, 104, 101, "#0B1430", 1.2, 12);
  }),
  // First light over the valley: one window is already lit.
  no_posts: scene("no_posts", 502, [[0, "#0F3A5C"], [0.5, "#2E8296"], [0.8, "#F2C98A"]], (r, pen) => {
    pen(circle(140, 77, 19), "#FF8A4C");
    sky(r, pen, [20, 30, 12, 40], ["#4FA3AE", "#7CC0BE"], { x: [-10, 140], len: [50, 90], thick: [0.7, 1.7] });
    const ink = { lit: "#F7C9A0", gold: "#FFE0B4", half: "#5C93A6", rock: "#1E5673", shade: "#2A6A85", ice: "#7FB9C2", deep: "#1B4E6B" };
    pen.massif({ top: [44, 26], left: [-30, 84], right: [104, 86], base: 90, sun: 1, ink, size: 0.86, faces: 8 });
    pen.massif({ top: [184, 44], left: [138, 84], right: [236, 88], base: 90, sun: -1, ink, size: 0.56, faces: 5 });
    land(r, pen, 78, 74, "#2C6B78", 1.4, 11);
    const g = land(r, pen, 88, 84, "#1D4F60", 1.4, 11);
    firs(r, pen, g, "#1D4F60", { from: 2, to: 70, gap: [5, 10], high: [8, 16] });
    firs(r, pen, g, "#1D4F60", { from: 150, to: 200, gap: [5, 10], high: [8, 18] });
    const cabin = (x, y, s, lit) => {
      pen(poly([[x - 7 * s, y - 6 * s], [x + 7 * s, y - 6 * s], [x + 7 * s, y + 3 * s], [x - 7 * s, y + 3 * s]]), lit ? "#15394C" : "#173F52");
      pen(poly([[x - 9 * s, y - 5.4 * s], [x - 5.6 * s, y - 12 * s], [x + 5.6 * s, y - 12 * s], [x + 9 * s, y - 5.4 * s]]), "#0B2536");
      pen(poly([[x + 2.4 * s, y - 14.4 * s], [x + 4.8 * s, y - 14.4 * s], [x + 4.8 * s, y - 10 * s], [x + 2.4 * s, y - 10 * s]]), "#0B2536");
      if (lit) {
        pen(poly([[x - 7 * s, y + 1.6 * s], [x + 7 * s, y + 1.6 * s], [x + 7 * s, y + 3 * s], [x - 7 * s, y + 3 * s]]), "#0B2536");
        pen(poly([[x - 3.8 * s, y - 4.2 * s], [x + 1.2 * s, y - 4.2 * s], [x + 1.2 * s, y + 0.8 * s], [x - 3.8 * s, y + 0.8 * s]]), "#FFD98A");
        pen([cut(x - 1.3 * s, y - 4.4 * s, x - 1.3 * s, y + s, 0.3 * s), cut(x - 4 * s, y - 1.7 * s, x + 1.4 * s, y - 1.7 * s, 0.3 * s)], "#8A4B22");
        pen([cut(x + 3.6 * s, y - 15 * s, x + 17 * s, y - 27 * s, 1.5 * s, -1.6 * s), cut(x + 8 * s, y - 21 * s, x + 23 * s, y - 31 * s, 1 * s, -1.2 * s)], "#CFE6DC");
      } else pen(poly([[x - 3 * s, y - 3.6 * s], [x + 0.6 * s, y - 3.6 * s], [x + 0.6 * s, y + 0.2 * s], [x - 3 * s, y + 0.2 * s]]), "#0F2E40");
    };
    cabin(158, 85, 0.6); cabin(116, 82, 0.55); cabin(36, 87, 0.7);
    land(r, pen, 93, 91, "#123B4C", 1.2, 11);
    cabin(78, 97, 1.42, true);
    const front = land(r, pen, 102, 100, "#071E2C", 1.2, 12);
    firs(r, pen, front, "#071E2C", { from: -2, to: 30, gap: [7, 11], high: [16, 34] });
    firs(r, pen, front, "#071E2C", { from: 168, to: 204, gap: [7, 11], high: [16, 36] });
  }),
  // Fresh snow, a trail post, and no track yet.
  no_workouts: scene("no_workouts", 503, [[0, "#123A66"], [0.6, "#4C9BC0"], [0.9, "#CFEAEA"]], (r, pen) => {
    pen(circle(58, 38, 19), "#FF6A32");
    sky(r, pen, [18, 34, 50], ["#7CC3D8", "#B8E2E6"], { x: [0, 130], len: [50, 90], thick: [0.7, 1.6] });
    pen.massif({ top: [132, 18], left: [62, 92], right: [226, 88], base: 96, sun: -1, ink: inks.snow, size: 1, faces: 9 });
    pen.massif({ top: [20, 52], left: [-26, 90], right: [66, 92], base: 94, sun: 1, ink: inks.snow, size: 0.5, faces: 5 });
    const g = land(r, pen, 82, 76, "#A9D6E4", 1.4, 11);
    firs(r, pen, g, "#1D4F7C", { from: 0, to: 60, gap: [5, 9], high: [8, 17] });
    firs(r, pen, g, "#1D4F7C", { from: 140, to: 204, gap: [5, 9], high: [9, 20] });
    pen(`M-4 96Q50 80 104 88Q160 94 204 80V124H-4Z`, "#EAF5F5");
    pen([cut(20, 98, 92, 92, 1.1), cut(66, 101, 150, 93, 1.4), cut(120, 98, 192, 88, 1.2)], "#BFDDE8");
    pen([poly([[149, 66], [152.4, 66], [152.8, 104], [148.8, 104]]), poly([[137, 68], [160, 66.6], [166, 71.4], [160.4, 76.4], [137.4, 77.4]])], "#0A2036");
    pen(poly([[138.6, 69.6], [159.2, 68.3], [162.8, 71.6], [159.6, 74.8], [138.9, 75.8]]), "#F6D7A8");
    pen(cut(152, 104, 188, 109, 1.2), "#9CC6D9");
    land(r, pen, 105, 103, "#0A2036", 1.3, 12);
  }),
  // One goose on its way from one summit to the other.
  no_messages: scene("no_messages", 504, [[0, "#2A2A66"], [0.45, "#7D4F93"], [0.75, "#F19A7F"], [0.95, "#FFD2A0"]], (r, pen) => {
    sky(r, pen, [16, 28, 44], ["#A96C9E", "#D98A94"], { x: [-10, 130], len: [46, 90], thick: [0.7, 1.6] });
    pen(circle(100, 60, 30), "#FFDFA8");
    const ink = { lit: "#F9B98E", gold: "#FFDDB0", half: "#8C5B95", rock: "#2F2A62", shade: "#4A3F85", ice: "#8B78B8", deep: "#2C2A62" };
    pen.massif({ top: [32, 26], left: [-40, 96], right: [92, 98], base: 102, sun: 1, ink, size: 0.94, faces: 8 });
    pen.massif({ top: [170, 34], left: [112, 98], right: [240, 96], base: 102, sun: -1, ink, size: 0.86, faces: 8 });
    // Flying up to the right: far wing, body with neck and bill, near wing, and light between its feathers.
    const bird = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${f(76 + Number(x))} ${f(34 + Number(y))}`);
    pen(bird("M23 27Q26 8 41 -13Q43 -7 42 -1L44.5 -2Q44 4 41.5 8L44.5 7.500Q42 15 35 24Z"), "#5A4490");
    pen(bird("M-3 40Q8 31 21 28Q32 25.5 40 19.500Q50 11 58.5 3.500Q61 1.5 63.5 2.300Q65.5 3 65.7 4.800Q64.5 6.8 62 7Q56 12 50 17.500Q45.5 21.5 42 26Q37 32 27 34.500Q15 37 6 42Q3 39.5 -3 40Z"), "#241F52");
    pen(bird("M65 3.200L71 6.200L64.3 6.600Q65.4 5 65 3.200Z"), "#F08A4E");
    pen(bird("M33 26Q29 8 7 -9L10 -3.500L2.5 -6L6.5 0L-0.5 -1.500L5 5L-1.5 4.500Q7 17 17 29.500Q27 33 33 26Z"), "#241F52");
    pen([[11, 1, 27, 20], [8, 5.5, 23, 22.5], [8, 10, 20, 25]].map(([x1, y1, x2, y2]) => cut(76 + x1, 34 + y1, 76 + x2, 34 + y2, 0.45)), "#8B78B8");
    land(r, pen, 90, 88, "#5A3C78", 1.6, 11);
    const g = land(r, pen, 97, 95, "#38295F", 1.5, 11);
    firs(r, pen, g, "#38295F", { gap: [6, 12], high: [7, 15] });
    land(r, pen, 104, 102, "#171438", 1.2, 12);
  }),
  // Three stones before sunrise. Nobody stands on them yet.
  no_standings: scene("no_standings", 505, [[0, "#0D1B45"], [0.45, "#3D4E8F"], [0.72, "#E0876F"], [0.9, "#FFC98F"]], (r, pen) => {
    stars(r, pen, 12, 26);
    sky(r, pen, [30, 42], ["#5B66A6", "#8A79AE"], { x: [-10, 130], len: [46, 90], thick: [0.6, 1.4] });
    pen(circle(100, 84, 33), "#FF8250");
    const ink = { lit: "#E79A86", gold: "#FFC79C", half: "#5B568F", rock: "#26336B", shade: "#33427F", ice: "#6F74AE", deep: "#222F66" };
    pen.massif({ top: [26, 50], left: [-28, 92], right: [82, 92], base: 96, sun: 1, ink, size: 0.6, faces: 6 });
    pen.massif({ top: [176, 46], left: [120, 92], right: [232, 92], base: 96, sun: -1, ink, size: 0.62, faces: 6 });
    land(r, pen, 88, 87, "#232A5C", 1.2, 11);
// Hewn by hand: an uneven outline, a lit top, and a few faces that all run down.
    const stone = (x1, x2, y) => {
      const side = (x, way) => [0.25, 0.55, 0.85].map((t) => [x + way * (between(r, -0.4, 1.6) + t * 1.6), y + (112 - y) * t]);
      const top = [[x1, y], [x1 + (x2 - x1) * 0.3, y - between(r, 0.4, 1.2)], [x1 + (x2 - x1) * 0.68, y - between(r, -0.2, 0.8)], [x2, y + between(r, 0, 0.8)]];
      pen(poly([...top, ...side(x2, 1), [x2 + 3, 114], [x1 - 3, 114], ...side(x1, -1).reverse()]), "#1C2453");
      pen(Array.from({ length: 4 }, (_, i) => sliver(r, x1 + (x2 - x1) * (0.16 + i * 0.22), y + between(r, 3, 8), between(r, 0.6, 2.4), (112 - y) * between(r, 0.4, 0.75), between(r, 1.4, 2.4), 3)), "#2C3770");
      pen(poly([...top, [x2 - 0.4, y + between(r, 2.6, 3.6)], [x1 + (x2 - x1) * 0.6, y + between(r, 1.8, 2.6)], [x1 + (x2 - x1) * 0.34, y + between(r, 2.4, 3.4)], [x1 + 0.4, y + between(r, 1.8, 2.8)]]), "#F7B78F");
    };
    stone(52, 82, 80); stone(120, 149, 87); stone(83, 119, 68);
    land(r, pen, 103, 102, "#0A1030", 1.3, 12);
  }),
  // Six seats around a fire that nobody has lit yet.
  no_commitments: scene("no_commitments", 506, [[0, "#122B47"], [0.42, "#2D6A6C"], [0.78, "#CBD096"]], (r, pen) => {
    stars(r, pen, 10, 20);
    pen(circle(152, 52, 15), "#FFE3AE");
    sky(r, pen, [22, 36], ["#437F7C", "#7BAA8B"], { x: [-10, 110], len: [46, 84], thick: [0.6, 1.5] });
    const ink = { lit: "#EFD9A6", gold: "#FFECC0", half: "#4F8A80", rock: "#1C4B4F", shade: "#2B6767", ice: "#7DB39B", deep: "#174045" };
    pen.massif({ top: [58, 24], left: [-18, 78], right: [122, 80], base: 84, sun: 1, ink, size: 0.8, faces: 8 });
    pen.massif({ top: [196, 40], left: [150, 78], right: [240, 80], base: 84, sun: -1, ink, size: 0.5, faces: 5 });
    const back = land(r, pen, 74, 72, "#1F5349", 1.4, 11);
    firs(r, pen, back, "#1F5349", { from: 2, to: 200, gap: [5, 10], high: [8, 17] });
    // The clearing, and the trees that stand around it.
    pen(`M-4 84Q46 75 100 75Q158 75 204 83V124H-4Z`, "#3F7F61");
    pen([cut(12, 88, 74, 83, 1), cut(116, 81, 186, 85, 1.1), cut(24, 103, 66, 106, 1), cut(132, 107, 190, 101, 1.2)], "#326C54");
    const oval = (x, y, a, b) => `M${f(x - a)} ${f(y)}A${f(a)} ${f(b)} 0 1 0 ${f(x + a)} ${f(y)}A${f(a)} ${f(b)} 0 1 0 ${f(x - a)} ${f(y)}Z`;
    const seat = (x, y, s) => {
      const w = 9 * s, h = 8.5 * s, t = 3 * s;
      pen(cut(x - w, y + h + 0.6, x - w - 17 * s, y + h + 3.4 * s, 1.5 * s), "#275C4A");
      pen(`M${f(x - w)} ${f(y)}L${f(x - w * 1.08)} ${f(y + h)}Q${f(x)} ${f(y + h + t * 1.5)} ${f(x + w * 1.08)} ${f(y + h)}L${f(x + w)} ${f(y)}Z`, "#10332F");
      pen([0.34, 0.62, 0.86].map((k) => cut(x + w * k, y + t * 0.9, x + w * (k + 0.05), y + h * between(r, 0.8, 1.1), 0.7 * s)), "#C08B5C");
      pen([-0.6, -0.2].map((k) => cut(x + w * k, y + t * 1.1, x + w * k, y + h * between(r, 0.8, 1.1), 0.5 * s)), "#235549");
      pen(oval(x, y, w, t), "#F4D6A2");
      pen(oval(x - w * 0.06, y + 0.1, w * 0.6, t * 0.56), "#DDAE73");
      pen(oval(x - w * 0.08, y + 0.1, w * 0.42, t * 0.38), "#F4D6A2");
    };
    const place = (deg) => [100 + 55 * Math.cos((deg * Math.PI) / 180), 87 + 11.5 * Math.sin((deg * Math.PI) / 180)];
    for (const deg of [240, 300]) seat(...place(deg), 0.78);
    for (const deg of [180, 0]) seat(...place(deg), 0.98);
    // Wood that is laid but not burning, in a ring of stones.
    const ring = Array.from({ length: 10 }, (_, i) => { const a = ((i + 0.5) / 10) * Math.PI * 2; return [100 + 15.5 * Math.cos(a), 93 + 4.8 * Math.sin(a), between(r, 2.1, 2.7)]; });
    const stones = (list) => {
      pen(list.map(([x, y, q]) => poly([[x - q, y + q * 0.75], [x - q * 1.25, y], [x - q * 0.75, y - q * 0.75], [x + q * 0.5, y - q * 0.9], [x + q * 1.2, y - q * 0.15], [x + q * 1.05, y + q * 0.75]])), "#17433D");
      pen(list.map(([x, y, q]) => poly([[x - q * 0.75, y - q * 0.75], [x + q * 0.5, y - q * 0.9], [x + q * 1.2, y - q * 0.15], [x + q * 0.7, y - q * 0.05], [x - q * 0.1, y - q * 0.4]])), "#A9C2A0");
    };
    stones(ring.filter(([, y]) => y < 93));
    pen(oval(100, 93.4, 12, 3.4), "#17433D");
    const log = (x1, y1, x2, y2, w, dark, lit) => {
      const l = Math.hypot(x2 - x1, y2 - y1), nx = (-(y2 - y1) / l) * w, ny = ((x2 - x1) / l) * w;
      pen(poly([[x1 - nx, y1 - ny], [x2 - nx * 0.7, y2 - ny * 0.7], [x2 + nx * 0.7, y2 + ny * 0.7], [x1 + nx, y1 + ny]]), dark);
      pen(poly([[x1 + nx * 0.1, y1 + ny * 0.1], [x2 + nx * 0.1, y2 + ny * 0.1], [x2 + nx * 0.7, y2 + ny * 0.7], [x1 + nx, y1 + ny]]), lit);
    };
    log(107.5, 93, 97.4, 73, -1.5, "#5B3327", "#B4703F"); log(92.5, 93, 102.8, 72.4, -1.5, "#5B3327", "#8C5334");
    log(103.6, 95.4, 98.8, 71, -1.6, "#6E3E2B", "#D08A50"); log(96, 95.4, 101.4, 70.6, -1.6, "#5B3327", "#A9673C");
    stones(ring.filter(([, y]) => y >= 93));
    for (const deg of [120, 60]) seat(...place(deg), 1.2);
    const front = land(r, pen, 109, 108, "#071F1F", 1.3, 12);
    firs(r, pen, front, "#071F1F", { from: -2, to: 18, gap: [7, 11], high: [22, 44] });
    firs(r, pen, front, "#071F1F", { from: 184, to: 204, gap: [7, 11], high: [22, 48] });
  }),
};
