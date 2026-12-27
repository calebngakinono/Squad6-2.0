// Where the weeks of a season stand as mountains, with its sun and a cup that was won in it (season-range.tsx draws them, and so
// does the gallery of our artwork). Pure, so it is unit-tested. The mountains are the ones of a workout
// (design/assets/prints/workout.mjs), and the land they stand in is 400 units across (prints/season.mjs).

export type WeekMountain = {
  /** Which week, and which of the drawings stands for it. */
  index: number;
  shape: number;
  /** Where the origin of its drawing (120 x 100) goes, and how much that is stretched. Mirrored below 0. */
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
};

export type Range = { mountains: WeekMountain[]; sun: { x: number; y: number; r: number } };

type Space = {
  width: number;
  /** Where the mountains have their feet, and how much free sky there is over that. */
  feet: number;
  room: number;
};

const LAND = 400;
const WIDE = 120;
const HIGH = 100;
/** How far along each drawing its main summit is. */
const SUMMITS = [56, 70, 46, 74, 80, 60, 50, 66];
/** Workouts that make a week as high as it can be. A better week raises the measure for all. The server does the same for a post. */
const FULL = 3;
/** Even one workout is a hill to be seen. */
const HILL = 0.2;
/** The sun as a share of the best week's height, and how far below that summit its middle is, as a share of its radius. */
const SUN = 0.4;
const BEHIND = 0.35;
/** It keeps this far away from both edges, as a share of its radius, and so many units from the words over it. */
const MARGIN = 1.3;
const CLEAR = 6;
/** The height of the best week and the sun over it, as a share of that height. */
const WHOLE = 1 + SUN * (1 - BEHIND);
/** The first week and the last one stand a little away from the edges, or half of their mountains would be cut off. */
const INSET = 14;

/** How far from the left something of the season is, where `share` is 0 at the beginning of its first week and 1 at the end of its last. */
export const acrossOf = (width: number, share: number) => (width / LAND) * (INSET + (LAND - 2 * INSET) * share);

/** How high each week is, in percent of the best one, from its workouts. */
export function heightsOf(weeks: readonly number[]): number[] {
  const best = Math.max(FULL, ...weeks);
  return weeks.map((workouts) => Math.round((100 * workouts) / best));
}

/**
 * One mountain for every week with a workout, from back to front: the lower ones stand in front, so none disappears. `heights`
 * begins with the season's first week, and `all` is how many it has: what is still to come stays open land. The sun is behind the
 * best week, the last one if there are several, and each of the others is lit from the side it is on. Without a workout there is
 * nothing.
 */
export function rangeOf(heights: readonly number[], all: number, { width, feet, room }: Space): Range | null {
  const best = Math.max(0, ...heights);
  if (best === 0) return null;
  const tall = Math.max(0, room - (CLEAR * width) / LAND) / WHOLE;
  const peak = heights.lastIndexOf(best);
  const count = Math.max(all, heights.length);
  const place = width / count;
  const middle = (index: number) => acrossOf(width, (index + 0.5) / count);
  const high = (height: number) => tall * (HILL + ((1 - HILL) * height) / 100);
  const mountains = heights
    .map((height, index) => ({ height, index }))
    .filter(({ height }) => height > 0)
    .map(({ height, index }) => {
      const scaleY = high(height) / HIGH;
      // They overlap like a range does, and none is a needle.
      const scaleX = Math.max(scaleY * 0.8, (place * 2.2) / WIDE) * (index > peak ? -1 : 1);
      const shape = index % SUMMITS.length;
      return { index, shape, x: middle(index) - SUMMITS[shape] * scaleX, y: feet - HIGH * scaleY, scaleX, scaleY };
    })
    .sort((a, b) => b.scaleY - a.scaleY);
  const r = tall * SUN;
  const edge = r * MARGIN;
  return { mountains, sun: { x: Math.min(width - edge, Math.max(edge, middle(peak))), y: feet - high(best) + r * BEHIND, r } };
}

/** A cup's drawing is 120 by 150 and its foot ends 104 down. In the land it is this wide, with its middle here and its foot below the mountains'. */
const CUP = { wide: 190, tall: 150 / 120, foot: 104 / 120, middle: 78, below: 58 };
/** With less room than this it is smaller. */
const CUP_ROOM = 184;

/** A cup in front of them, on the side the sun is not. Its drawing has its light on the left, so it is mirrored where the sun is on the right. */
export function cupIn({ width, feet, room }: Space, sun: number) {
  const k = width / LAND;
  const wide = CUP.wide * k * Math.min(1, room / (CUP_ROOM * k));
  const right = sun > width / 2;
  return { left: (right ? CUP.middle * k : width - CUP.middle * k) - wide / 2, top: feet + CUP.below * k - wide * CUP.foot, width: wide, height: wide * CUP.tall, mirrored: right };
}
