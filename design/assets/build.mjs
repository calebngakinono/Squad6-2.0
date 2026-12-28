// Draws every print and writes what the app loads (apps/mobile/assets/art): the drawing itself (.json), which stays sharp
// at any size and can move, and ready-made pictures (.webp) for lists and shelves, which cost the phone almost nothing.
// The signs (icons.mjs) become one file of outlines, and pictures for the tab bar, which can't draw.
//   node design/assets/build.mjs           draw and write
//   node design/assets/build.mjs --svg     also export each print as an SVG into build/art, to open in Figma or Illustrator
// A test in the app draws them again and compares, so the app's files can't drift from their source.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { channels, proofInksOn, shareOf } from "../../apps/mobile/src/theme/proof.ts";
import { palette } from "../../apps/mobile/src/theme/tokens.ts";
import { icons, LINE } from "./icons.mjs";
import { climb } from "./prints/climb.mjs";
import { emblems, sets } from "./prints/emblems.mjs";
import { grove } from "./prints/grove.mjs";
import { lakes, lamp, lanterns } from "./prints/lanterns.mjs";
import { loader } from "./prints/loader.mjs";
import { medals } from "./prints/medals.mjs";
import { months, special } from "./prints/moon.mjs";
import { squads } from "./prints/range.mjs";
import { scenes } from "./prints/scenes.mjs";
import { season, seasons } from "./prints/season.mjs";
import { moon, summit, summits } from "./prints/summit.mjs";
import { cup, metals, place, unlit } from "./prints/titles.mjs";
import { daylight, workout } from "./prints/workout.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = "apps/mobile/assets/art";

/** Tenths of a unit are plenty: at 240 points wide that is a fifth of a point. Whole numbers and relative moves halve the size. */
const SCALE = 10;
const endsInDigit = (s) => s.length > 0 && s.at(-1) >= "0" && s.at(-1) <= "9";
function compact(d) {
  const tokens = d.match(/[a-zA-Z]|-?\d+(?:\.\d+)?/g);
  let i = 0,
    command = "",
    last = "",
    x = 0,
    y = 0,
    x0 = 0,
    y0 = 0,
    out = "";
  const num = () => Number(tokens[i++]),
    whole = (v) => Math.round(v * SCALE);
  const emit = (letter, values) => {
    let s = letter === last || (last === "m" && letter === "l") ? "" : letter;
    for (const v of values) s += v >= 0 && endsInDigit(s || out) ? ` ${v}` : v;
    out += s;
    last = letter;
  };
  const step = (pairs) => pairs.flatMap(([a, b]) => [a - x, b - y]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) command = tokens[i++];
    if (command === "Z") {
      out += "z";
      last = "z";
      x = x0;
      y = y0;
      continue;
    }
    if (command === "a" || command === "A") {
      const [rx, ry, turn, large, sweep, ex, ey] = [num(), num(), num(), num(), num(), num(), num()];
      const [nx, ny] = command === "a" ? [x + whole(ex), y + whole(ey)] : [whole(ex), whole(ey)];
      emit("a", [whole(rx), whole(ry), turn, large, sweep, nx - x, ny - y]);
      x = nx;
      y = ny;
      continue;
    }
    if (command === "H" || command === "V") {
      const to = whole(num());
      emit("l", command === "H" ? [to - x, 0] : [0, to - y]);
      if (command === "H") x = to;
      else y = to;
      continue;
    }
    const points = Array.from({ length: { M: 1, L: 1, Q: 2, C: 3 }[command] }, () => [whole(num()), whole(num())]);
    const [nx, ny] = points.at(-1);
    if (command === "M") {
      x0 = nx;
      y0 = ny;
    }
    if (command !== "L" || nx !== x || ny !== y) emit(command.toLowerCase(), step(points));
    x = nx;
    y = ny;
    if (command === "M") command = "L";
  }
  return out;
}

const layers = (art) => art.map((a) => (Array.isArray(a) ? [a[0], compact(a[1]), ...a.slice(2)] : { clip: compact(a.clip), art: layers(a.art) }));
const file = (p) => ({
  size: [p.w * SCALE, p.h * SCALE],
  ...(p.sky.stops.length ? { edge: compact(p.edge), sky: { ...p.sky, d: compact(p.sky.d) } } : null),
  art: layers(p.art),
  ...(p.number ? { number: [p.number[0], compact(p.number[1])] } : null),
});

