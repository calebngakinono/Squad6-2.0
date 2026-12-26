// The whole collection on one page, to look at together:  node design/assets/gallery.mjs  →  build/gallery/index.html
// For us only. The page is written outside the app and the website, and `build/` is not committed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { families, picture, sign, tabs } from "./build.mjs";
import { inks } from "./kit/ink.mjs";
import { sets } from "./prints/emblems.mjs";
import { lakes, lamp } from "./prints/lanterns.mjs";
import { moon, summits } from "./prints/summit.mjs";
import { metals as cupInks, unlit } from "./prints/titles.mjs";
import { daylight } from "./prints/workout.mjs";
// The app's own layout, so the picture here is the one in the app.
import { standOf } from "../../apps/mobile/src/components/cup-stand-line.ts";
import { FEET, HALF, lakeOf } from "../../apps/mobile/src/components/lantern-line.ts";
import { ledgesOf, SKY, summitOf } from "../../apps/mobile/src/components/summit-line.ts";
import { climbOf } from "../../apps/mobile/src/features/challenges/climb-line.ts";
import { lightPath, rangeOf } from "../../apps/mobile/src/features/workout/mountains.ts";
import { groups, prompts, statuses } from "./manifest.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const data = (path, type) => `data:${type};base64,${readFileSync(join(root, path)).toString("base64")}`;
const text = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]).replace(/`([^`]+)`/g, "<code>$1</code>");
const font = (family, weight, file) => `@font-face{font-family:${family};font-weight:${weight};src:url(${data(`apps/web/public/fonts/${file}`, "font/ttf")})}`;

/** The app's face for names, on the sign of an invitation. */
const italic = `data:font/ttf;base64,${readFileSync(createRequire(join(root, "apps/mobile/package.json")).resolve("@expo-google-fonts/barlow-condensed/800ExtraBold_Italic/BarlowCondensed_800ExtraBold_Italic.ttf")).toString("base64")}`;

// Every drawing once, as a symbol. The page then shows it at any size.
const symbols = [];
function add(id, svg) {
  const [, box, inside] = svg.match(/^<svg[^>]*viewBox="([^"]+)"[^>]*>(.*)<\/svg>$/s);
  // Two symbols can hold the same drawing, so their masks and gradients need names of their own.
  // A mountain's feet reach past its box.
  symbols.push(`<symbol id="${id}" viewBox="${box}"${id.startsWith("workout-") ? ' overflow="visible"' : ""}>${inside.replace(/(id="|url\(#)/g, `$1${id}-`)}</symbol>`);
}
/** A part of the squad's lake for every season and hour it is seen in. A lamp that is lit is the same in all of them. */
function inkLantern(name) {
  if (name === "shine" || name === "lantern") add(`lanterns-${name}-lit`, picture("lanterns", name, { colors: { ...lamp, cord: lakes.winter.night.ink.cord } }));
  if (name === "shine") return;
  for (const [season, hours] of Object.entries(lakes))
    for (const [hour, { ink }] of Object.entries(hours))
      if (hour === "night" || ["range", "woods", "water"].includes(name)) add(`lanterns-${name}-${season}-${hour}`, picture("lanterns", name, { colors: ink }));
}
/** A part of the summit, by day and by night. A season's place is only in its own season. */
function inkSummit(name) {
  if (name === "face") return add("summit-face", picture("summit", name, { colors: moon }));
  for (const [season, hours] of Object.entries(summits))
    if (!(name in summits) || name === season) for (const [hour, { ink }] of Object.entries(hours)) add(`summit-${name}-${season}-${hour}`, picture("summit", name, { colors: ink }));
}
for (const [family, all] of Object.entries(families))
  for (const name of Object.keys(all))
    if (family === "emblems") for (const [set, colors] of Object.entries(sets)) add(`emblems-${name}-${set}`, picture(family, name, { colors }));
    else if (family === "cups") for (const metal of [1, 2, 3]) add(`cups-${name}-${metal}`, picture(family, name, { colors: cupInks[metal] }));
    else if (family === "workout") for (const [light, { ink }] of Object.entries(daylight)) add(`workout-${name}-${light}`, picture(family, name, { colors: ink }));
    else if (family === "lanterns") inkLantern(name);
    else if (family === "summit") inkSummit(name);
    else if (family !== "loader") add(`${family}-${name}`, picture(family, name));

// The app's first proof, on dark and on light.
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, share) => `#${channels(a).map((v, i) => Math.round(v + (channels(b)[i] - v) * share).toString(16).padStart(2, "0")).join("")}`;
const light = (hex) => channels(hex).reduce((sum, v, i) => sum + v * [0.299, 0.587, 0.114][i], 0) / 255;
const proofs = ["streak_12", "workouts_250", "squad_workouts_500", "perfect_month"];
for (const name of proofs)
  for (const [theme, low, high] of [["dark", "#192F45", "#AFC1D1"], ["light", mix("#4A443E", "#FFFFFF", 0.35), "#FFFFFF"]])
    add(`proof-${theme}-${name}`, picture("prints", name).replace(/#[0-9A-Fa-f]{6}/g, (hex) => mix(low, high, Math.min(1, Math.max(0, light(hex) - 0.1) * 1.1))));

// A workout's picture, put together like features/workout/sunrise.tsx does it. `up` is the sun: 0 below the ground, 1 all the way up.
const [WIDE, TALL, TOP] = [393, 286, 52];
const k = WIDE / 400, floor = TALL - 32 * k, sunHigh = TOP + 8;
const part = (name, light, y, h) => `<use href="#workout-${name}-${light}" width="${WIDE}" height="${h * k}" y="${y.toFixed(1)}"/>`;
const sky = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0.12" y2="1">${stops.map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`).join("")}</linearGradient>`;
// The skies end under the ground. Two layers that end in the same row of pixels leave a hairline of the one below.
const sunrise = (season, climbs, up) => `<svg viewBox="0 0 ${WIDE} ${TALL}">
<defs>${sky("night", daylight.night.sky)}${sky("day", daylight[season].sky.map(([at, color]) => [(at + 0.5) / 1.5, color]))}</defs>
<path fill="url(#night)" d="M0 0H${WIDE}V${TALL - 12}H0Z"/>${part("stars", "night", 0, 170)}
<g class="morning"${up < 1 ? "" : ' style="opacity:1;transform:none"'}><path fill="url(#day)" d="M0 ${-TALL / 2}H${WIDE}V${TALL - 12}H0Z"/>${part("cloud", season, TOP - 90, 170)}</g>
<circle class="up" cx="${WIDE * 0.8}" cy="${up < 1 ? 0 : sunHigh + 31}" r="31" fill="${daylight[season].sun}"/>${part("hills", "night", floor - 30 * k, 40)}
${rangeOf(climbs, { width: WIDE, floor, tall: floor - TOP - 88 }).map((m) => {
  const one = (light) => `<use href="#workout-mountain_${m.shape + 1}-${light}" width="120" height="100"/>`;
  return `<g transform="translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) scale(${m.scaleX.toFixed(3)} ${m.scaleY.toFixed(3)})">${one("night")}<clipPath id="lit${m.index}"><path data-lit="${m.index}" d="${m.light ? lightPath(m.light) : ""}"/></clipPath><g clip-path="url(#lit${m.index})">${one(season)}</g></g>`;
}).join("")}${part("ground", "night", TALL - 70 * k, 70)}</svg>`;
const session = [4, 4, 3, 3, 3, 3];
for (const season of ["winter", "spring", "summer", "fall"]) add(`range-${season}`, sunrise(season, session.map((sets) => ({ sets, done: sets })), 1));

// A squad's lake, put together like components/lantern-lake.tsx does it. `lit` is how many have trained, `members` how many there
// are, and `next` what hangs on the first open place: a hook, the sign of an invitation, or the lantern of somebody who has asked.
const [LAKE, LOW, CORD] = [402, 268, 62];
const lakeAt = lakeOf(6, { width: LAKE, header: CORD });
const HANGS = { lantern: [36, 48], hook: [16, 20], sign: [48, 48] };
const lake = (season, { lit = 0, members = 6, morning = false, next = "hook" } = {}) => {
  const { k, shore, bank, cord, lamps, sun } = lakeAt, { night, dawn } = lakes[season];
  const piece = (name, x, y, [w, h], more = "") => `<use href="#lanterns-${name}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}"${more}/>`;
  const land = (hour, ink) =>
    `${piece(`range-${season}-${hour}`, 0, shore - FEET.range * k, [400, 130])}<path fill="${ink.water}" d="M0 ${shore}H${LAKE}V${LOW - 8}H0Z"/>${piece(`woods-${season}-${hour}`, 0, shore - FEET.woods * k, [400, 28])}${piece(`water-${season}-${hour}`, 0, shore, [400, 50])}`;
  return `<svg viewBox="0 0 ${LAKE} ${LOW}">
<defs>${sky("evening", night.sky)}${sky("sunrise", dawn.sky)}</defs>
<path fill="url(#evening)" d="M0 0H${LAKE}V${shore + 2}H0Z"/>${piece(`stars-${season}-night`, 0, CORD - 48, [400, 180])}${land("night", night.ink)}
<g class="dawn"${morning ? ' style="opacity:1"' : ""}><path fill="url(#sunrise)" d="M0 0H${LAKE}V${shore + 2}H0Z"/><circle class="disc" cx="${sun.x}" cy="${sun.y}" r="${sun.r.toFixed(1)}" fill="${dawn.sun}"${morning ? ' style="transform:none"' : ""}/>${land("dawn", dawn.ink)}</g>
<path d="${cord}" fill="none" stroke="${night.ink.cord}" stroke-width="1.5"/>
${lamps.map(({ x, y }, i) => {
  const hangs = i < members ? "lantern" : i === members ? next : "hook";
  const word = `<text class="you" x="${x.toFixed(1)}" y="${(y + 41.4 * k).toFixed(1)}" transform="rotate(-2.8 ${x.toFixed(1)} ${(y + 36 * k).toFixed(1)})">You?</text>`;
  return piece(`${hangs}-${season}-night`, x - HALF[hangs] * k, y, HANGS[hangs]) + (hangs === "sign" ? word : "");
}).join("")}
${lamps.slice(0, members).map(({ x, y }, i) => `<g data-lamp="${i}"${i < lit ? ' class="on"' : ""}>${piece("shine-lit", x - HALF.shine * k, shore, [64, 46])}${piece("lantern-lit", x - HALF.lantern * k, y, [36, 48])}</g>`).join("")}
${piece(`bank-${season}-night`, 0, bank - FEET.bank * k, [400, 96])}<path fill="#071421" d="M0 ${LOW - 9}H${LAKE}V${LOW}H0Z"/></svg>`;
};
for (const season of ["winter", "spring", "summer", "fall"]) {
  add(`lake-${season}-night`, lake(season, { lit: 4 }));
  add(`lake-${season}-dawn`, lake(season, { lit: 6, morning: true }));
}
add("lake-open", lake("winter", { lit: 1, members: 3 }));
add("lake-invited", lake("winter", { lit: 4, members: 4, next: "sign" }));
add("lake-asked", lake("winter", { lit: 4, members: 4, next: "lantern" }));

// The top three, put together like components/summit.tsx does it. `ranks` are the places of whoever stands there, in order.
const [PEAK, OVER, UNDER] = [402, 64, 44];
const peakAt = summitOf(PEAK), DEEP = 52 * peakAt.k, PEAKS = peakAt.base + OVER + UNDER;
const standing = ["lighthouse", "fire", "geese"], metalInk = { 1: "#F5CD77", 2: "#D5DEE8", 3: "#E9A97F" };
const peak = (season, light, ranks = [1, 2, 3]) => {
  const hour = light === "sun" ? "day" : "night", { sky: stops, sun } = summits[season][hour], { k, base, sun: disc, edge } = peakAt;
  const piece = (name, x, y, [w, h]) => `<use href="#summit-${name}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}"/>`;
  const ledges = ledgesOf(ranks.map((rank, i) => ({ rank, emblem: standing[i] }))), wide = (PEAK - 2 * edge) / 3;
  const rock = (side) => `<g class="ledge ${side}">${(({ x, y }) => piece(`${side}-${season}-${hour}`, x, y, [140, 130]))(peakAt.rock(side, ledges.find((l) => l.side === side).place))}</g>`;
  return `<svg viewBox="0 ${-OVER} ${PEAK} ${PEAKS}">
<defs>${sky("over", stops)}<clipPath id="land"><path d="M0 ${-OVER}H${PEAK}V${base}H0Z"/></clipPath></defs>
<path fill="url(#over)" d="M0 ${-SKY}H${PEAK}V${base}H0Z"/>
${light === "sun" ? "" : piece(`stars-${season}-night`, 0, 0, [400, 100])}${light === "moon" ? "" : piece(`streaks-${season}-${hour}`, 0, 0, [400, 214])}
<g clip-path="url(#land)">${light === "stars" ? "" : `<g class="glow"><circle cx="${disc.x}" cy="${disc.y.toFixed(1)}" r="${disc.r.toFixed(1)}" fill="${light === "sun" ? sun : moon.disc}"/>${light === "moon" ? `<use href="#summit-face" x="${(disc.x - disc.r).toFixed(1)}" y="${(disc.y - disc.r).toFixed(1)}" width="${(2 * disc.r).toFixed(1)}" height="${(2 * disc.r).toFixed(1)}"/>` : ""}</g>`}${piece(`${season}-${season}-${hour}`, 0, 0, [400, 214])}${["middle", "right", "left"].map(rock).join("")}</g>
<path fill="#071421" d="M0 ${base - 1}H${PEAK}V${base + UNDER}H0Z"/>
${ledges.map(({ side, place, row }, i) => {
  const { size, top } = peakAt.mark(place), x = edge + wide * (i + 0.5), wideMark = size * 0.9;
  return `<g class="ledge ${side}">${row ? `<use class="mark" href="#emblems-${row.emblem}-${{ lighthouse: "ember", fire: "mint", geese: "dusk" }[row.emblem]}" x="${(x - wideMark / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${wideMark.toFixed(1)}" height="${size}"/>` : ""}<text class="place" x="${x.toFixed(1)}" y="${(top + size + (place === 1 ? 39 : 33)).toFixed(1)}" font-size="${place === 1 ? 44 : 36}" fill="${row ? metalInk[place] : "#AFC1D1"}">${place}</text></g>`;
}).join("")}</svg>`;
};
for (const season of ["winter", "spring", "summer", "fall"]) for (const light of ["sun", "moon"]) add(`peak-${season}-${light}`, peak(season, light));
add("peak-always", peak("winter", "stars"));
add("peak-equal", peak("fall", "moon", [1, 1, 3]));
add("peak-open", peak("spring", "sun", []));

// The mountains of a week, put together like features/challenges/climb.tsx does it: one for every level, in its metal, with the
// light as far down as `shares` say.
const CLIMB = 252, climbAt = climbOf(3, { width: LAKE, header: CORD }), LEVELS = ["Bronze", "Silver", "Gold"];
const struck = ({ glint, top, mid, deep, line }) => ({ lit: glint, gold: top, half: mid, rock: line, shade: deep, ice: mid, deep: line });
climbAt.peaks.forEach(({ shape }, i) => {
  add(`workout-mountain_${shape}-${LEVELS[i]}`, picture("workout", `mountain_${shape}`, { colors: struck(cupInks[3 - i]) }));
  for (const [season, { night }] of Object.entries(lakes)) add(`workout-mountain_${shape}-${season}-week`, picture("workout", `mountain_${shape}`, { colors: night.ink }));
});
const climb = (season, shares) => {
  const { k, floor, peaks } = climbAt;
  const mountains = peaks.map(({ shape, x, y, scaleX, scaleY }, i) => {
    const one = (ink) => `<use href="#workout-mountain_${shape}-${ink}" width="120" height="100"/>`;
    return `<g class="level l${i}"><g transform="translate(${x} ${y}) scale(${scaleX.toFixed(3)} ${scaleY.toFixed(3)})">${one(`${season}-week`)}<clipPath id="far${i}"><path data-far="${i}" d="${shares[i] ? lightPath(shares[i]) : ""}"/></clipPath><g clip-path="url(#far${i})">${one(LEVELS[i])}</g></g></g>`;
  });
  return `<svg viewBox="0 0 ${LAKE} ${CLIMB}">
<defs>${sky("dark", lakes[season].night.sky)}</defs>
<path fill="url(#dark)" d="M0 0H${LAKE}V${floor + 2}H0Z"/><use href="#lanterns-stars-${season}-night" y="${CORD - 48}" width="${LAKE}" height="${180 * k}"/>${mountains.reverse().join("")}
<use href="#workout-ground-night" y="${(floor - 38 * k).toFixed(1)}" width="${LAKE}" height="${70 * k}"/><path fill="#071421" d="M0 ${floor + 30}H${LAKE}V${CLIMB}H0Z"/>
${LEVELS.map((name, i) => `<text class="foot" x="${(LAKE * (i + 0.5)) / 3}" y="${floor + 24}">${name}</text>`).join("")}</svg>`;
};
const weeks = { start: [0, 0, 0], under: [2 / 3, 2 / 5, 0.17], bronze: [1, 4 / 5, 0.45], done: [1, 1, 1] };
for (const season of ["winter", "spring", "summer", "fall"]) for (const [week, shares] of Object.entries(weeks)) if (season === "winter" || week === "bronze") add(`climb-${season}-${week}`, climb(season, shares));

// A champion's cup in front of its season, put together like components/cup-stand.tsx does it. Nobody has won an unlit one yet.
const [STAND, WORDS] = [402, 40], suns = { winter: 0.688, spring: 0.717, summer: 0.725, fall: 0.733 };
for (const name of Object.keys(families.cups)) add(`cups-${name}-unlit`, picture("cups", name, { colors: unlit }));
const stand = (season, cup, won) => {
  const { k, tall, land, rock, cup: at } = standOf(STAND, suns[season]), foot = tall + 24;
  const file = groups.find((g) => g.title === "Seasonal landscapes").items.find((i) => i.name.toLowerCase() === season).file;
  const metal = (ink) => `<use href="#cups-${cup}-${ink}" width="${at.width}" height="${at.height}"/>`;
  return `<svg viewBox="0 ${-WORDS} ${STAND} ${foot + WORDS}">
<defs>${`<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071421"/><stop offset=".42" stop-color="#071421" stop-opacity=".7"/><stop offset="1" stop-color="#071421" stop-opacity="0"/></linearGradient>`}<clipPath id="light"><path class="edge" d="M-140 -140H340V400H-140Z"/></clipPath></defs>
<image href="${data(file, "image/webp")}" x="${land.left}" y="${land.top}" width="${land.width}" height="${land.height}"/><path fill="url(#dusk)" d="M0 ${land.top}H${STAND}V${50 * k}H0Z"/>
<use href="#summit-stand-${season}-day" y="${rock.top}" width="${STAND}" height="${rock.height}"/><path fill="#071421" d="M0 ${tall - 1}H${STAND}V${foot}H0Z"/>
<g transform="translate(${at.left + at.width} ${at.top}) scale(-1 1)">${metal("unlit")}${won ? `<g clip-path="url(#light)">${metal(1)}</g>` : ""}</g></svg>`;
};
const holders = { winter: "city-squad", spring: "city", summer: "national", fall: "national-squad" };
for (const [season, cup] of Object.entries(holders)) add(`stand-${season}`, stand(season, cup, true));
add("stand-open", stand("winter", "city-squad", false));

const shapes = { stand: [STAND, Math.round((244 * STAND) / 400) + 24 + WORDS], climb: [LAKE, CLIMB], range: [WIDE, TALL], lake: [LAKE, LOW], peak: [PEAK, PEAKS], medals: [1200, 1200], emblems: [1200, 1334], scenes: [2000, 1200] };
const shape = (id) => shapes[id.split("-")[0]] ?? [1200, 1500];
const use = (...ids) => `<svg viewBox="0 0 ${shape(ids[0]).join(" ")}" aria-hidden="true">${ids.map((id) => `<use href="#${id}"/>`).join("")}</svg>`;
const item = (i, ids, note = "") =>
  `<li><button type="button" data-art="${ids.join(" ")}" data-shape="${shape(ids[0]).join(" ")}" data-name="${text(i.name)}" data-text="${text(i.description)}" data-note="${text(note)}">${use(...ids)}</button><h3>${text(i.name)}</h3><p>${text(i.description)}</p></li>`;
const wall = (g) => `<ul class="wall">${g.items.map((i) => item(i, [i.art.replace(":", "-")], i.art.replace(":", "/"))).join("")}</ul>`;
const section = (id, title, words, body) => `<section id="${id}"><h2>${text(title)}</h2><p class="lead">${text(words)}</p>${body}</section>`;
const group = (title) => groups.find((g) => g.title === title);

const seasons = ["winter", "spring", "summer", "fall"], metals = ["Gold", "Silver", "Bronze"], cups = Object.keys(families.cups);
const title = (cup, season, metal) => ({
  name: `${cup.startsWith("city") ? "City" : "National"} ${["champion", "second place", "third place"][metal - 1]}${cup.endsWith("squad") ? ", squad" : ""}`,
  description: `${metals[metal - 1]}, won in ${season}.`,
});
const ready = (family, name, [w, h] = [44, 55]) => `<img src="${data(`apps/mobile/assets/art/${family}/${name}.webp`, "image/webp")}" alt="" width="${w}" height="${h}">`;
const lists = ["dark", "light"]
  .map((theme) => `<div class="list ${theme}">${["workouts_1", "workouts_25", "workouts_100", "workouts_1000", "streak_4", "streak_52", "squad_workouts_100", "athlete_of_the_month", "unbroken_squad", "founding_athlete"].map((n) => {
    const i = groups.flatMap((g) => g.items).find((x) => x.art === `prints:${n}`);
    return `<div>${ready("prints", n)}<span>${text(i.name)}</span></div>`;
  }).join("")}${seasons.map((s, i) => `<div><span class="stack">${ready("places", s)}${ready("cups", `${cups[i]}-${(i % 3) + 1}`)}</span><span>${title(cups[i], s, (i % 3) + 1).name}</span></div>`).join("")}</div>`)
  .join("");
const SHELF = [124, 155];
const shelf = `<div class="shelf dark" tabindex="0" role="region" aria-label="A shelf of prints">${seasons
  .slice(2)
  .map((s, i) => `<span class="stack">${ready("places", `${s}-medium`, SHELF)}${ready("cups", `${cups[i]}-${i + 1}-medium`, SHELF)}</span>`)
  .join("")}${["squad_of_the_month", "unbroken_squad", "streak_26", "squad_workouts_100", "workouts_250", "founding_athlete"].map((n) => ready("prints", `${n}-medium`, SHELF)).join("")}</div>`;
// The signs: large, and as they look in the app, on dark and on light.
const plain = (name, on) => sign(name, { on, color: "currentColor" }).replace("<svg ", '<svg aria-hidden="true" ');
const signs = groups
  .filter((g) => g.title.startsWith("Signs: "))
  .map((g) => `<h3 class="row">${text(g.title.slice(7).replace(/^./, (c) => c.toUpperCase()))}</h3><ul class="signs">${g.items.map((i) => `<li>${plain(i.sign)}<div><span class="dark">${plain(i.sign, tabs.includes(i.sign))}</span><span class="light">${plain(i.sign)}</span></div><h3>${text(i.name)}</h3><p>${text(i.description)}</p></li>`).join("")}</ul>`)
  .join("");
// The loader moves as in the app (components/loading.tsx): the sun is up for one half turn, and rests where it hangs
// between the summits when less motion is wanted.
const sunAt = (t) => `translate(${(11 + 50 * t).toFixed(2)}px,${(40 - 29 * Math.sin(Math.PI * t)).toFixed(2)}px)`;
const loaders = Object.entries({ dark: { lit: "#AFC1D1", shade: "#2B4A68" }, light: { lit: "#D9D2C8", shade: "#6E665D" } })
  .map(([theme, colors]) => `<div class="${theme}">${picture("loader", "ridge", { colors }).replace(/^(<svg[^>]*?)( width="[^"]*")?( height="[^"]*")?(>)/, `$1 aria-hidden="true"$4<clipPath id="shore-${theme}"><path d="M0 0H72V34H0Z"/></clipPath><g transform="scale(10)" clip-path="url(#shore-${theme})"><circle class="sun" r="7.5" fill="#FF8250"/></g>`)}<p>Loading standings</p></div>`)
  .join("");
// One to try: log its sets, let the sun come up, change the season.
const ids = (season) => (svg) => svg.replace(/(id="|url\(#)/g, `$1live-${season}-`);
const live = `<div class="live" data-floor="${floor.toFixed(1)}" data-high="${sunHigh}" data-sets='${JSON.stringify(session.flatMap((sets, i) => Array.from({ length: sets }, (_, n) => [i, lightPath((n + 1) / sets)])))}'>
${seasons.map((s, i) => `<div data-season="${s}"${i ? " hidden" : ""}>${ids(s)(sunrise(s, session.map((sets, n) => ({ sets, done: n ? 0 : 1 })), 0))}</div>`).join("")}
<p><button type="button" data-log>Log a set</button> <button type="button" data-finish>Finish</button> <output>1 of ${session.reduce((a, b) => a + b)} sets</output></p>
<label>Rest <input type="range" min="0" max="100" value="45"></label>
<p role="group" aria-label="Season">${seasons.map((s, i) => `<button type="button" data-to="${s}" aria-pressed="${!i}">${s[0].toUpperCase()}${s.slice(1)}</button>`).join(" ")}</p></div>`;
// And one squad to light: somebody trains, and when all six have, the sun rises.
const squadLive = `<div class="squad-live">
${seasons.map((s, i) => `<div data-season="${s}"${i ? " hidden" : ""}>${ids(s)(lake(s)).replace(/live-/g, "squad-")}</div>`).join("")}
<p><button type="button" data-train>Somebody trains</button> <output>0 of 6 trained today</output></p>
<p role="group" aria-label="Season">${seasons.map((s, i) => `<button type="button" data-to="${s}" aria-pressed="${!i}">${s[0].toUpperCase()}${s.slice(1)}</button>`).join(" ")}</p></div>`;
// How the top three come up when the tab opens: the ledges, whoever stands there, and the light behind them.
const lights = { sun: "Season", moon: "Month", stars: "All time" };
const peakLive = `<div class="peak-live">
${seasons.flatMap((s, i) => Object.keys(lights).map((l, j) => `<div data-peak="${s} ${l}"${i || j ? " hidden" : ""}>${peak(s, l).replace(/(id="|url\(#)/g, `$1up-${s}-${l}-`)}</div>`)).join("")}
<p><button type="button" data-again>Once more</button></p>
<p role="group" aria-label="Period">${Object.entries(lights).map(([l, name], i) => `<button type="button" data-light="${l}" aria-pressed="${!i}">${name}</button>`).join(" ")}</p>
<p role="group" aria-label="Season">${seasons.map((s, i) => `<button type="button" data-to="${s}" aria-pressed="${!i}">${s[0].toUpperCase()}${s.slice(1)}</button>`).join(" ")}</p></div>`;
// A season ends, and the light comes over the cup.
const standLive = `<div class="stand-live won"><div>${stand("winter", "city-squad", true).replace(/(id="|url\(#)/g, "$1won-")}</div>
<p><button type="button" data-win>Before it is won</button></p></div>`;
// A week to climb: workouts light the first two mountains and running the third.
const climbLive = `<div class="climb-live" data-ways='${JSON.stringify({ workouts: Array.from({ length: 6 }, (_, n) => [3, 5].map((of) => (n ? lightPath(Math.min(1, n / of)) : ""))), km: Array.from({ length: 6 }, (_, n) => (n ? lightPath(n / 5) : "")) })}'>
${seasons.map((s, i) => `<div data-season="${s}"${i ? " hidden" : ""}>${climb(s, [0, 0, 0]).replace(/(id="|url\(#)/g, `$1week-${s}-`)}</div>`).join("")}
<p><button type="button" data-train>Work out</button> <button type="button" data-run>Run 5 km</button> <button type="button" data-monday>New week</button> <output>0 workouts, 0 km</output></p>
<p role="group" aria-label="Season">${seasons.map((s, i) => `<button type="button" data-to="${s}" aria-pressed="${!i}">${s[0].toUpperCase()}${s.slice(1)}</button>`).join(" ")}</p></div>`;
const all = groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g, status: i.status ?? g.status })));
const count = (status) => all.filter((i) => i.status === status).length;
const landscapes = group("Seasonal landscapes").items;
const badges = groups.filter((g) => g.title.startsWith("Achievement badges"));

const sections = [
  ["workouts", "Workouts", section("workouts", badges[0].title.split(": ")[1].replace(/^./, (c) => c.toUpperCase()), badges[0].purpose, wall(badges[0]))],
  ["weeks", "Weeks in a row", section("weeks", "Weeks in a row", badges[1].purpose, wall(badges[1]))],
  ["squad", "The squad", section("squad", "The squad", badges[2].purpose, wall(badges[2]))],
  ["months", "Monthly awards", section("months", "Monthly awards and Founding Athlete", `${group("Monthly awards").purpose} Founding Athlete is the only print in the app's own mint.`, wall({ items: [...group("Monthly awards").items, ...badges[3].items] }))],
  ["titles", "Titles", section("titles", "Championship titles", "A cup stands in the season it was won in. Four places, four cups and three metals make 48 titles.", seasons.map((s) => `<h3 class="row">${s[0].toUpperCase()}${s.slice(1)}</h3><ul class="titles">${cups.flatMap((c) => [1, 2, 3].map((m) => item(title(c, s, m), [`places-${s}`, `cups-${c}-${m}`], `cups/${c}`))).join("")}</ul>`).join(""))],
  ["emblems", "Squad emblems", section("emblems", "Squad emblems", group("Squad emblems").purpose, Object.keys(sets).map((set) => `<ul class="shields" aria-label="${set}">${group("Squad emblems").items.map((i) => item(i, [`${i.art.replace(":", "-")}-${set}`], `${i.art.replace(":", "/")}, ${set}`)).join("")}</ul>`).join(""))],
  ["empty", "Empty pages", section("empty", "Empty pages", group("Empty states").purpose, `<ul class="wide">${group("Empty states").items.map((i) => item(i, [i.art.replace(":", "-")], i.art.replace(":", "/"))).join("")}</ul>`)],
  ["workout", "A workout", section("workout", "The workout's mountains", group("The workout's mountains").purpose, `${live}<ul class="wide">${seasons.map((s) => item({ name: `Done in ${s}`, description: "Six exercises, every set logged." }, [`range-${s}`], "features/workout/sunrise.tsx")).join("")}</ul>`)],
  ["lanterns", "A squad", section("lanterns", "The squad's lanterns", group("The squad's lanterns").purpose, `${squadLive}<ul class="wide">${seasons.flatMap((s) => [item({ name: `${s[0].toUpperCase()}${s.slice(1)} night`, description: "Four of six have trained." }, [`lake-${s}-night`], "components/lantern-lake.tsx"), item({ name: `${s[0].toUpperCase()}${s.slice(1)} morning`, description: "Everybody has trained." }, [`lake-${s}-dawn`], "components/lantern-lake.tsx")]).join("")}${item({ name: "Open places", description: "Three athletes and three empty hooks." }, ["lake-open"], "components/lantern-lake.tsx")}${item({ name: "An invitation", description: "The sign on the first empty hook is about whoever holds the code." }, ["lake-invited"], "app/join.tsx, features/squads/invite-poster.tsx")}${item({ name: "Asked to join", description: "Your own lantern hangs there, unlit, until the captain says yes and you train." }, ["lake-asked"], "app/join.tsx")}</ul>`)],
  ["summit", "The top three", section("summit", "The summit", group("The summit").purpose, `${peakLive}<ul class="wide">${seasons.flatMap((s) => ["sun", "moon"].map((l) => item({ name: `${s[0].toUpperCase()}${s.slice(1)}, a ${l === "sun" ? "season" : "month"}`, description: l === "sun" ? "The sun stands behind first place." : "The moon does, and the same land lies in its light." }, [`peak-${s}-${l}`], "components/summit.tsx"))).join("")}${item({ name: "All time", description: "Always night, under the Milky Way." }, ["peak-always"], "components/summit.tsx")}${item({ name: "Equal places", description: "Two squads with the same points stand equally high." }, ["peak-equal"], "components/summit.tsx")}${item({ name: "Open places", description: "Nobody is ranked yet, or the board is still being read." }, ["peak-open"], "components/summit.tsx")}</ul>`)],
  ["stand", "A champion", section("stand", "The champion's cup", group("The champion's cup").purpose, `${standLive}<ul class="wide">${[
    ["spring", "Spring", "The best athlete of a city."],
    ["summer", "Summer", "The best athlete of a country."],
    ["fall", "Fall", "The best squad of a country."],
    ["open", "Still to be won", "Nobody has won here yet, so there is no sun on the cup."],
  ].map(([id, name, description]) => item({ name, description }, [`stand-${id}`], "components/cup-stand.tsx")).join("")}</ul>`)],
  ["climb", "A week", section("climb", "The week's climb", group("The week's climb").purpose, `${climbLive}<ul class="wide">${[
    ["winter-start", "Monday", "Nothing counted yet."],
    ["winter-under", "Under way", "Two workouts and a short run."],
    ["winter-bronze", "Bronze reached", "One more workout to Silver."],
    ["winter-done", "All three", "Nothing is left in the dark."],
    ...seasons.slice(1).map((s) => [`${s}-bronze`, `${s[0].toUpperCase()}${s.slice(1)}`, "The same week in another season's night."]),
  ].map(([id, name, description]) => item({ name, description }, [`climb-${id}`], "features/challenges/climb.tsx")).join("")}</ul>`)],
  ["loading", "Loading", section("loading", "Loading", `${group("Loading").purpose} It rests between the two summits when the phone asks for less motion.`, `<div class="proofs loaders">${loaders}</div>`)],
  ["medals", "Medals", section("medals", "Medals", group("Rank insignias: medals").purpose, wall(group("Rank insignias: medals")))],
  ["signs", "Signs", section("signs", "Signs", "What is ours has its own sign: one line weight, and solid discs only for a head or the sun. What every phone has, like close or share, keeps the phone's own symbol.", signs)],
  ["sizes", "Shelf and lists", section("sizes", "On a shelf and in a list", "The ready-made pictures, exactly as large as in the app: on the shelf of a trophy cabinet, and in a list.", `${shelf}<div class="lists">${lists}</div>`)],
  ["proofs", "Not earned yet", section("proofs", "Not earned yet", "A first proof: the same print in one ink. After the workout that earns it, its colors are rolled on from the ground up.", `<p class="earn"><button type="button" data-earn aria-pressed="false">Earn them</button></p><div class="proofs">${["dark", "light"].map((t) => `<div class="${t}">${proofs.map((n) => `<span>${use(`proof-${t}-${n}`)}${use(`prints-${n}`)}</span>`).join("")}</div>`).join("")}</div>`)],
  ["seasons", "Seasons", section("seasons", "Seasonal landscapes", group("Seasonal landscapes").purpose, `<ul class="wide">${landscapes.map((i) => `<li><img src="${data(i.file, "image/webp")}" alt="${text(i.description)}"><h3>${text(i.name)}</h3><p>${text(i.description)}</p></li>`).join("")}</ul>`)],
  ["inks", "Inks", section("inks", "Inks", "Mountains come in five sets of ink, from first light to the last. Faces toward the sun take the warm end.", `<div class="inks">${Object.entries(inks).map(([name, set]) => `<div><div>${[...new Set(Object.values(set))].map((c) => `<i style="background:${c}"></i>`).join("")}</div><h3>${name[0].toUpperCase()}${name.slice(1)}</h3></div>`).join("")}</div>`)],
  ["missing", "Still missing", section("missing", "Still missing", "What the manifest lists but nobody has drawn yet. Prompts are ready for the pictures that code can't draw well enough.", `<dl>${["generate", "next", "replace"].map((s) => `<div><dt>${text(statuses[s])}</dt>${all.filter((i) => i.status === s).map((i) => `<dd><h3>${text(i.name)}</h3><p>${text(i.description)}</p>${i.prompt ? `<details><summary>Prompt</summary><button type="button" class="copy">Copy</button><pre>${text(prompts[i.prompt])}</pre></details>` : ""}</dd>`).join("")}</div>`).join("")}</dl>`)],
];

const css = `
:root{color-scheme:dark}
*{box-sizing:border-box;min-width:0;margin:0}
html{scroll-behavior:smooth;scroll-padding-top:64px}
body{background:#071421;color:#E8EFF5;font:16px/1.5 Figtree,system-ui,sans-serif;overflow-x:clip}
h1,h2{font-family:"Barlow Condensed",Impact,sans-serif;font-weight:700;line-height:1.05;text-wrap:balance}
h1{font-size:clamp(40px,6vw,60px)}h2{font-size:clamp(32px,4vw,40px)}h3{font-size:16px;line-height:1.35;font-weight:600}
p{color:#CAD7E3;text-wrap:pretty}code{font:0.9em ui-monospace,Menlo,monospace;overflow-wrap:anywhere}
ul,dl{list-style:none;padding:0}button{font:inherit;color:inherit;cursor:pointer}
:focus-visible{outline:3px solid #3BE9C9;outline-offset:3px;border-radius:6px}
header{min-height:min(62vh,560px);display:grid;align-items:end;background:linear-gradient(#07142100 55%,#071421),var(--print) center/cover}
@media(max-width:700px){header{background:linear-gradient(#07142100 15%,#071421e0 48%,#071421),var(--print) 68% 0/auto 88%}}
header>div,section,nav>div{width:min(1240px,100% - 40px);margin-inline:auto}
header>div{padding-block:120px 40px}header p{max-width:44ch;margin-top:12px}
header ul{display:flex;flex-wrap:wrap;gap:8px 32px;margin-top:24px}header b{font:700 32px/1 "Barlow Condensed",Impact,sans-serif;margin-right:8px}
nav{position:sticky;top:0;z-index:1;background:#071421}
nav>div{display:flex;gap:24px;overflow-x:auto;scrollbar-width:none}
nav a{flex:none;color:#CAD7E3;text-decoration:none;font-weight:600;font-size:15px;padding:16px 0}nav a:hover{color:#fff}
section{padding-block:56px 24px}.lead{max-width:62ch;margin-top:8px}
.wall,.titles,.wide,.inks,dl{display:grid;gap:32px 20px;margin-top:28px;grid-template-columns:repeat(auto-fill,minmax(min(168px,44%),1fr))}
.wall svg,.titles svg{display:block;width:100%}.wall p,.titles p{font-size:14px;margin-top:2px}li>h3{margin-top:12px}
li>button{display:block;width:100%;padding:0;border:0;background:none;transition:transform .2s cubic-bezier(.2,.7,.2,1)}li>button:hover{transform:translateY(-4px)}
.row{margin-top:32px;font-size:18px}.titles{grid-template-columns:repeat(auto-fill,minmax(min(92px,29%),1fr));gap:20px 12px;margin-top:12px}.titles h3{font-size:14px;margin-top:8px}.titles p{display:none}
.shields{display:grid;gap:12px;margin-top:16px;grid-template-columns:repeat(12,1fr)}.shields h3,.shields p{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.shields svg{display:block;width:100%}
@media(max-width:700px){.shields{grid-template-columns:repeat(6,1fr)}}
.signs{display:grid;gap:28px 20px;margin-top:16px;grid-template-columns:repeat(auto-fill,minmax(min(168px,44%),1fr))}.signs li>svg{display:block;width:88px;height:88px}.signs p{font-size:14px;margin-top:2px}
.signs div{display:flex;gap:8px;margin-top:12px}.signs span{display:grid;place-items:center;width:44px;height:44px;border-radius:12px}.signs span svg{width:28px;height:28px}.signs .dark{color:#42ECCB}
.shelf{display:flex;gap:12px;margin-top:28px;padding:20px;overflow-x:auto;border-radius:16px}.shelf img{display:block;flex:none}.shelf .stack{flex:none;width:124px;height:155px}
.lists,.proofs{display:grid;gap:20px;margin-top:28px;grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr))}
.dark{background:#112236}.light{background:#fff;color:#28221D}.list,.proofs>div{border-radius:16px;padding:8px 16px}
.list>div{display:flex;align-items:center;gap:16px;padding-block:10px}.stack{position:relative;width:44px;height:55px}.stack img{position:absolute;inset:0}
.proofs>div{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding:16px}
.earn{margin-top:16px}.earn button{min-height:44px;padding:0 20px;border:0;border-radius:22px;background:#192F45;font-weight:600}
.proofs span{position:relative}.proofs span svg{display:block}.proofs span svg+svg{position:absolute;inset:0;clip-path:inset(100% 0 0 0)}.earned span svg+svg{clip-path:inset(0);transition:clip-path 1.1s cubic-bezier(.65,0,.35,1)}${[2, 3, 4].map((n) => `.earned span:nth-child(${n}) svg+svg{transition-delay:${(n - 1) * 0.42}s}`).join("")}
.wide{grid-template-columns:repeat(auto-fill,minmax(min(420px,100%),1fr))}.wide img{display:block;width:100%;border-radius:6px}.wide button svg{display:block;width:100%}.you{font:18px Sign,sans-serif;text-transform:uppercase;text-anchor:middle;fill:#042620}
.loaders>div{display:grid;grid-template-columns:none;place-items:center;gap:12px;padding:56px 16px 48px}.loaders svg{width:144px;height:88px}.loaders p{font-size:15px}.loaders .light p{color:#4A443E}
.sun{transform:${sunAt(0.38)}}@media(prefers-reduced-motion:no-preference){.sun{animation:sun 2.6s linear infinite}.away .sun{animation-play-state:paused}}@keyframes sun{${Array.from({ length: 27 }, (_, i) => `${((i / 26) * 100).toFixed(2)}%{transform:${sunAt(i / 26)}}`).join("")}}
[data-lamp],.dawn{opacity:0;transition:opacity .65s}.on,.all .dawn{opacity:1}.disc{transform:translateY(64px)}.all .dawn{transition-duration:1s}.all .disc{transform:none;transition:transform 1.6s cubic-bezier(.2,.7,.2,1)}
.live,.squad-live,.peak-live,.climb-live,.stand-live{max-width:786px;margin-top:28px}.live div,.squad-live div,.peak-live div,.climb-live div,.stand-live div{overflow:hidden;border-radius:6px 6px 0 0}.live svg,.squad-live svg,.peak-live svg,.climb-live svg,.stand-live svg{display:block;width:100%;margin-bottom:-1px}.live .up{transform:translateY(var(--sun))}.live .morning{opacity:var(--light);transform:translateY(var(--sky))}
.place{font-family:Sign,sans-serif;text-anchor:middle}.foot{font:600 15px Figtree,sans-serif;text-anchor:middle;fill:#E8EFF5}
.stand-live .edge{transform-origin:100px 128px;transform:rotate(32deg) translateX(-322px)}.stand-live.won .edge{transform:rotate(32deg) translateX(-77px);transition:transform 1.8s linear .2s}
.peak-live .ledge{animation:ledge .46s cubic-bezier(.25,.46,.45,.94) backwards}.peak-live .mark{animation:mark .32s ease-out .3s backwards}.peak-live .glow{animation:glow 1.1s ease-out .78s backwards}
.peak-live .left,.peak-live .left .mark{animation-delay:.16s}.peak-live .middle{animation-delay:.32s}.peak-live .left .mark{animation-delay:.46s}.peak-live .middle .mark{animation-delay:.62s}
@keyframes ledge{from{transform:translateY(${DEEP}px)}}@keyframes mark{from{opacity:0;transform:translateY(16px)}}@keyframes glow{from{transform:translateY(${Math.round(peakAt.base - peakAt.sun.y + peakAt.sun.r)}px)}}
.live p,.live label,.squad-live p,.peak-live p,.climb-live p,.stand-live p{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px}.live input{flex:1;height:44px;accent-color:#3BE9C9}.live button,.squad-live button,.peak-live button,.climb-live button,.stand-live button{min-height:44px;padding:0 20px;border:0;border-radius:22px;background:#192F45;font-weight:600}.live button[aria-pressed=true],.squad-live button[aria-pressed=true],.peak-live button[aria-pressed=true],.climb-live button[aria-pressed=true]{background:#3BE9C9;color:#071421}.live output,.squad-live output,.climb-live output{margin-left:8px;color:#CAD7E3}
.inks{grid-template-columns:repeat(auto-fill,minmax(min(200px,100%),1fr))}.inks div div{display:flex;height:72px;border-radius:6px;overflow:hidden}.inks i{flex:1}.inks h3{margin-top:8px}
dl{grid-template-columns:repeat(auto-fit,minmax(min(320px,100%),1fr));gap:40px}dt{font:700 24px/1.2 "Barlow Condensed",Impact,sans-serif;padding-bottom:4px}dd{margin:0;padding-block:12px;border-bottom:1px solid #26415C}dd p{font-size:15px}
summary{cursor:pointer;padding-block:12px;color:#42ECCB;font-weight:600}pre{white-space:pre-wrap;font:14px/1.5 ui-monospace,Menlo,monospace;color:#CAD7E3}
.copy{min-height:44px;padding:0 16px;margin-bottom:12px;border:0;border-radius:22px;background:#192F45;font-weight:600}
dialog{border:0;padding:0;background:none;color:inherit;margin:auto;width:min(92vw,74vh*var(--shape),900px)}dialog::backdrop{background:#071421F2}dialog svg{display:block;width:100%;max-height:74vh}dialog h3{font:700 28px/1.1 "Barlow Condensed",Impact,sans-serif;margin-top:16px}dialog button{min-height:44px;padding:0 20px;margin-top:12px;border:0;border-radius:22px;background:#192F45;font-weight:600}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}[data-lamp],.dawn,.all .dawn,.all .disc{transition:none}li>button{transition:none}li>button:hover{transform:none}.earned span svg+svg{transition:none}.peak-live *{animation:none!important}.stand-live.won .edge{transition:none}}`;

const script = `{
  const box = document.querySelector("dialog"), show = (b) => {
    const [w, h] = b.dataset.shape.split(" ");
    box.style.setProperty("--shape", w / h);
    box.querySelector("div").innerHTML = '<svg viewBox="0 0 ' + w + " " + h + '">' + b.dataset.art.split(" ").map((id) => '<use href="#' + id + '"/>').join("") + "</svg>";
    box.querySelector("h3").textContent = b.dataset.name;
    box.querySelector("p").textContent = b.dataset.text;
    box.querySelector("code").textContent = b.dataset.note;
    box.showModal();
  };
  const live = document.querySelector(".live"), rest = live.querySelector("input"), sets = JSON.parse(live.dataset.sets);
  const [floor, high] = [Number(live.dataset.floor), Number(live.dataset.high)], morning = () => {
    const up = rest.value / 100;
    live.style.setProperty("--sun", 31 + floor + (high - floor) * up ** 0.8 + "px");
    live.style.setProperty("--light", Math.min(1, up * 3));
    live.style.setProperty("--sky", 143 * (1 - up) + "px");
  };
  let logged = 1;
  rest.addEventListener("input", morning);
  morning();
  live.addEventListener("click", (e) => {
    const to = e.target.closest("[data-to]");
    if (to) {
      for (const b of live.querySelectorAll("[data-to]")) b.setAttribute("aria-pressed", b === to);
      for (const s of live.querySelectorAll("[data-season]")) s.hidden = s.dataset.season !== to.dataset.to;
    }
    const finish = e.target.closest("[data-finish]");
    if (finish || e.target.closest("[data-log]")) {
      logged = finish ? sets.length : logged === sets.length ? 0 : logged + 1;
      const now = new Map(sets.slice(0, logged));
      for (const p of live.querySelectorAll("[data-lit]")) p.setAttribute("d", now.get(Number(p.dataset.lit)) ?? "");
      live.querySelector("output").textContent = finish ? "Done" : logged + " of " + sets.length + " sets";
    }
    if (finish) {
      // From right behind the summits, as in the app (features/workout/finish/dawn.tsx).
      const from = performance.now(), still = matchMedia("(prefers-reduced-motion: reduce)").matches, rise = (at) => {
        const share = still ? 1 : Math.min(1, Math.max(0, at - from) / 1700);
        rest.value = 30 + 70 * (1 - (1 - share) ** 3);
        morning();
        if (share < 1) requestAnimationFrame(rise);
      };
      requestAnimationFrame(rise);
    }
  });
  const squad = document.querySelector(".squad-live");
  let trained = 0;
  squad.addEventListener("click", (e) => {
    const to = e.target.closest("[data-to]");
    if (to) {
      for (const b of squad.querySelectorAll("[data-to]")) b.setAttribute("aria-pressed", b === to);
      for (const s of squad.querySelectorAll("[data-season]")) s.hidden = s.dataset.season !== to.dataset.to;
    }
    if (!e.target.closest("[data-train]")) return;
    trained = trained === 6 ? 0 : trained + 1;
    for (const g of squad.querySelectorAll("[data-lamp]")) g.classList.toggle("on", g.dataset.lamp < trained);
    squad.classList.toggle("all", trained === 6);
    squad.querySelector("output").textContent = trained === 6 ? "All 6 trained today" : trained + " of 6 trained today";
    squad.querySelector("[data-train]").textContent = trained === 6 ? "Next day" : "Somebody trains";
  });
  const week = document.querySelector(".climb-live"), ways = JSON.parse(week.dataset.ways);
  let workouts = 0, run = 0;
  week.addEventListener("click", (e) => {
    const to = e.target.closest("[data-to]");
    if (to) {
      for (const b of week.querySelectorAll("[data-to]")) b.setAttribute("aria-pressed", b === to);
      for (const s of week.querySelectorAll("[data-season]")) s.hidden = s.dataset.season !== to.dataset.to;
    }
    if (e.target.closest("[data-monday]")) workouts = run = 0;
    if (e.target.closest("[data-run]")) run = Math.min(5, run + 1);
    if (e.target.closest("[data-run],[data-train]")) workouts = Math.min(5, workouts + 1);
    const light = [...ways.workouts[workouts], ways.km[run]];
    for (const p of week.querySelectorAll("[data-far]")) p.setAttribute("d", light[p.dataset.far]);
    week.querySelector("output").textContent = workouts + (workouts === 1 ? " workout, " : " workouts, ") + run * 5 + " km";
  });
  const cup = document.querySelector(".stand-live"), win = cup.querySelector("[data-win]");
  win.addEventListener("click", () => (win.textContent = cup.classList.toggle("won") ? "Before it is won" : "A season ends"));
  // The loader only moves while somebody can see it.
  const loaders = document.querySelector(".loaders");
  new IntersectionObserver(([{ isIntersecting }]) => loaders.classList.toggle("away", !isIntersecting)).observe(loaders);
  const top = document.querySelector(".peak-live");
  top.addEventListener("click", (e) => {
    const picked = e.target.closest("[data-to],[data-light]");
    if (picked) for (const b of picked.parentNode.children) b.setAttribute("aria-pressed", b === picked);
    if (!picked && !e.target.closest("[data-again]")) return;
    const at = (what) => top.querySelector("[data-" + what + '][aria-pressed="true"]').dataset[what], now = at("to") + " " + at("light");
    for (const d of top.querySelectorAll("[data-peak]")) d.hidden = true;
    // A picture that was away starts again when it comes back.
    requestAnimationFrame(() => (top.querySelector('[data-peak="' + now + '"]').hidden = false));
  });
  document.addEventListener("click", async (e) => {
    const art = e.target.closest("[data-art]"), copy = e.target.closest(".copy"), earn = e.target.closest("[data-earn]");
    if (earn) {
      const has = document.querySelector("#proofs .proofs").classList.toggle("earned");
      earn.setAttribute("aria-pressed", has);
      earn.textContent = has ? "Take them back" : "Earn them";
    }
    if (art) show(art);
    if (e.target === box || e.target.closest("dialog button")) box.close();
    if (copy) copy.textContent = await navigator.clipboard.writeText(copy.nextElementSibling.textContent).then(() => "Copied", () => "Select the text to copy it");
  });
}`;

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Squad Six artwork</title>
<meta name="claude:search" content="A gallery of the original artwork made for the Squad Six fitness app: achievement badges, monthly awards, championship trophies, medals, squad emblems, scenes for empty pages, mountains that light up while somebody works out, a line of lanterns that a squad lights together, a summit for the top three of the standings, three mountains in bronze, silver and gold for a week of challenges, a champion's cup in front of the season it was won in, a loading animation and seasonal landscapes in a block print style, and the app's own icons, shown large and at the size of a list. Open a print to see it bigger. Also lists what is still missing, with prompts to copy. Also known as an asset library, icon set, art gallery or style sheet.">
<style>${font('"Barlow Condensed"', 700, "BarlowCondensed_700Bold.ttf")}@font-face{font-family:Sign;src:url(${italic})}${font("Figtree", 400, "Figtree_400Regular.ttf")}${font("Figtree", 600, "Figtree_600SemiBold.ttf")}${css}</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">${symbols.join("")}</svg>
<header style="--print:url(${data(landscapes[0].file, "image/webp")})"><div>
<h1>Squad Six artwork</h1>
<p>Everything drawn for the app so far, and what is still missing. Open a print to see it large.</p>
<ul><li><b>${count("use") + count("ready")}</b>in the app or ready</li><li><b>${count("next")}</b>to draw in code</li><li><b>${count("generate")}</b>need an image generator</li></ul>
</div></header>
<nav aria-label="Sections"><div>${sections.map(([id, label]) => `<a href="#${id}">${text(label)}</a>`).join("")}</div></nav>
<main>${sections.map(([, , html]) => html).join("\n")}</main>
<dialog aria-labelledby="name"><div></div><h3 id="name"></h3><p></p><p><code></code></p><button type="button">Close</button></dialog>
<script>${script}</script>
</body>
</html>
`;
mkdirSync(join(root, "build/gallery"), { recursive: true });
writeFileSync(join(root, "build/gallery/index.html"), page);
console.log(`build/gallery/index.html, ${(page.length / 1024 / 1024).toFixed(1)} MB`);
