// Where the mountains of a workout stand (sunrise.tsx draws them): one for every exercise, left to right in the order of
// the plan, as high as it has sets. Pure, so it is unit-tested.

/** An exercise: how many sets it has, and how many of them are logged. */
export type Climb = { sets: number; done: number };

/** The exercises of a workout that is over, by how many sets each had. */
export const allDone = (sets: readonly number[] = []): Climb[] => sets.map((n) => ({ sets: n, done: n }));

export type Mountain = {
  /** Which exercise, and which of the drawings stands for it. */
  index: number;
  shape: number;
  /** Its top left corner, and how much the drawing (120 x 100) is stretched. */
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  /** How far down the light has come: 0 for none of it, 1 for all. */
  light: number;
};

export const SHAPES = 8;
const WIDE = 120;
const HIGH = 100;
/** Sets that make a mountain as high as it can be. An exercise with more raises the measure for all. */
const FULL = 4;
/** No two next to each other are quite the same height, even with the same sets. */
const UNEVEN = [1, 0.88, 0.95, 0.84, 0.98, 0.9, 0.93, 0.86];

/** The range from back to front: the lower ones stand in front, so none disappears. `floor` is where their feet are. */
export function rangeOf(climbs: readonly Climb[], { width, floor, tall }: { width: number; floor: number; tall: number }): Mountain[] {
  const most = Math.max(FULL, ...climbs.map((c) => c.sets));
  const room = width / Math.max(1, climbs.length);
  return climbs
    .map(({ sets, done }, index) => {
      const scaleY = (tall * (0.5 + (0.5 * Math.max(1, sets)) / most) * UNEVEN[index % UNEVEN.length]) / HIGH;
      // They overlap like a range does: about twice as wide as their place, yet neither flat nor needles.
      const scaleX = Math.min(scaleY * 1.75, Math.max(scaleY * 0.85, (room * 1.95) / WIDE));
      return {
        index,
        shape: index % SHAPES,
        x: room * (index + 0.5) - (WIDE * scaleX) / 2,
        y: floor - HIGH * scaleY,
        scaleX,
        scaleY,
        light: sets > 0 ? Math.min(1, done / sets) : 0,
      };
    })
    .sort((a, b) => b.scaleY - a.scaleY);
}

/** The jagged edge the light comes down to, falling to the right like every slope that faces the sun. */
const EDGE = [[-30, -6], [-8, -4.4], [8, -7.6], [24, -1.4], [41, -3.8], [58, 1.8], [74, -0.8], [92, 4.6], [110, 2], [128, 6.6], [150, 5]] as const;

/** The part of a mountain's drawing the light has reached, from the top down to `to`, as a path to cut it out with. */
export function lightPath(to: number): string {
  const foot = to >= 1 ? [[-30, HIGH + 10], [150, HIGH + 10]] : EDGE.map(([x, y]) => [x, Math.round((HIGH * to + y) * 10) / 10]);
  return `M${[[-30, -10], [150, -10], ...[...foot].reverse()].map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}
