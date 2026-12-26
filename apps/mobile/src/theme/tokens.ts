// Concept D. Keep this module free of runtime native imports for the contrast and face checks.
import type { TextStyle } from "react-native";

// The field keeps identity moments dark in either appearance. Use the same navy throughout.
const night = {
  background: "#071421",
  surface: "#112236",
  surfaceRaised: "#192F45",
  surfaceSunken: "#05101D",
  surfacePressed: "#22384E",
  text: "#E8EFF5",
  textSecondary: "#CAD7E3",
  textMuted: "#AFC1D1",
  border: "#293C4E",
  borderStrong: "#708AA0",
  accent: "#3BE9C9",
  accentPressed: "#27C7AD",
  onAccent: "#042620",
  accentText: "#42ECCB",
  accentSoft: "#103335",
  accentSoftPressed: "#13443E",
  glow: "rgba(0, 0, 0, 0.5)",
  board: "#11243A",
  boardPressed: "#20364D",
  onBoard: "#E8EFF5",
  onBoardMuted: "#B0C2D3",
  boardTrack: "#30455C",
  boardFill: "#3BE9C9",
  track: "#293C4E",
  success: "#88E5AA",
  successSoft: "#0F3026",
  warning: "#FFC477",
  warningSoft: "#332514",
  danger: "#FF978A",
  dangerPressed: "#FFB1A5",
  onDanger: "#2C0808",
  dangerSoft: "#351B21",
  info: "#9ADFFA",
  infoSoft: "#102E46",
  disabled: "#93AABD",
  achievement: "#F5CD77",
  focus: "#42ECCB",
  scrim: "rgba(3, 10, 20, 0.68)",
} as const;

export const palette = {
  dark: night,
  field: night,
  light: {
    background: "#F3F0EB",
    surface: "#FFFFFF",
    surfaceRaised: "#FFFFFF",
    surfaceSunken: "#E8E3DC",
    surfacePressed: "#EAE5DE",
    text: "#28241F",
    textMuted: "#4A443E",
    border: "#DDD6CD",
    borderStrong: "#7C7269",
    accent: "#3BE9C9",
    accentPressed: "#25CCAF",
    onAccent: "#042620",
    accentText: "#00715E",
    accentSoft: "#DDF5EF",
    accentSoftPressed: "#CBEEE6",
    glow: "rgba(36, 32, 29, 0.18)",
    board: "#11243A",
    boardPressed: "#20364D",
    onBoard: "#ECEAE6",
    onBoardMuted: "#B0C2D3",
    boardTrack: "#30455C",
    boardFill: "#2EE6C5",
    track: "#DDD6CD",
    success: "#1E7A3C",
    successSoft: "#E0F3EC",
    warning: "#8A5A00",
    warningSoft: "#FBF1DC",
    danger: "#B3261E",
    dangerPressed: "#8F1E18",
    onDanger: "#FFFFFF",
    dangerSoft: "#FBE6E3",
    focus: "#00715E",
    scrim: "rgba(20, 14, 12, 0.45)",
    textSecondary: "#383F49",
    info: "#10567D",
    infoSoft: "#E2F1FF",
    disabled: "#626970",
    achievement: "#805900",
  },
} as const;

/** The floodlit field, for code that draws the track directly (Home's oval and lanes). Same values as `palette.field`. */
export const track = {
  ground: palette.field.background,
  groundDeep: palette.field.surface,
  /** Lane lines, rules and the oval's run. */
  line: "rgba(255, 255, 255, 0.82)",
  /** The untravelled part of the oval and empty goal segments. */
  lineFaint: "rgba(255, 255, 255, 0.2)",
  chalk: palette.field.text,
  chalkMuted: palette.field.textMuted,
  infield: palette.field.board,
  you: palette.field.accentText,
  onChalk: palette.field.onAccent,
} as const;

export type ColorRole = keyof (typeof palette)["light"];
export type PaletteName = keyof typeof palette;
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
  athletic: { "800": "BarlowCondensed_800ExtraBold_Italic" },
  display: { "600": "BarlowCondensed_600SemiBold", "700": "BarlowCondensed_700Bold", "800": "BarlowCondensed_800ExtraBold" },
  text: { "400": "Figtree_400Regular", "500": "Figtree_500Medium", "600": "Figtree_600SemiBold", "700": "Figtree_700Bold" },
} as const;

export type FontFamilyToken = keyof typeof fontFaces;
export type FontWeightToken = "400" | "500" | "600" | "700" | "800";

type TypeToken = TextStyle & { fontSize: number; lineHeight: number; fontWeight: FontWeightToken; family: FontFamilyToken };

