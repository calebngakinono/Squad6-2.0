// Single source of visual tokens for the app ("Carbon & Volt": a warm carbon ground, raised rounded cards,
// one volt accent and scoreboard numbers; dark by default, with a matching light look in Settings).
// Screens and components read these instead of one-off colors and sizes, so a designer can replace the
// look by editing this file. See apps/mobile/DESIGN.md for what each token is for.
//
// This file must stay free of React Native runtime imports: the unit tests (Node) import it to check
// contrast. `import type` is fine.
import type { TextStyle } from "react-native";

// ---------------------------------------------------------------------------------------------------
// Color: "Carbon & Volt" (2026-12-08, replacing Squad Night's blue-black and teal). Semantic roles, one set
// per appearance. Dark by default; Light or System in Settings > Appearance.
// Dark is the reference: warm carbon ground (not blue-black: warm neutrals read as material, not tech),
// raised graphite cards, and one volt-lime accent on the primary action, selections and your own progress.
// Lime is the most visible colour at a glance outdoors and lets the podium's metals stay the most precious
// thing on screen. Light can't carry lime on white, so its action fills are ink with volt lettering
// (premium sportswear: black and volt), on warm paper with white cards; lime stays on the graphite board.
// `accent` is a fill (buttons, selected pills, filled marks) with `onAccent` text on it; text and links
// that must read in the accent use `accentText` (lime in dark, deep olive in light). Success is a cool
// emerald so "done" never reads as the accent.
// Contrast is enforced by src/theme/tokens.test.ts (body text 4.5:1, large text and controls 3:1), and
// capped too (2026-12-08, after a tester said the writing hurt her eyes): reading text stays at or under 16:1,
// because pure white on near-black, or neon lime text, glares. The volt stays full strength on fills.
// ---------------------------------------------------------------------------------------------------
export const palette = {
  light: {
    /** Screen background: warm paper, so white cards stand off it. */
    background: "#F3F2EE",
    /** Cards, inputs, list groups. */
    surface: "#FFFFFF",
    /** Things that sit above a surface: sheets, a raised tile inside a card. */
    surfaceRaised: "#FFFFFF",
    /** Recessed wells: notes, sources. */
    surfaceSunken: "#E9E7E1",
    /** Pressed state for rows and quiet buttons. */
    surfacePressed: "#ECEAE4",
    /** Body text: soft ink, not black, so long reading on white doesn't glare (about 16:1, not 18:1). */
    text: "#23221F",
    /** Secondary text, captions, placeholders. Still meets 4.5:1 on every surface. */
    textMuted: "#5C5952",
    /** Hairlines and dividers (decorative, not a control boundary). */
    border: "#E0DDD6",
    /** Control boundaries such as text-field outlines (3:1 against the surface). */
    borderStrong: "#7A766E",
    /** The one action fill: primary buttons, selected pills and segments, filled marks. Ink in light. */
    accent: "#141412",
    accentPressed: "#2B2A27",
    /** Text and marks on an accent fill: volt on ink. */
    onAccent: "#D2F55C",
    /** Accent text and links on the ground or a card: deep olive, the volt's dark side. */
    accentText: "#4A6300",
    /** Background for highlighted things ("you", "your squad"); put `accentText` or `text` on it. */
    accentSoft: "#EEF5D3",
    /** Pressed state of something on accentSoft. */
    accentSoftPressed: "#E3EEC0",
    /** Soft shadow-light behind the primary button and the week board. */
    glow: "rgba(20, 20, 18, 0.22)",
    /** The week board on Home and the workout summary: a carbon card in both appearances. */
    board: "#171715",
    /** Pressed state of the week board. */
    boardPressed: "#21201D",
    /** Text on the board. */
    onBoard: "#E6E4DE",
    /** Secondary text and teammates' filled marks on the board. */
    onBoardMuted: "#A6A39C",
    /** Unfilled week marks and the hairline on the board. */
    boardTrack: "#302F2B",
    /** My own filled marks on the board: volt. */
    boardFill: "#CDF24E",
    /** Unfilled part of a progress track: visible against the background and a card. */
    track: "#E0DDD6",
    success: "#00785A",
    successSoft: "#E0F3EC",
    warning: "#8A5A00",
    warningSoft: "#FBF1DC",
    danger: "#C8102E",
    dangerPressed: "#A30D25",
    onDanger: "#FFFFFF",
    dangerSoft: "#FCE8EA",
    /** Focus ring for the active text field. */
    focus: "#4A6300",
    /** Dims content behind a sheet or dialog. */
    scrim: "rgba(12, 12, 11, 0.45)",
  },
  dark: {
    background: "#0C0C0B",
    surface: "#171715",
    surfaceRaised: "#21201D",
    surfaceSunken: "#080807",
    surfacePressed: "#292825",
    /** Off-white, not white: bright text on near-black seems to glow at the edges (halation), which tires
     * eyes, worst with astigmatism. About 15:1 on the ground instead of 18:1. */
    text: "#E6E4DE",
    textMuted: "#A6A39C",
    border: "#2B2A27",
    borderStrong: "#77746C",
    accent: "#CDF24E",
    accentPressed: "#B8DC3C",
    onAccent: "#161A05",
    /** Lime for reading, a step calmer than the volt fill: saturated neon text vibrates on black. */
    accentText: "#C2DA72",
    accentSoft: "#1F2511",
    accentSoftPressed: "#283016",
    glow: "rgba(205, 242, 78, 0.24)",
    board: "#171715",
    boardPressed: "#21201D",
    onBoard: "#E6E4DE",
    onBoardMuted: "#A6A39C",
    boardTrack: "#302F2B",
    boardFill: "#CDF24E",
    track: "#2B2A27",
    success: "#34D3A0",
    successSoft: "#0E2620",
    warning: "#F5B94A",
    warningSoft: "#2E2412",
    danger: "#FF6B6B",
    dangerPressed: "#FF8A8A",
    onDanger: "#1A0606",
    dangerSoft: "#2E1515",
    focus: "#CDF24E",
    scrim: "rgba(0, 0, 0, 0.6)",
  },
} as const;

