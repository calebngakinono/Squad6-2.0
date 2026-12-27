import { describe, expect, test } from "vitest";
import { contrastRatio } from "./contrast";
import { fontFaces, medal, minTouch, motion, palette, resolveTextStyle, size, type, type ColorRole } from "./tokens";

// WCAG: 4.5:1 for normal text, 3:1 for large text and for control boundaries / focus indicators.
const TEXT = 4.5;
const NON_TEXT = 3;

const surfaces: ColorRole[] = ["background", "surface", "surfaceRaised"];

const pairs: [fg: ColorRole, bg: ColorRole, min: number][] = [
  ...surfaces.flatMap((bg): [ColorRole, ColorRole, number][] => [
    ["text", bg, TEXT],
    ["textMuted", bg, TEXT],
    ["textSecondary", bg, TEXT],
    ["disabled", bg, TEXT],
    ["info", bg, TEXT],
    ["achievement", bg, TEXT],
    ["accentText", bg, TEXT],
    ["danger", bg, TEXT],
    ["success", bg, TEXT],
    ["warning", bg, TEXT],
    ["borderStrong", bg, NON_TEXT],
    ["focus", bg, NON_TEXT],
  ]),
  ["text", "surfaceSunken", TEXT],
  ["textMuted", "surfaceSunken", TEXT],
  ["text", "surfacePressed", TEXT],
  ["textMuted", "surfacePressed", TEXT],
  ["onAccent", "accent", TEXT],
  ["onAccent", "accentPressed", TEXT],
  ["onDanger", "danger", TEXT],
  ["onDanger", "dangerPressed", TEXT],
  ["accentText", "accentSoft", TEXT],
  ["accentText", "accentSoftPressed", TEXT],
  // The week board: its text, and filled marks against the empty track.
  ["onBoard", "board", TEXT],
  ["onBoardMuted", "board", TEXT],
  ["onBoard", "boardPressed", TEXT],
  ["boardFill", "boardTrack", NON_TEXT],
  // Progress fills (rings, bars, filled marks) against their empty track off the board.
  // Fills use accentText (deep teal on paper); the bright accent is for button fills with ink on them.
  ["accentText", "track", NON_TEXT],
  ["onBoardMuted", "boardTrack", NON_TEXT],
  ["text", "accentSoftPressed", TEXT],
  ["text", "accentSoft", TEXT],
  // Highlighted list rows ("your squad") put secondary text on accentSoft.
  ["textMuted", "accentSoft", TEXT],
  ["info", "infoSoft", TEXT],
  ["success", "successSoft", TEXT],
  ["warning", "warningSoft", TEXT],
  ["danger", "dangerSoft", TEXT],
];

describe.each(["light", "dark", "field"] as const)("%s palette contrast", (mode) => {
  test.each(pairs)("%s on %s", (fg, bg, min) => {
    const ratio = contrastRatio(palette[mode][fg], palette[mode][bg]);
    expect(ratio, `${palette[mode][fg]} on ${palette[mode][bg]}`).toBeGreaterThanOrEqual(min);
  });
});

test.each(["light", "dark", "field"] as const)("%s: the first three places can be read", (mode) => {
  for (const color of Object.values(medal[mode])) for (const bg of surfaces) expect(contrastRatio(color, palette[mode][bg]), `${color} on ${bg}`).toBeGreaterThanOrEqual(TEXT);
});

// Too much contrast glares: white on near-black seems to glow at the edges and tires eyes (a tester said the
// writing hurt her eyes, 2026-12-08). Reading text stays at or under 16:1 on the ground and cards.
const GLARE = 16;
describe.each(["light", "dark", "field"] as const)("%s reading text doesn't glare", (mode) => {
  test.each(["text", "accentText", "onBoard"] as const)("%s", (fg) => {
    for (const bg of fg === "onBoard" ? (["board"] as const) : (["background", "surface"] as const)) {
      expect(contrastRatio(palette[mode][fg], palette[mode][bg]), `${fg} on ${bg}`).toBeLessThanOrEqual(GLARE);
    }
  });
});

test("every palette defines the same color roles", () => {
  expect(Object.keys(palette.dark).sort()).toEqual(Object.keys(palette.light).sort());
  expect(Object.keys(palette.field).sort()).toEqual(Object.keys(palette.light).sort());
});

test("controls meet the minimum touch size", () => {
  expect(size.control).toBeGreaterThanOrEqual(minTouch);
  expect(size.row).toBeGreaterThanOrEqual(minTouch);
  expect(size.tile).toBeGreaterThanOrEqual(minTouch);
});

test("every type weight has a loaded face, and the smallest size is 13pt", () => {
  for (const token of Object.values(type)) {
    expect((fontFaces[token.family] as Record<string, string>)[token.fontWeight]).toBeDefined();
    expect(token.fontSize).toBeGreaterThanOrEqual(13);
    expect(token.lineHeight).toBeGreaterThan(token.fontSize);
  }
});

test("Bold Text makes each text style one cut heavier, never a missing face", () => {
  expect(resolveTextStyle(type.body, true, true).fontFamily).toBe("Figtree_600SemiBold");
  expect(resolveTextStyle(type.label, true, true).fontFamily).toBe("Figtree_700Bold");
  expect(resolveTextStyle(type.headline, true, true).fontFamily).toBe("Figtree_700Bold");
  expect(resolveTextStyle(type.metric, true, true).fontFamily).toBe("BarlowCondensed_800ExtraBold");
  expect(resolveTextStyle(type.body, false, true).fontWeight).toBe("400");
});

test("resolveTextStyle swaps weight for a font face only when fonts loaded", () => {
  const { family: _family, ...plain } = type.label;
  expect(resolveTextStyle(type.label, false)).toEqual(plain);
  const loaded = resolveTextStyle(type.label, true);
  expect(loaded.fontFamily).toBe("Figtree_600SemiBold");
  expect(resolveTextStyle(type.metric, true).fontFamily).toBe("BarlowCondensed_700Bold");
  expect(loaded.fontWeight).toBeUndefined();
  expect(loaded.fontSize).toBe(type.label.fontSize);
});

// A spring's damping ratio: below 1 it passes its target and comes back, and the lower it is the longer it shakes.
test("blocks that come in land without a visible bounce", () => {
  const { damping, stiffness, mass } = motion.spring.enter;
  expect(damping / (2 * Math.sqrt(stiffness * mass))).toBeGreaterThan(0.8);
});