/** What is drawn, by family. Each name is the file's name. */
export const families = {
  prints: { ...climb, ...grove, ...squads, ...months, ...special },
  places: Object.fromEntries(["winter", "spring", "summer", "fall"].map((s) => [s, place(s)])),
  cups: { city: cup("city", false), "city-squad": cup("city", true), national: cup("national", false), "national-squad": cup("national", true) },
  medals,
  emblems,
  scenes,
  loader,
  workout,
  lanterns,
  summit,
  season,
};
/**
 * How wide the ready-made pictures are, in pixels, for a phone with three pixels to the point. Small is for a list: 56 points,
 * or a shield 40 points tall. Medium is for a shelf of prints: 124 points.
 */
const widths = { small: 168, shield: 108, medium: 372 };

/** Families that are always drawn: a scene stands alone and large, and the app puts the others together from their parts and moves them. */
const live = ["scenes", "loader", "workout", "lanterns", "summit", "season"];

/** The ink of a first proof on dark and on light paper. */
export const proofInks = { dark: proofInksOn(palette.dark), light: proofInksOn(palette.light) };

/** The ready-made pictures of one drawing. A cup has one per metal and an emblem one per color set. A print and a medal have their proofs as well. */
function pictures(family, name) {
  const small = widths.small;
  if (live.includes(family)) return [];
  const proofs = (width) => Object.keys(proofInks).map((paper) => ({ size: "proof", key: paper, file: `${name}-proof-${paper}`, width }));
  if (family === "emblems") return Object.entries(sets).map(([set, colors]) => ({ size: "small", key: set, file: `${name}-${set}`, width: widths.shield, colors }));
  if (family === "medals") return [{ size: "small", file: name, width: small }, ...proofs(small)];
  const kinds = family === "cups" ? Object.entries(metals).map(([key, colors]) => ({ key, colors, file: `${name}-${key}` })) : [{ file: name }];
  return [
    ...kinds.map((kind) => ({ ...kind, size: "small", width: small })),
    ...kinds.map((kind) => ({ ...kind, size: "medium", file: `${kind.file}-medium`, width: widths.medium })),
    ...(family === "prints" ? proofs(widths.medium) : []),
  ];
}

/** The app's list of these files. Each is read only when it is first shown. */
const index = "apps/mobile/src/theme/print-files.ts";
const list = () => {
  const load = (path) => `() => require("@/assets/art/${path}")`;
  const entry = (family, name) => {
    const sizes = Object.entries(Object.groupBy(pictures(family, name), ({ size }) => size)).map(([size, all]) => {
      const each = all.map(({ key, file }) => [key ?? size, load(`${family}/${file}.webp`)].join(": ")).join(", ");
      return all[0].key ? `${size}: { ${each} }` : each;
    });
    return `  ${/^\w+$/.test(name) ? name : `"${name}"`}: { ${[`drawing: ${load(`${family}/${name}.json`)}`, ...sizes].join(", ")} },`;
  };
  const inks = (all) => `{ ${Object.entries(all).map(([tone, color]) => `${/^\w+$/.test(tone) ? tone : `"${tone}"`}: "${color}"`).join(", ")} }`;
  const tones = (table) => Object.entries(table).map(([name, all]) => `  ${name}: ${inks(all)},`);
  const names = (table) => Object.keys(table).map((name) => `"${name}"`).join(" | ");
  const light = ({ sun, sky, ink }, tab) =>
    [...(sun ? [`sun: "${sun}",`] : []), `sky: [${sky.map(([at, color]) => `[${at}, "${color}"]`).join(", ")}],`, `ink: ${inks(ink)},`].map((line) => tab + line);
  const hours = (table) => Object.entries(table).flatMap(([name, all]) => [`  ${name}: {`, ...Object.entries(all).flatMap(([hour, one]) => [`    ${hour}: {`, ...light(one, "      "), "    },"]), "  },"]);
  return [
    "// Written by design/assets/build.mjs. Don't edit: change the drawing and run it again.",
    "type Sky = [at: number, color: string][];",
    "type Ink = Record<string, string>;",
    ...Object.entries(families).flatMap(([family, all]) => [`export const ${family} = {`, ...Object.keys(all).map((name) => entry(family, name)), "};"]),
    "/** What a first proof is printed in on dark and on light paper: its dark ink and its light one. The ready-made ones are in them. */",
    `export const proofInks: Record<"dark" | "light", readonly [string, string]> = { ${Object.entries(proofInks).map(([paper, both]) => `${paper}: ["${both.join('", "')}"]`).join(", ")} };`,
    "/** What a cup's tones are in gold (1), silver (2) and bronze (3). */",
    "export const metals: Record<1 | 2 | 3, Record<string, string>> = {",
    ...tones(metals),
    "};",
    "/** And before anybody has won it. */",
    `export const unlit: Ink = ${inks(unlit)};`,
    "/** What an emblem's tones are in each color set. */",
    "export const emblemSets: Record<string, Record<string, string>> = {",
    ...tones(sets),
    "};",
    "/** A workout's picture before sunrise, and in each season's light: its sun, its sky from top to bottom, and its inks. */",
    `export const daylight: Record<${names(daylight)}, { sun: string; sky: Sky; ink: Ink }> = {`,
    ...Object.entries(daylight).flatMap(([name, one]) => [`  ${name}: {`, ...light(one, "    "), "  },"]),
    "};",
    "/** The lake under a squad's lanterns in each season, by night and when the sun comes up. The night's inks have the lamps that aren't lit. */",
    `export const lakes: Record<${names(lakes)}, { night: { sky: Sky; ink: Ink }; dawn: { sun: string; sky: Sky; ink: Ink } }> = {`,
    ...hours(lakes),
    "};",
    "/** A lantern that is lit, and what it puts on the water. */",
    `export const lamp: Ink = ${inks(lamp)};`,
    "/** The summit in each season by day and by night. The places are drawn in the colors of their day; the night has another ink for each of them. */",
    `export const summits: Record<${names(summits)}, { day: { sun: string; sky: Sky; ink: Ink }; night: { sky: Sky; ink: Ink } }> = {`,
    ...hours(summits),
    "};",
    "/** A whole season as a place: its sun, its sky from the top down to the feet of its mountains, and what a picture of it stands on. The mountains have the inks of its daylight. */",
    `export const seasons: Record<${names(seasons)}, { sun: string; sky: Sky; ground: string }> = {`,
    ...Object.entries(seasons).map(([name, { sun, sky, ground }]) => `  ${name}: { sun: "${sun}", sky: [${sky.map(([at, color]) => `[${at}, "${color}"]`).join(", ")}], ground: "${ground}" },`),
    "};",
    "/** The moon over a month, and what gives it a face. */",
    `export const moon = ${inks(moon)};`,
    "",
  ].join("\n");
};