export type ColorRole = keyof (typeof palette)["light"];
export type Palette = { [K in ColorRole]: string };

// ---------------------------------------------------------------------------------------------------
// Type. Two families, loaded at runtime in app/_layout.tsx (2026-12-01, replacing Inter):
// - display: Barlow Condensed, a condensed sports face like a scoreboard, for the timer, numbers, the
//   squad's name and screen titles. Condensed, so numbers stand out without being huge.
// - text: Figtree, friendly and rounded, for everything people read.
// If the fonts fail to load, text falls back to the system font at the same sizes and weights. Numbers use
// tabular figures so timers and scores do not jitter. Sizes are deliberately modest: hierarchy comes from
// the two faces and weight, not from size.
// ---------------------------------------------------------------------------------------------------

/** Runtime font names registered by useFonts, per family and weight. */
export const fontFaces = {
  display: { "600": "BarlowCondensed_600SemiBold", "700": "BarlowCondensed_700Bold", "800": "BarlowCondensed_800ExtraBold" },
  text: { "400": "Figtree_400Regular", "500": "Figtree_500Medium", "600": "Figtree_600SemiBold", "700": "Figtree_700Bold" },
} as const;

export type FontFamilyToken = keyof typeof fontFaces;
export type FontWeightToken = "400" | "500" | "600" | "700" | "800";

type TypeToken = TextStyle & { fontSize: number; lineHeight: number; fontWeight: FontWeightToken; family: FontFamilyToken };

