// Single source of visual tokens for the app ("Monochrome": black, white and one soft grey, billboard
// numbers over a quiet interface; adapted from the Nike system on getdesign.md, with no Nike assets).
// Screens and components read these instead of one-off colors and sizes, so a designer can replace the
// look by editing this file. See apps/mobile/DESIGN.md for what each token is for.
//
// This file must stay free of React Native runtime imports: the unit tests (Node) import it to check
// contrast. `import type` is fine.
import type { TextStyle } from "react-native";

// ---------------------------------------------------------------------------------------------------
// Color. Semantic roles, one set per appearance. The app follows the phone's light/dark setting.
// Light is the reference: white ground, soft-cloud (#F5F5F5) cards, ink (#111111) for text and the one
// primary action. Dark is its inverse: ink ground, white text, white primary pill. Colour appears only
// where it carries meaning (success, warning, danger). Contrast is enforced by src/theme/tokens.test.ts
// (body text 4.5:1, large text and controls 3:1).
// ---------------------------------------------------------------------------------------------------
export const palette = {
  light: {
    /** Screen background: white. */
    background: "#FFFFFF",
    /** Cards, inputs, list groups: soft cloud. */
    surface: "#F5F5F5",
    /** Things that sit above a surface: selected segment, sheets. */
    surfaceRaised: "#FFFFFF",
    /** Recessed wells: segmented-control track, progress track. */
    surfaceSunken: "#E5E5E5",
    /** Pressed state for rows and quiet buttons. */
    surfacePressed: "#E5E5E5",
    text: "#111111",
    /** Secondary text, captions, placeholders. Still meets 4.5:1 on every surface. */
    textMuted: "#636365",
    /** Hairlines and dividers (decorative, not a control boundary). */
    border: "#CACACB",
    /** Control boundaries such as text-field outlines (3:1 against the surface). */
    borderStrong: "#707072",
    /** The one action colour: primary pills, selection, links, filled week marks. */
    accent: "#111111",
    accentPressed: "#39393B",
    onAccent: "#FFFFFF",
    /** Background for highlighted things ("you", "your squad"); put `accent` or `text` on it. */
    accentSoft: "#E5E5E5",
    /** Pressed state of something on accentSoft. */
    accentSoftPressed: "#D6D6D7",
    /** The week board on Home and the workout summary: a solid ink block. */
    board: "#111111",
    /** Pressed state of the week board. */
    boardPressed: "#2A2A2C",
    /** Text and my own filled marks on the board. */
    onBoard: "#FFFFFF",
    /** Secondary text and teammates' filled marks on the board. */
    onBoardMuted: "#9E9EA0",
    /** Unfilled week marks and the hairline on the board. */
    boardTrack: "#39393B",
    /** Unfilled part of a progress track: visible against the background. */
    track: "#E5E5E5",
    success: "#007D48",
    successSoft: "#EAF5EF",
    warning: "#8A5A00",
    warningSoft: "#FBF1DC",
    danger: "#D30005",
    dangerPressed: "#A30004",
    onDanger: "#FFFFFF",
    dangerSoft: "#FCE8E8",
    /** Focus ring for the active text field. */
    focus: "#111111",
    /** Dims content behind a sheet or dialog. */
    scrim: "rgba(17, 17, 17, 0.45)",
  },
  dark: {
    background: "#111111",
    surface: "#1C1C1E",
    surfaceRaised: "#2A2A2C",
    surfaceSunken: "#0A0A0A",
    surfacePressed: "#2A2A2C",
    text: "#FFFFFF",
    textMuted: "#9E9EA0",
    border: "#39393B",
    borderStrong: "#8A8A8C",
    accent: "#FFFFFF",
    accentPressed: "#E5E5E5",
    onAccent: "#111111",
    accentSoft: "#2A2A2C",
    accentSoftPressed: "#333335",
    board: "#2A2A2C",
    boardPressed: "#333335",
    onBoard: "#FFFFFF",
    onBoardMuted: "#9E9EA0",
    boardTrack: "#4B4B4D",
    track: "#2A2A2C",
    success: "#1EAA52",
    successSoft: "#0F2A1B",
    warning: "#F5B94A",
    warningSoft: "#2E2412",
    danger: "#FF6B66",
    dangerPressed: "#FF8A86",
    onDanger: "#111111",
    dangerSoft: "#2E1514",
    focus: "#FFFFFF",
    scrim: "rgba(0, 0, 0, 0.6)",
  },
} as const;