/** The signs as outlines for the app, and the tab bar's list of pictures: each tab has a plain and a chosen one. */
const signs = () =>
  [
    "// Written by design/assets/build.mjs. Don't edit: change design/assets/icons.mjs and run it again.",
    "/** How thick a sign's line is on its grid of 24 by 24. */",
    `export const LINE = ${LINE};`,
    "/** What each sign draws as a line, and what it fills. */",
    "export const signs = {",
    ...Object.entries(icons).map(([name, { line, solid }]) => `  ${name}: { line: "${line.join("")}", solid: "${solid.join("")}" },`),
    "};",
    "",
  ].join("\n");
export const tabs = Object.keys(icons).filter((name) => icons[name].on);
const tabList = () =>
  [
    "// Written by design/assets/build.mjs. Don't edit: change design/assets/icons.mjs and run it again.",
    "export const tabImages = {",
    ...tabs.map((name) => `  ${name}: { default: require("@/assets/art/tabs/${name}.png"), selected: require("@/assets/art/tabs/${name}-on.png") },`),
    "};",
    "",
  ].join("\n");
/** A sign as a whole SVG file. */
export function sign(name, { width = 24, color = "#000000", on = false } = {}) {
  const { line, solid } = on && icons[name].on ? icons[name].on : icons[name];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${width}" height="${width}"><path fill="none" stroke="${color}" stroke-width="${LINE}" stroke-linejoin="round" d="${line.join("")}"/><path fill="${color}" fill-rule="evenodd" d="${solid.join("")}"/></svg>`;
}
/** The tab bar shows a picture at its own size, so this is that size in points. */
const TAB = 28;

const drawn = new Map();
/** One drawing as the app's file. */
function drawing(family, name) {
  const key = `${family}/${name}`;
  if (!drawn.has(key)) drawn.set(key, `${JSON.stringify(file(families[family][name]()))}\n`);
  return drawn.get(key);
}

/** Every text file the app loads: its path from the root, and what is in it. */
export const files = () => [
  ...Object.entries(families).flatMap(([family, all]) => Object.keys(all).map((name) => [`${out}/${family}/${name}.json`, drawing(family, name)])),
  [index, list()],
  ["apps/mobile/src/theme/sign-files.ts", signs()],
  ["apps/mobile/src/theme/tab-files.ts", tabList()],
];

