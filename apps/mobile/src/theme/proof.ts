// A first proof: a print in one ink, before its colors are on it. The app draws the large ones, and design/assets makes the
// ready-made ones from the same few lines, so this file imports nothing.

type Rgb = readonly number[];

/** The one ink on a theme's paper: how it prints what is dark, and what is light. */
export type ProofInks = readonly [dark: string, light: string];

export const proofInksOn = ({ surface, surfaceRaised, textMuted }: { surface: string; surfaceRaised: string; textMuted: string }): ProofInks =>
  lightness(channels(surface)) < 0.5 ? [surfaceRaised, textMuted] : [mix(textMuted, surface, 0.35), surface];

/** A color of the finished print, in the proof's ink. */
export const inProof = (color: string, [dark, light]: ProofInks): string => mix(dark, light, shareOf(channels(color)));

/** How much of the light ink a color gets, 0 to 1. The darkest tones have none, so the paper stays quiet. */
export const shareOf = (rgb: Rgb): number => Math.min(1, Math.max(0, lightness(rgb) - 0.1) * 1.1);

export const channels = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** How light a color is, 0 to 1. */
const lightness = ([r, g, b]: Rgb): number => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** The color `share` of the way from one to the other. */
function mix(from: string, to: string, share: number): string {
  const end = channels(to);
  return `#${channels(from).map((v, i) => Math.round(v + (end[i] - v) * share).toString(16).padStart(2, "0")).join("")}`;
}