// All sizes scale with the phone's text-size setting (Dynamic Type).
export const type = {
  /** The live workout timer only: readable at arm's length, mid-run. */
  timer: { family: "display", fontSize: 80, lineHeight: 84, fontWeight: "700", letterSpacing: -0.5, fontVariant: ["tabular-nums"] },
  /** Hero numbers: a season total, a finished workout's points. */
  display: { family: "display", fontSize: 44, lineHeight: 48, fontWeight: "700", letterSpacing: -0.3, fontVariant: ["tabular-nums"] },
  /** The squad's name on Home: the one big headline. */
  sign: { family: "display", fontSize: 32, lineHeight: 36, fontWeight: "700", letterSpacing: -0.2 },
  /** Screen title. One per screen. */
  title: { family: "display", fontSize: 28, lineHeight: 32, fontWeight: "700", letterSpacing: -0.1 },
  /** Section heading inside a screen. */
  headline: { family: "text", fontSize: 17, lineHeight: 22, fontWeight: "700", letterSpacing: -0.2 },
  /** A number in a row of stats: distance, pace, points, rank. */
  metric: { family: "display", fontSize: 26, lineHeight: 30, fontWeight: "700", letterSpacing: 0, fontVariant: ["tabular-nums"] },
  /** Default reading text. 17pt with roomy lines, iOS's own body size (2026-12-08, was 16/22). */
  body: { family: "text", fontSize: 17, lineHeight: 24, fontWeight: "400" },
  /** Field labels, card titles, row titles. */
  label: { family: "text", fontSize: 15, lineHeight: 20, fontWeight: "600" },
  /** Text inside buttons. */
  button: { family: "text", fontSize: 16, lineHeight: 20, fontWeight: "700" },
  /** Secondary lines, helper text. (Was 14/19.) */
  small: { family: "text", fontSize: 15, lineHeight: 21, fontWeight: "400" },
  /** Footnotes, data sources, badges. The smallest size (13pt) in the app. (Was 12/16.) */
  caption: { family: "text", fontSize: 13, lineHeight: 18, fontWeight: "600", letterSpacing: 0.1 },
} satisfies Record<string, TypeToken>;

export type TypeVariant = keyof typeof type;

/** Monospace face for raw diagnostic output only (the dev device-check report), never for UI text. */
export const monoFamily = { ios: "Menlo", default: "monospace" } as const;

/** One step heavier, for iOS's Bold Text setting: regular reads as semibold, the rest one cut up. */
const BOLDER: Record<FontWeightToken, FontWeightToken> = { "400": "600", "500": "600", "600": "700", "700": "800", "800": "800" };

/**
 * Turns a type token into a style that uses the loaded font face (or the system font). `bold` is the phone's
 * Bold Text setting: the system font follows it on its own, but a custom face doesn't, so it's applied here.
 */
export function resolveTextStyle(token: TypeToken, fontsLoaded: boolean, bold = false): TextStyle {
  const { family, ...style } = token;
  if (!fontsLoaded) return style;
  // A custom face already carries its weight. Also passing fontWeight makes Android fake a bolder cut.
  const { fontWeight, ...rest } = style;
  const faces: Partial<Record<FontWeightToken, string>> = fontFaces[family];
  const weight = bold ? BOLDER[fontWeight] : fontWeight;
  // Figtree has no 800: the boldest loaded cut stands in.
  return { ...rest, fontFamily: faces[weight] ?? faces[fontWeight] };
}

// ---------------------------------------------------------------------------------------------------
// Space, size, shape.
// ---------------------------------------------------------------------------------------------------

/** 4-point spacing scale. Tight inside a group, generous between groups. */
export const space = { xxs: 2, xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48, xxxl: 64 } as const;

export const layout = {
  /** Left and right padding of every screen. */
  gutter: 20,
  /** Gap between blocks on a screen. */
  sectionGap: space.lg,
  /** Inner padding of a card. */
  cardPadding: 20,
  /** Gap between items inside a card or group. */
  stackGap: space.md,
  /** Gap between a SectionHeader and the list or card it introduces. */
  headingGap: space.sm + space.xs,
} as const;

/**
 * Soft and rounded throughout: containers have generous continuous corners (cards and the week board
 * 24, tiles 20, fields 14), and everything you tap that is not a tile is a pill.
 */
export const radius = { none: 0, field: 14, tile: 20, card: 24, sheet: 28, pill: 999 } as const;

export const borderWidth = { thin: 1, thick: 2 } as const;

/**
 * The podium's metals: brushed gold, silver and bronze for 1st, 2nd and 3rd. Each is a vertical
 * gradient (`top` → `mid` → `deep`) with a light top edge (`edge`), a dark ink for the rank number on the
 * metal, and a soft glow in the metal's own colour. Muted rather than saturated, so they sit with the
 * volt and carbon instead of shouting over them; gold leans warm so it never reads as the lime. The same in light and dark mode.
 */
