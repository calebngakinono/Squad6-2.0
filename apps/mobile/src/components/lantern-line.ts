// Where everything is in a squad's picture (lantern-lake.tsx draws it, and so does the gallery of our artwork). Pure, so it is
// unit-tested. The drawings are in design/assets/prints/lanterns.mjs. The wide ones are 400 units across, and so is the page.

const WIDE = 400;
/** Below the header, in units: the water, and the near shore that the words stand on. */
const SHORE = 133;
const BANK = 174;
/** The cord: how far it hangs through, and how much higher its right end is. */
const SAG = 30;
const RISE = 12;
/** Beyond both edges of the page, where nobody sees its ends. */
const OUT = 8;
/** The sun in the morning, and how far over the water its middle comes: it fills the gap behind the small peak, clear of the lamps. */
const SUN = 39;
const RISEN = 25;

/** How far down in their drawings the far shore and the near one are. */
export const FEET = { range: 124, woods: 26, bank: 58 };
/** Half as wide as each drawing that is placed by its middle. */
export const HALF = { lantern: 18, hook: 8, sign: 24, shine: 32 };

type Point = { x: number; y: number };

/** `header` is how far down a header lies over it, `places` how many lamps and hooks there are. */
export function lakeOf(places: number, { width, header }: { width: number; header: number }) {
  const k = width / WIDE;
  const shore = Math.round(header + SHORE * k);
  const high = header + 2;
  const ends: [Point, Point] = [{ x: -OUT, y: high }, { x: width + OUT, y: high - RISE * k }];
  const middle = { x: width / 2, y: high + (2 * SAG - RISE / 2) * k };
  const hang = (i: number): Point => {
    const t = (i + 0.68) / (places + 0.36);
    const on = (axis: "x" | "y") => (1 - t) ** 2 * ends[0][axis] + 2 * t * (1 - t) * middle[axis] + t ** 2 * ends[1][axis];
    return { x: on("x"), y: on("y") };
  };
  return {
    /** Points for each unit of the drawings. */
    k,
    shore,
    bank: header + BANK * k,
    cord: `M${ends[0].x} ${ends[0].y}Q${middle.x} ${middle.y} ${ends[1].x} ${ends[1].y}`,
    /** The highest point of the cord. */
    top: ends[1].y,
    /** The middle of each lamp's or hook's upper edge. */
    lamps: Array.from({ length: places }, (_, i) => hang(i)),
    /** Where the sun stands once it is up. */
    sun: { x: width / 2, y: shore - RISEN * k, r: SUN * k },
  };
}
