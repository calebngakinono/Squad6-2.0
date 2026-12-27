// Where everything is on the mantel of a trophy cabinet (mantel.tsx draws it): the cups side by side on one stone shelf, and behind
// them the landscapes of the seasons they were won in, each cut off from the next along one slanted line. Pure, so it is
// unit-tested. A page is 400 units across, like the stone (design/assets/prints/summit.mjs).

const WIDE = 400;
/** How tall the picture is under the words, and how far its sky goes up behind them. */
const TALL = 193;
const BEHIND = 74;
/** The landscapes are as large as behind a champion's cup (cup-stand-line.ts), and twice as wide as they are tall. */
const LAND = 318;
/** Where on the stone the cups stand, from the foot of the picture. This far down in its drawing is that line. */
const FLOOR = 26;
const EDGE = 21;
/** The cuts lean like the page's own italics. */
const LEAN = 12;
const [TAN, COS, SIN] = [Math.tan, Math.cos, Math.sin].map((f) => f((LEAN * Math.PI) / 180));
/** A cup's drawing is 120 by 150 with its foot 104 down, and a good fifth of it is air on both sides. */
const CUP = { ratio: 150 / 120, foot: 104 / 120, wide: 1.28, most: 204 };
/** This many cups at once at most, or fewer in large text. If there are more, the last one in sight is cut off, and so shows it. */
const AT_ONCE = { most: 3, more: 3.4, large: 2.4 };

type Box = { left: number; top: number; width: number; height: number };

/** `seasons`: how many cups each has, and where the sun stands in its landscape, as a share of the width. */
export function mantelOf(width: number, seasons: readonly { cups: number; sun: number }[], large = false) {
  const k = width / WIDE;
  const count = seasons.reduce((sum, { cups }) => sum + cups, 0);
  const fits = count <= (large ? 2 : AT_ONCE.most);
  const pitch = fits ? width / count : width / (large ? AT_ONCE.large : AT_ONCE.more);
  const total = pitch * count;
  const tall = (TALL + BEHIND) * k;
  const floor = tall - FLOOR * k;
  const cupWidth = Math.min(CUP.most * k, pitch * CUP.wide);
  /** How far right of its place on the floor a cut is at this height. */
  const lean = (y: number) => (floor - y) * TAN;

  let done = 0;
  const panels = seasons.map(({ cups, sun }, i) => {
    const [from, to] = [done * pitch, (done + cups) * pitch];
    done += cups;
    // The first and the last go on over the edge of the page, so that no cut shows there.
    const x1 = i === 0 ? -lean(0) - 2 : from;
    const x2 = i === seasons.length - 1 ? total - lean(tall) + 2 : to;
    const box: Box = { width: (x2 - x1) * COS, height: tall / COS + (x2 - x1) * SIN, left: 0, top: 0 };
    box.left = (x1 + x2) / 2 + lean(tall / 2) - box.width / 2;
    box.top = (tall - box.height) / 2;
    // Its sun is between its own cups, or further right where the landscape would end too soon.
    const land = { width: 2 * LAND * k, height: LAND * k, top: 0, left: 0 };
    land.left = Math.max((from + to) / 2 - sun * land.width, Math.min(total, x2 + lean(0)) - land.width);
    return { box, land, stone: { left: Math.max(0, x1 + lean(tall)), right: Math.min(total, x2 + lean(floor - EDGE * k)) } };
  });

  return {
    /** Points for each unit of the drawings. */
    k,
    lean: LEAN,
    /** The picture with the sky behind the words, and that part alone. */
    tall,
    behind: BEHIND * k,
    /** Every cup has as much room. Together they are wider than the page if they don't fit. */
    pitch,
    total,
    panels,
    /** The cuts, from the top of the picture to its foot. */
    cuts: seasons.slice(1).map((_, i) => {
      const at = seasons.slice(0, i + 1).reduce((sum, { cups }) => sum + cups, 0) * pitch;
      return [at + lean(0), at + lean(tall)] as const;
    }),
    /** The stone's drawing begins here, and is this wide until it repeats. */
    stone: { top: floor - EDGE * k, tile: WIDE * k },
    floor,
    /** A cup in its own place. */
    cup: { left: (pitch - cupWidth) / 2, top: floor - cupWidth * CUP.foot, width: cupWidth, height: cupWidth * CUP.ratio },
  };
}