export type ColorRole = keyof (typeof palette)["light"];
export type Palette = { [K in ColorRole]: string };

// ---------------------------------------------------------------------------------------------------
// Type. Two families, loaded at runtime in app/_layout.tsx: Bebas Neue, a condensed all-caps face, for
// the billboard tier (the timer, hero numbers, the squad's name, stat numbers), and Inter for everything
// else. The jump between the two is the point: billboard numbers above a quiet interface. If the fonts
// fail to load, text falls back to the system font at the same sizes and weights. Numbers use tabular
// figures so timers and scores do not jitter as digits change.
// ---------------------------------------------------------------------------------------------------

/** Runtime font names registered by useFonts, per family and weight. Bebas Neue has one weight. */
export const fontFaces = {
  display: { "400": "BebasNeue_400Regular" },
  text: { "400": "Inter_400Regular", "500": "Inter_500Medium", "600": "Inter_600SemiBold", "700": "Inter_700Bold" },
} as const;

export type FontFamilyToken = keyof typeof fontFaces;
export type FontWeightToken = "400" | "500" | "600" | "700";

type TypeToken = TextStyle & { fontSize: number; lineHeight: number; fontWeight: FontWeightToken; family: FontFamilyToken };

// All sizes scale with the phone's text-size setting (Dynamic Type). Bebas Neue is condensed and only
// has capitals, so it runs much larger than Inter at the same role.
export const type = {
  /** The live workout timer only: readable at arm's length, mid-run. */
  timer: { family: "display", fontSize: 96, lineHeight: 100, fontWeight: "400", letterSpacing: 0, fontVariant: ["tabular-nums"] },
  /** Hero numbers: a season total, a finished workout's points. */
  display: { family: "display", fontSize: 64, lineHeight: 68, fontWeight: "400", letterSpacing: 0, fontVariant: ["tabular-nums"] },
  /** The squad's name on Home: the one billboard headline. */
  sign: { family: "display", fontSize: 56, lineHeight: 60, fontWeight: "400", letterSpacing: 0.3, textTransform: "uppercase" },
  /** Screen title. One per screen. */
  title: { family: "text", fontSize: 28, lineHeight: 34, fontWeight: "600", letterSpacing: -0.6 },
  /** Section heading inside a screen. */
  headline: { family: "text", fontSize: 20, lineHeight: 26, fontWeight: "500", letterSpacing: -0.3 },
  /** A number in a row of stats: distance, pace, points, rank. */
  metric: { family: "display", fontSize: 40, lineHeight: 44, fontWeight: "400", letterSpacing: 0.2, fontVariant: ["tabular-nums"] },
  /** Default reading text. */
  body: { family: "text", fontSize: 16, lineHeight: 24, fontWeight: "400" },
  /** Field labels, card titles, row titles. */
  label: { family: "text", fontSize: 15, lineHeight: 20, fontWeight: "500" },
  /** Text inside buttons. */
  button: { family: "text", fontSize: 16, lineHeight: 20, fontWeight: "500" },
  /** Secondary lines, helper text. */
  small: { family: "text", fontSize: 14, lineHeight: 20, fontWeight: "400" },
  /** Footnotes, data sources, badges. The smallest size (12pt) in the app. */
  caption: { family: "text", fontSize: 12, lineHeight: 16, fontWeight: "500", letterSpacing: 0 },
} satisfies Record<string, TypeToken>;

