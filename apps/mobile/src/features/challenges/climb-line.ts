// Where the mountains of the week stand (climb.tsx draws them, and so does the gallery of our artwork): one for every level, left
// to right, each higher than the one before. Pure, so it is unit-tested. The wide drawings are 400 units across, and so is the page.

const WIDE = 400;
/** Below the header, in units: where the words begin. The squad's picture has them there too (components/lantern-line.ts), so
 * nothing moves when one takes the other's place. */
const WORDS = 174;
/** Room for the names at their feet, in points. */
const NAMES = 32;
/** Room over the highest of them, in points. */
const CLEAR = 4;
/** How high the first one is, as a share of the last. */
const LOW = 0.56;
/** The drawings (design/assets/prints/workout.mjs), 120 by 100 units: which of them stands for a level, the lowest first. */
const SHAPES = [1, 2, 6, 4] as const;
const DRAWN = { width: 120, height: 100 };

export type Peak = {
  /** The number of its drawing. */
  shape: (typeof SHAPES)[number];
  /** Its box, and how much the drawing is stretched to fill it. */
  x: number;
  y: number;
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
};

/** `header` is how far down a header lies over the picture. */
export function climbOf(levels: number, { width, header }: { width: number; header: number }) {
  const k = width / WIDE;
  const words = header + WORDS * k;
  const floor = Math.round(words - NAMES);
  const tall = floor - header - CLEAR;
  const room = width / Math.max(1, levels);
  const peaks = Array.from({ length: levels }, (_, i): Peak => {
    const step = levels > 1 ? i / (levels - 1) : 1;
    const high = Math.round(tall * (LOW + (1 - LOW) * step));
    // They overlap like a range does, yet none gets flat or becomes a needle.
    const wide = Math.round(Math.min(high * 1.95, Math.max(high * 1.3, room * (1.12 + 0.3 * step))));
    return { shape: SHAPES[i % SHAPES.length], x: Math.round(room * (i + 0.5) - wide / 2), y: floor - high, width: wide, height: high, scaleX: wide / DRAWN.width, scaleY: high / DRAWN.height };
  });
  return {
    /** Points for each unit of the wide drawings. */
    k,
    floor,
    words,
    peaks,
  };
}