// All sizes scale with the phone's text-size setting (Dynamic Type).
export const type = {
  brand: { family: "athletic", fontSize: 24, lineHeight: 30, fontWeight: "800", letterSpacing: 0.4, textTransform: "uppercase" },
  workoutTitle: { family: "athletic", fontSize: 46, lineHeight: 52, fontWeight: "800", letterSpacing: -0.6, textTransform: "uppercase" },
  workoutCompact: { family: "athletic", fontSize: 36, lineHeight: 42, fontWeight: "800", letterSpacing: -0.3, textTransform: "uppercase" },
  rank: { family: "athletic", fontSize: 36, lineHeight: 42, fontWeight: "800", fontVariant: ["tabular-nums"] },
  meta: { family: "text", fontSize: 14, lineHeight: 20, fontWeight: "600" },
  eyebrow: { family: "text", fontSize: 13, lineHeight: 18, fontWeight: "700", letterSpacing: 1.1, textTransform: "uppercase" },
  instruction: { family: "text", fontSize: 18, lineHeight: 26, fontWeight: "500" },
  /** The live workout timer only: readable at arm's length, mid-run. */
  timer: { family: "display", fontSize: 80, lineHeight: 84, fontWeight: "700", letterSpacing: -0.5, fontVariant: ["tabular-nums"] },
  /** Hero numbers: a season total, a finished workout's points. */
  display: { family: "display", fontSize: 48, lineHeight: 50, fontWeight: "800", letterSpacing: -0.4, fontVariant: ["tabular-nums"] },
  /** The squad's name: big condensed caps, like a club's name on a kit. */
  sign: { family: "display", fontSize: 34, lineHeight: 36, fontWeight: "800", letterSpacing: 0, textTransform: "uppercase" },
  /** Screen title. One per screen. ExtraBold condensed, sentence case so questions stay readable. */
  title: { family: "display", fontSize: 32, lineHeight: 34, fontWeight: "800", letterSpacing: -0.2 },
  heading: { family: "text", fontSize: 20, lineHeight: 26, fontWeight: "700", letterSpacing: -0.45 },
  action: { family: "text", fontSize: 18, lineHeight: 24, fontWeight: "700", letterSpacing: -0.2 },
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
export const space = { xxs: 2, xs: 4, sm: 8, inset: 12, md: 16, lg: 24, xl: 32, xxl: 48, xxxl: 64 } as const;

export const layout = {
  /** Left and right padding of every screen. */
  gutter: 20,
  maxWidth: 640,
  modalWidth: 480,
  safeGap: space.sm,
  tabGap: space.md,
  tabClearance: space.xxxl + space.lg,
  compactWidth: 375,
  largeText: 1.25,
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
 * Firm, not soft: containers have modest continuous corners (blocks 16, tiles 14, fields and action bars
 * 12), so the lane lines and type carry the shape. Pills only for small chips and avatars.
 */
export const radius = { none: 0, field: 12, bar: 14, tile: 14, card: 16, sheet: 28, pill: 999 } as const;

export const borderWidth = { thin: 1, thick: 2 } as const;

/**
 * The podium's metals: brushed gold, silver and bronze for 1st, 2nd and 3rd. Each is a vertical
 * gradient (`top` → `mid` → `deep`) with a light top edge (`edge`), a dark ink for the rank number on the
 * metal, and a soft glow in the metal's own colour. Muted rather than saturated, so they sit with the
 * teal and carbon instead of shouting over them; gold leans warm so it never reads as the brand teal. The same in light and dark mode.
 */
export const medal = {
  1: { name: "Gold", top: "#F7E7B0", mid: "#D9B458", deep: "#9E7A2B", edge: "rgba(255, 249, 225, 0.85)", ink: "#3A2A08", glow: "0px 10px 26px rgba(217, 180, 88, 0.34)" },
  2: { name: "Silver", top: "#F1F4F7", mid: "#C2CAD3", deep: "#808A96", edge: "rgba(255, 255, 255, 0.9)", ink: "#252B33", glow: "0px 8px 22px rgba(194, 202, 211, 0.26)" },
  3: { name: "Bronze", top: "#F2CDAE", mid: "#C68A5E", deep: "#86532F", edge: "rgba(255, 236, 220, 0.8)", ink: "#331A08", glow: "0px 8px 22px rgba(198, 138, 94, 0.28)" },
} as const;

/** Minimum size of anything tappable, in points (above Apple's 44 and Android's 48 dp). */
export const minTouch = 48;

export const size = {
  icon: { detail: 16, action: 20, navigation: 24 },
  avatar: { small: 36, member: 48, profile: 80, portrait: 84 },
  artwork: { minHeight: 206, maxHeight: 248 },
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
  field: {
    flat: { shadow: undefined, outline: false },
    raised: { shadow: undefined, outline: false },
    overlay: { shadow: "0px 16px 40px rgba(0, 0, 0, 0.6)", outline: false },
    glow: { shadow: undefined, outline: false },
    thumb: { shadow: undefined, outline: false },
  },
  light: {
    flat: { shadow: undefined, outline: false },
    raised: { shadow: "0px 6px 20px rgba(16, 36, 44, 0.07)", outline: false },
    overlay: { shadow: "0px 12px 36px rgba(16, 36, 44, 0.18)", outline: false },
    glow: { shadow: "0px 8px 20px rgba(36, 32, 29, 0.16)", outline: false },
    /** The selected thumb of a segmented control. */
    thumb: { shadow: "0px 2px 8px rgba(16, 36, 44, 0.12)", outline: false },
  },
  dark: {
    flat: { shadow: undefined, outline: false },
    raised: { shadow: undefined, outline: false },
    overlay: { shadow: "0px 16px 40px rgba(0, 0, 0, 0.55)", outline: true },
    glow: { shadow: undefined, outline: false },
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
  pressedScale: 0.975,
  /** A bare text label pressed (header items inside the system's own glass button). */
  pressedOpacity: 0.55,
} as const;

/**
 * Motion is quick and physical: springs for anything you touch, a short stagger when a screen's blocks
 * arrive, numbers that count up and marks that fill. Everything honors Reduce Motion (no movement,
 * final values shown at once). Durations in ms.
 */
export const motion = {
  duration: { instant: 90, fast: 150, base: 210, slow: 300, count: 650, reveal: 420 },
  /** Delay between blocks that enter one after another. */
  stagger: 45,
  easeOut: [0.2, 0.8, 0.2, 1],
  spring: {
    /** Press in and out: snappy, no wobble. */
    press: { damping: 22, stiffness: 420, mass: 0.6 },
    /** Things that land (marks filling, a card arriving): one small overshoot. */
    settle: { damping: 15, stiffness: 170, mass: 0.8 },
    /** Blocks and questions coming in: land once, no wobble. Apply it with `landing` (components/enter). */
    enter: { damping: 19, stiffness: 170, mass: 0.8 },
  },
} as const;