/** A print as SVG markup, from the app's own file. `paint` turns a cup's tones into its metal. */
export function svg({ edge, sky, art, number }, id, paint = (c) => c, inside = "") {
  let k = 0;
  const draw = (list) =>
    list
      .map((a) => {
        if (Array.isArray(a)) return `<path fill="${paint(a[0])}" d="${a[1]}"${a[2] ? ` opacity="${a[2]}"` : ""}/>`;
        const clip = `${id}-c${k++}`;
        return `<clipPath id="${clip}"><path d="${a.clip}"/></clipPath><g clip-path="url(#${clip})">${draw(a.art)}</g>`;
      })
      .join("");
  if (!sky) return draw(art);
  const stops = sky.stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join("");
  // One cut through the finished picture. Cutting layer by layer leaves a hairline of every color underneath.
  return `<defs><mask id="${id}-e"><path fill="#fff" d="${edge}"/></mask><linearGradient id="${id}-s" x1="0" y1="0" x2="${sky.tilt}" y2="1">${stops}</linearGradient></defs><g mask="url(#${id}-e)"><path fill="url(#${id}-s)" d="${sky.d}"/>${draw(art)}${inside}${number ? draw([number]) : ""}</g>`;
}

/** A drawing as a whole SVG file, `width` pixels wide. A cup needs its metal's colors, an emblem those of a set. */
export function picture(family, name, { width, colors, inside } = {}) {
  const json = JSON.parse(drawing(family, name)),
    [w, h] = json.size;
  const size = width ? ` width="${width}" height="${(width * h) / w}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"${size}>${svg(json, name, colors && ((tone) => colors[tone] ?? tone), inside)}</svg>`;
}

/** The finished picture in a proof's ink. */
async function proof(sharp, drawn, inks) {
  const { data, info } = await drawn.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [dark, light] = inks.map(channels);
  for (let i = 0; i < data.length; i += 4) {
    const share = shareOf([data[i], data[i + 1], data[i + 2]]);
    for (const c of [0, 1, 2]) data[i + c] = Math.round(dark[c] + (light[c] - dark[c]) * share);
  }
  return sharp(data, { raw: info });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // The web app's framework already brings an image library, so this needs no package of its own.
  const sharp = createRequire(createRequire(join(root, "apps/web/package.json")).resolve("next/package.json"))("sharp");
  const size = { drawings: 0, small: 0, medium: 0, proof: 0, tabs: 0 }, quality = { small: 84, medium: 80, proof: 72 };
  for (const family of [...Object.keys(families), "tabs"]) {
    rmSync(join(root, out, family), { recursive: true, force: true });
    mkdirSync(join(root, out, family), { recursive: true });
  }
  for (const [path, content] of files()) writeFileSync(join(root, path), content);
  if (process.argv.includes("--svg")) mkdirSync(join(root, "build/art"), { recursive: true });
  for (const [family, all] of Object.entries(families))
    for (const name of Object.keys(all)) {
      size.drawings += drawing(family, name).length;
      for (const { size: kind, key, file, width, colors } of pictures(family, name)) {
        const drawn = sharp(Buffer.from(picture(family, name, { width, colors })));
        const webp = await (kind === "proof" ? await proof(sharp, drawn, proofInks[key]) : drawn).webp({ quality: quality[kind], smartSubsample: true }).toBuffer();
        writeFileSync(join(root, out, family, `${file}.webp`), webp);
        size[kind] += webp.length;
        if (process.argv.includes("--svg") && kind === "small") writeFileSync(join(root, "build/art", `${family}-${file}.svg`), picture(family, name, { colors }));
      }
    }
  for (const name of tabs)
    for (const on of [false, true])
      for (const scale of [1, 2, 3]) {
        const png = await sharp(Buffer.from(sign(name, { width: TAB * scale, on }))).png({ compressionLevel: 9 }).toBuffer();
        writeFileSync(join(root, out, "tabs", `${name}${on ? "-on" : ""}${scale > 1 ? `@${scale}x` : ""}.png`), png);
        size.tabs += png.length;
      }
  console.log(`Drawings ${Math.round(size.drawings / 1024)} KB, small pictures ${Math.round(size.small / 1024)} KB, medium ones ${Math.round(size.medium / 1024)} KB, proofs ${Math.round(size.proof / 1024)} KB, tab bar ${Math.round(size.tabs / 1024)} KB.`);
}