export const medal = {
  1: { name: "Gold", top: "#F7E7B0", mid: "#D9B458", deep: "#9E7A2B", edge: "rgba(255, 249, 225, 0.85)", ink: "#3A2A08", glow: "0px 10px 26px rgba(217, 180, 88, 0.34)" },
  2: { name: "Silver", top: "#F1F4F7", mid: "#C2CAD3", deep: "#808A96", edge: "rgba(255, 255, 255, 0.9)", ink: "#252B33", glow: "0px 8px 22px rgba(194, 202, 211, 0.26)" },
  3: { name: "Bronze", top: "#F2CDAE", mid: "#C68A5E", deep: "#86532F", edge: "rgba(255, 236, 220, 0.8)", ink: "#331A08", glow: "0px 8px 22px rgba(198, 138, 94, 0.28)" },
} as const;

/** Minimum size of anything tappable, in points (above Apple's 44 and Android's 48 dp). */
export const minTouch = 48;

export const size = {
  /** Height of a standard button or text field. Grows with larger text, never clips. */
  control: 56,
  /** Height of a compact control (pill, badge row); pad with hitSlop to reach minTouch. */
  controlCompact: 40,
  /** Minimum height of a list row. */
  row: 56,
  /** Drawn chevron in list rows. */
  chevron: 8,
  /** Width of the leading column in a list row (a rank), so titles line up. */
  leading: 32,
  /** Minimum height of a tappable tile in a grid (activity picker). */
  tile: 104,
  /** Radio and checkbox marks in choice rows. */
  mark: 22,
  /** Inner dot of a selected radio mark. */
  markDot: 10,
} as const;

// ---------------------------------------------------------------------------------------------------
// Elevation. In dark mode layers separate by surface colour; in light mode white cards carry a soft,
// wide shadow. The `glow` level is accent light (a soft shadow in light mode) under the primary button and the week board.
// ---------------------------------------------------------------------------------------------------
export const elevation = {
  light: {
    flat: { shadow: undefined, outline: false },
    raised: { shadow: "0px 6px 20px rgba(16, 36, 44, 0.07)", outline: false },
    overlay: { shadow: "0px 12px 36px rgba(16, 36, 44, 0.18)", outline: false },
    glow: { shadow: "0px 10px 28px rgba(20, 209, 175, 0.34)", outline: false },
    /** The selected thumb of a segmented control. */
    thumb: { shadow: "0px 2px 8px rgba(16, 36, 44, 0.12)", outline: false },
  },
  dark: {
    flat: { shadow: undefined, outline: false },
    raised: { shadow: undefined, outline: false },
    overlay: { shadow: "0px 16px 40px rgba(0, 0, 0, 0.55)", outline: true },
    glow: { shadow: "0px 10px 32px rgba(46, 230, 197, 0.30)", outline: false },
    thumb: { shadow: undefined, outline: false },
  },
} as const;

export type ElevationLevel = keyof (typeof elevation)["light"];
export type Elevation = { shadow: string | undefined; outline: boolean };

// ---------------------------------------------------------------------------------------------------
// Interaction and motion.
// ---------------------------------------------------------------------------------------------------
export const state = {
  /** Opacity of a disabled control. Busy controls stay at full opacity and show a spinner. */
  disabledOpacity: 0.4,
  /** Press-in on buttons, tiles and cards: a springy squeeze. */
  pressedScale: 0.96,
  /** A bare text label pressed (header items inside the system's own glass button). */
  pressedOpacity: 0.55,
} as const;

/**
 * Motion is quick and physical: springs for anything you touch, a short stagger when a screen's blocks
 * arrive, numbers that count up and marks that fill. Everything honors Reduce Motion (no movement,
 * final values shown at once). Durations in ms.
 */
export const motion = {
  duration: { instant: 90, fast: 150, base: 240, slow: 360, count: 900 },
  /** Delay between blocks that enter one after another. */
  stagger: 60,
  spring: {
    /** Press in and out: snappy, no wobble. */
    press: { damping: 22, stiffness: 420, mass: 0.6 },
    /** Things that land (marks filling, a card arriving): one small overshoot. */
    settle: { damping: 15, stiffness: 170, mass: 0.8 },
  },
} as const;