export type TypeVariant = keyof typeof type;

/** Monospace face for raw diagnostic output only (the dev device-check report), never for UI text. */
export const monoFamily = { ios: "Menlo", default: "monospace" } as const;

/** Turns a type token into a style that uses the loaded font face (or the system font). */
export function resolveTextStyle(token: TypeToken, fontsLoaded: boolean): TextStyle {
  const { family, ...style } = token;
  if (!fontsLoaded) return style;
  // A custom face already carries its weight. Also passing fontWeight makes Android fake a bolder cut.
  const { fontWeight, ...rest } = style;
  const faces: Partial<Record<FontWeightToken, string>> = fontFaces[family];
  return { ...rest, fontFamily: faces[fontWeight] };
}

// ---------------------------------------------------------------------------------------------------
// Space, size, shape.
// ---------------------------------------------------------------------------------------------------

/** 4-point spacing scale. Tight inside a group, generous between groups. */
export const space = { xxs: 2, xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48, xxxl: 64 } as const;

export const layout = {
  /** Left and right padding of every screen. */
  gutter: space.lg,
  /** Gap between blocks on a screen. */
  sectionGap: space.xl,
  /** Inner padding of a card. */
  cardPadding: 20,
  /** Gap between items inside a card or group. */
  stackGap: space.md,
  /** Gap between a SectionHeader and the list or card it introduces. */
  headingGap: space.sm + space.xs,
} as const;

/**
 * Two shapes and nothing between: containers are square (cards, list groups, the week board), and
 * everything you tap is a pill (buttons, chips, badges, segments). Text fields and sheets get a soft
 * corner so multi-line content still reads as a box.
 */
export const radius = { none: 0, field: 12, sheet: 16, pill: 999 } as const;

export const borderWidth = { thin: 1, thick: 2 } as const;

/** Minimum size of anything tappable, in points (above Apple's 44 and Android's 48 dp). */
export const minTouch = 48;

export const size = {
  /** Height of a standard button or text field. Grows with larger text, never clips. */
  control: 52,
  /** Height of a compact control (pill, badge row); pad with hitSlop to reach minTouch. */
  controlCompact: 40,
  /** Minimum height of a list row. */
  row: 56,
  /** Drawn chevron in list rows. */
  chevron: 8,
  /** Width of the leading column in a list row (a rank), so titles line up. */
  leading: 32,
  /** Minimum height of a tappable tile in a grid (activity picker). */
  tile: 96,
  /** Radio and checkbox marks in choice rows. */
  mark: 22,
  /** Inner dot of a selected radio mark. */
  markDot: 10,
} as const;

// ---------------------------------------------------------------------------------------------------
// Elevation. Flat: layers separate by surface colour alone (soft cloud on white, or lighter greys on
// ink), never by a shadow. Only overlays (sheets, menus) float, and only they cast a shadow.
// ---------------------------------------------------------------------------------------------------
export const elevation = {
  light: {
    flat: { shadow: undefined, outline: false },
    raised: { shadow: undefined, outline: false },
    overlay: { shadow: "0px 8px 32px rgba(17, 17, 17, 0.16)", outline: false },
    /** The selected thumb of a segmented control. */
    thumb: { shadow: undefined, outline: false },
  },
  dark: {
    flat: { shadow: undefined, outline: false },
    raised: { shadow: undefined, outline: false },
    overlay: { shadow: "0px 16px 40px rgba(0, 0, 0, 0.5)", outline: true },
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
  disabledOpacity: 0.42,
  /** Press-in on pills and tiles: a quick, visible squeeze. */
  pressedScale: 0.96,
  /** A bare text label pressed (header items inside the system's own glass button). */
  pressedOpacity: 0.55,
} as const;

/** Durations in ms. Motion is quiet: short, ease-out, never decorative. Honor Reduce Motion. */
export const motion = {
  duration: { instant: 90, fast: 150, base: 220, slow: 320 },
} as const;
