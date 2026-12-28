import { formatDuration } from "../workout/machine";

// How a post looks where its words and pictures decide it. The composer shows the same while it is being written. Pure, so it is
// unit-tested.

/** The tallest and the widest shape a photo or a video is shown in. */
const TALLEST = 4 / 5;
const WIDEST = 16 / 9;

/** Width by height: its own shape, as far as it isn't taller or wider than these. */
export const shapeOf = (width?: number | null, height?: number | null) => Math.min(WIDEST, Math.max(TALLEST, width && height ? width / height : 4 / 3));

/** Up to here words that stand on their own are said a little louder. */
const SHORT = 100;
const LINES = 3;
export const isStatement = (words: string) => words.length <= SHORT && words.split("\n").length <= LINES;

/** How long a video is, like 0:12. */
export const lengthOf = (seconds: number) => formatDuration(Math.round(seconds));
