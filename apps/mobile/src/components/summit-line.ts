// Where everything stands on the summit (summit.tsx draws it, and so does the gallery of our artwork), and where a month's winners
// do (moonrise.tsx). Pure, so it is unit-tested.
// The drawings are in design/assets/prints/summit.mjs. A season's place is 400 units across, and so is the page.

export type Side = "left" | "middle" | "right";
export type Place = 1 | 2 | 3;

const WIDE = 400;
/** In a season's place: how far down the highest ledge is, and how tall the place is. */
const CREST = 120;
const TALL = 214;
/** How much lower the second and the third place stand. Equal places stand equally high. */
const LOWER: Record<Place, number> = { 1: 0, 2: 34, 3: 60 };
/** The rock of each ledge: where it begins, and how far down in its drawing one stands on it. */
const ROCK: Record<Side, number> = { left: 0, middle: 130, right: 264 };
const LIP = 14;
/** The sun behind first place. */
const SUN = { r: 58, over: 40 };
/** The pictures: first place is larger. Their lowest twentieth stands in the snow. */
const MARK: Record<Place, number> = { 1: 76, 2: 63, 3: 63 };
const SUNK = 0.05;
/** From both edges of the page to the three columns over the ledges. */
const EDGE = 19;

/** The sky begins this far over the ledges' picture, behind the words, in the page's own color. In points. */
export const SKY = 226;
/** Each ledge's own place. */
export const NATURAL: Record<Side, Place> = { left: 2, middle: 1, right: 3 };

export function summitOf(width: number) {
  const k = width / WIDE;
  return {
    /** Points for each unit of the drawings. */
    k,
    /** Where the season's place ends and only rock is left. */
    base: Math.round(TALL * k),
    sun: { x: width / 2, y: (CREST - SUN.over) * k, r: SUN.r * k },
    edge: EDGE * k,
    /** The upper left corner of a ledge's drawing, for whoever stands on it. */
    rock: (side: Side, place: Place) => ({ x: ROCK[side] * k, y: (CREST + LOWER[place] - LIP) * k }),
    /** A picture on its ledge: how large, and how far down it begins. */
    mark: (place: Place) => ({ size: Math.round(MARK[place] * k), top: (CREST + LOWER[place]) * k - MARK[place] * k * (1 - SUNK) }),
  };
}

/** The stone in front that two or three stand on side by side: where its near edge is in its drawing, and how far over the foot of the picture they stand. */
const STONE = { edge: 21, foot: 26 };

export function shelfOf(width: number, count: number) {
  const k = width / WIDE;
  const floor = (TALL - STONE.foot) * k;
  const size = Math.round((count > 2 ? 70 : 88) * k);
  return { stone: floor - STONE.edge * k, mark: { size, top: floor - size * (1 - SUNK) } };
}

/**
 * Who stands where: the first three places of a board, in its order. Whoever shares a place stands on the next free ledge, as
 * high as the other. A ledge without anybody keeps its own place.
 */
export function ledgesOf<R extends { rank: number | null }>(rows: readonly R[]): { side: Side; place: Place; row: R | null }[] {
  const on: Partial<Record<Side, { place: Place; row: R }>> = {};
  for (const row of rows.filter((r) => r.rank !== null && r.rank <= 3).slice(0, 3)) {
    const place = row.rank as Place;
    const free = (["middle", "left", "right"] as const).filter((side) => !on[side]);
    on[free.find((side) => NATURAL[side] === place) ?? free[0]] = { place, row };
  }
  return (["left", "middle", "right"] as const).map((side) => ({ side, ...(on[side] ?? { place: NATURAL[side], row: null }) }));
}
