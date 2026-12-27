// Small text helpers shared by the app and the web.

/**
 * The separator between parts of one line ("Las Vegas, Nevada ∙ 1 of 6 members").
 *
 * It is U+2219 (∙), not the usual middle dot U+00B7 (·). Overpass, the app's reading face, classes
 * U+00B7 as a mark glyph with no width, so the dot sat inside the space after it and stuck to the
 * next word ("Nevada ·1"). U+2219 is drawn the same size (450 units wide) and takes its own space.
 */
export const SEP = " ∙ ";

/** A line as it should be read aloud. A screen reader would say the dot by its name, "bullet operator". */
export const spoken = (line: string): string => line.replaceAll(SEP, ", ");

/** Names in a sentence: "Monday", "Monday and Friday", "Monday, Wednesday and Friday". */
export const andList = (names: readonly string[]): string =>
  names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : (names[0] ?? "");

/** Joins the parts that exist with SEP, skipping empty ones. */
export function joinParts(...parts: (string | null | undefined | false)[]): string {
  return parts.filter((p): p is string => typeof p === "string" && p.length > 0).join(SEP);
}

/** Keeps "Runner-up" on one line: a line would break behind its hyphen. Only for words on the screen, not for a label. */
export const unbroken = (words: string): string => words.replaceAll("-", "\u2060-\u2060");
