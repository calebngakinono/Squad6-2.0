// Single source of visual tokens for the app ("The Track": a night ground, a floodlit black field for identity
// moments, chalk lane lines and actions, condensed caps, brand teal only for "you"; dark by default, with a
// matching light look in Settings).
// Screens and components read these instead of one-off colors and sizes, so a designer can replace the
// look by editing this file. See apps/mobile/DESIGN.md for what each token is for.
//
// This file must stay free of React Native runtime imports: the unit tests (Node) import it to check
// contrast. `import type` is fine.
import type { TextStyle } from "react-native";

// ---------------------------------------------------------------------------------------------------
// Color: "The Track", floodlit (2026-12-09; the tartan red was dropped the same day, Caleb found it cheap).
// Three palettes with the same roles:
// - dark (default) and light, for everyday screens: a neutral night ground (graphite near-black) or warm
//   paper, chalk-white actions, flat surfaces separated by lane lines.
// - field: a floodlit stadium at night, deeper black with chalk lines, for identity moments (onboarding, Home, a finished workout, the podium). A
//   screen opts in with <Field> (theme.tsx); everything inside reads these roles and adapts.
// The brand teal (#2EE6C5, Caleb 2026-12-09, replacing volt) is reserved for "you" (your points, your lane,
// your marks, your rows): `accentText` and `accentSoft`. The action fill (`accent`) is chalk on dark and on the
// field, ink on paper. Success is a plain green, never teal.
// Contrast is enforced by src/theme/tokens.test.ts (body text 4.5:1, large text and controls 3:1) and capped
// (reading text at or under 16:1, after a tester said the writing hurt her eyes on 2026-12-08).
// ---------------------------------------------------------------------------------------------------
export const palette = {
  light: {
    /** Screen background: warm paper. */
    background: "#F3F0EB",
    /** Inputs, sheets, the occasional contained block. */
    surface: "#FFFFFF",
    /** Things that sit above a surface: sheets, a raised tile inside a block. */
    surfaceRaised: "#FFFFFF",
    /** Recessed wells: notes, sources. */
    surfaceSunken: "#E8E3DC",
    /** Pressed state for rows and quiet buttons. */
    surfacePressed: "#EAE5DE",
    /** Body text: soft ink, not black (about 15:1, not 18:1). */
    text: "#28241F",
    /** Secondary text, captions, placeholders. */
    textMuted: "#4A443E",
    /** Lane lines between rows (decorative). */
    border: "#DDD6CD",
    /** Control boundaries and the strong lane lines that open and close a list (3:1). */
    borderStrong: "#7C7269",
    /** The one action fill: brand teal with ink lettering (2026-12-10, Caleb: one colour per screen, on the action). */
    accent: "#2EE6C5",
    accentPressed: "#25CCAF",
    /** Text on the action fill. */
    onAccent: "#0B1A17",
    /** "You": your name, your rows, your numbers. Deep teal, the brand teal's dark side, readable on paper. */
    accentText: "#00715E",
    /** Background for "you" rows; put `accentText` or `text` on it. */
    accentSoft: "#DDF5EF",
    accentSoftPressed: "#CBEEE6",
    /** Soft shadow-light under raised things. */
    glow: "rgba(36, 32, 29, 0.18)",
    /** The board (week board, workout summary): a floodlit black block in both appearances. */
    board: "#121214",
    boardPressed: "#1E1E21",
    onBoard: "#ECEAE6",
    onBoardMuted: "#B3B0AB",
    /** Unfilled marks on the board. */
    boardTrack: "#3A3A3F",
    /** My own filled marks on the board: brand teal. */
    boardFill: "#2EE6C5",
    /** Unfilled part of a progress track. */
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
    /** Social's own colour (Caleb, 2026-12-10): coral fill for its actions (Follow, Post, Send), ink on it. */
    social: "#FF6B5B",
    socialPressed: "#F0584A",
    onSocial: "#1F0A07",
    /** Coral for text and icons on paper (likes): deepened to read at 4.5:1. */
    socialText: "#C2412F",
    socialSoft: "#FDE6E2",
  },
  dark: {
    /** Night ground: graphite near-black, a step lighter than the floodlit field so the big moments sit deeper. */
    background: "#111112",
    surface: "#1A1A1C",
    surfaceRaised: "#222225",
    surfaceSunken: "#0A0A0B",
    surfacePressed: "#28282B",
    /** Chalk, not white: about 15:1 on the ground. */
    text: "#ECEAE6",
    textMuted: "#C2BFB9",
    border: "#2A2A2E",
    borderStrong: "#7A7880",
    /** The action fill: brand teal with ink lettering (was chalk white until 2026-12-10). */
    accent: "#2EE6C5",
    accentPressed: "#25CCAF",
    /** Ink lettering on the teal. */
    onAccent: "#07140F",
    /** "You": the brand teal. */
    accentText: "#2EE6C5",
    accentSoft: "#0F2420",
    accentSoftPressed: "#14302A",
    glow: "rgba(0, 0, 0, 0.5)",
    board: "#1E1E21",
    boardPressed: "#26262A",
    onBoard: "#ECEAE6",
    onBoardMuted: "#B3B0AB",
    boardTrack: "#3A3A3F",
    boardFill: "#2EE6C5",
    track: "#2A2A2E",
    success: "#6BD88A",
    successSoft: "#0E2620",
    warning: "#F5B94A",
    warningSoft: "#2E2412",
    danger: "#FF7A6E",
    dangerPressed: "#FF968C",
    onDanger: "#1A0606",
    dangerSoft: "#2E1513",
    focus: "#2EE6C5",
    scrim: "rgba(0, 0, 0, 0.6)",
    social: "#FF6B5B",
    socialPressed: "#FF8273",
    onSocial: "#1F0A07",
    socialText: "#FF8A7D",
    socialSoft: "#2E1714",
  },
  field: {
    /** The floodlit field: deeper than the everyday dark ground. */
    background: "#08080A",
    /** A recessed well on the field (inputs, choices). */
    surface: "#141417",
    surfaceRaised: "#1C1C20",
    surfaceSunken: "#040405",
    surfacePressed: "#202024",
    /** Chalk. */
    text: "#E6E4E0",
    /** Secondary chalk, warm and light enough not to read as grey. */
    textMuted: "#C0BDB7",
    /** Lane lines. */
    border: "#2B2B30",
    borderStrong: "#8C8A92",
    /** The action bar: brand teal under the floodlights. */
    accent: "#2EE6C5",
    accentPressed: "#25CCAF",
    onAccent: "#07140F",
    /** You: the brand teal under the floodlights. */
    accentText: "#2EE6C5",
    accentSoft: "#0A1E1A",
    accentSoftPressed: "#0F2A25",
    glow: "rgba(0, 0, 0, 0.5)",
    /** The infield: a raised black inside the oval. */
    board: "#141417",
    boardPressed: "#1C1C20",
    onBoard: "#E6E4E0",
    onBoardMuted: "#A7A5A0",
    boardTrack: "#2B2B30",
    boardFill: "#2EE6C5",
    track: "#2B2B30",
    success: "#8FE3A3",
    successSoft: "#0E1A15",
    warning: "#F5C96A",
    warningSoft: "#1C170A",
    /** Errors: a light coral that reads on black, always with words. */
    danger: "#FF8A7A",
    dangerPressed: "#FFA092",
    onDanger: "#08080A",
    dangerSoft: "#24110E",
    focus: "#2EE6C5",
    scrim: "rgba(0, 0, 0, 0.6)",
    social: "#FF6B5B",
    socialPressed: "#FF8273",
    onSocial: "#1F0A07",
    socialText: "#FF8A7D",
    socialSoft: "#2A1412",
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
  display: { family: "display", fontSize: 48, lineHeight: 50, fontWeight: "800", letterSpacing: -0.4, fontVariant: ["tabular-nums"] },
  /** The squad's name: big condensed caps, like a club's name on a kit. */
  sign: { family: "display", fontSize: 34, lineHeight: 36, fontWeight: "800", letterSpacing: 0, textTransform: "uppercase" },
  /** Screen title. One per screen. ExtraBold condensed, sentence case so questions stay readable. */
  title: { family: "display", fontSize: 32, lineHeight: 34, fontWeight: "800", letterSpacing: -0.2 },
  /** Section headings: condensed caps with air between the letters, like a heat sheet. */
  heading: { family: "display", fontSize: 19, lineHeight: 22, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase" },
  /** Text in action bars (primary and secondary buttons): condensed caps. */
  action: { family: "display", fontSize: 20, lineHeight: 24, fontWeight: "800", letterSpacing: 0.4, textTransform: "uppercase" },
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
 * Firm, not soft: containers have modest continuous corners (blocks 16, tiles 14, fields and action bars
 * 12), so the lane lines and type carry the shape. Pills only for small chips and avatars.
 */
export const radius = { none: 0, field: 12, bar: 12, tile: 14, card: 16, sheet: 28, pill: 999 } as const;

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
