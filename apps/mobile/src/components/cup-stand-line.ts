// Where everything is in front of a season's landscape with its cup (cup-stand.tsx draws it, and so does the gallery of our
// artwork). Pure, so it is unit-tested. The page is 400 units across, like the rock (design/assets/prints/summit.mjs).

const WIDE = 400;
/** How tall the picture is under its words, and how far its sky goes up behind them. */
const TALL = 244;
const BEHIND = 74;
/** The rock lies at its foot. This far down in its drawing is the flat place. */
const ROCK = 98;
const FLAT = 21.5;
/** The cup's drawing is 120 by 150 and its foot ends 104 down. On the rock it is this wide, with its middle here. */
const CUP = { wide: 204, middle: 108, foot: 104 / 120 };
/** Where on the page the sun of every landscape is. */
const SUN = 0.73;

/** `sun`: where it stands in the landscape itself, as a share of its width. */
export function standOf(width: number, sun: number) {
  const k = width / WIDE;
  // Every landscape is twice as wide as it is tall.
  const height = (TALL + BEHIND) * k;
  return {
    /** Points for each unit of the drawings. */
    k,
    tall: Math.round(TALL * k),
    land: { top: -BEHIND * k, left: SUN * width - sun * 2 * height, width: 2 * height, height },
    rock: { top: (TALL - ROCK) * k, height: ROCK * k },
    cup: { top: (TALL - ROCK + FLAT - CUP.wide * CUP.foot) * k, left: (CUP.middle - CUP.wide / 2) * k, width: CUP.wide * k, height: CUP.wide * 1.25 * k },
  };
}
