// Reference model of scoring v2, written from the approved specification (docs/scoring-v2/specification.md) and never
// from the SQL: if both came from the same code they would share the same mistakes. Used by tests only. The points
// people get are always calculated by the database.
//
// Times are whole seconds since Monday 00:00 of week 0, in the athlete's home time zone. All arithmetic is on whole
// numbers, so there is nothing to round except where the specification says so.

const MINUTE = 60;
const DAY = 86_400;

/** 0 saved, 1 basic, 2 standard, 3 enhanced, 4 high. Above basic, the level never changes points. */
export type Level = 0 | 1 | 2 | 3 | 4;
export type Interval = readonly [from: number, to: number];
export type Session = {
  start: number;
  end: number;
  /** The unpaused stretches that evidence covers. */
  covered: readonly Interval[];
  level: Level;
};
export type Place = "full" | "half" | "none";
/** What a day is worth, and which place it takes in its week. */
export type DayResult = { points: number; place: Place };

const MIN_SESSION = 10 * MINUTE;
const MIN_DAY = 20 * MINUTE;
const TOP_DAY = 60 * MINUTE;
const MIDNIGHT_GAP = 30 * MINUTE;
const FULL_DAYS = 4;
const HALF_DAYS = 2;
const BASIC_DAYS = 2;
const PEOPLE_PER_SEASON = 8;

/** Seconds covered by at least one of the intervals, so overlapping records count once. */
export function unionSeconds(intervals: readonly Interval[]): number {
  let total = 0;
  let reached = -Infinity;
  for (const [from, to] of [...intervals].sort((a, b) => a[0] - b[0])) {
    if (to <= reached) continue;
    total += to - Math.max(from, reached);
    reached = to;
  }
  return total;
}

/** Section 3. secondTierMax is 0 at launch: the extra points for minutes 60 to 120 are built but switched off. */
export function dayPoints(seconds: number, secondTierMax = 0): number {
  if (seconds < MIN_DAY) return 0;
  // 30 x (min(M, 60) - 20) / 40 + secondTierMax x (min(M, 120) - 60) / 60, in seconds over a common 7,200.
  const first = 90 * (Math.min(seconds, TOP_DAY) - MIN_DAY);
  const second = 2 * secondTierMax * Math.max(0, Math.min(seconds, 2 * TOP_DAY) - TOP_DAY);
  return 200 + Math.floor((first + second + 3600) / 7200);
}

/** Section 5: what a place pays. Halves round up. */
export const placePoints = ({ points, place }: DayResult): number =>
  place === "full" ? points : place === "half" ? Math.floor((points + 1) / 2) : 0;

/**
 * Section 2: which day each session belongs to. A session starting within 30 minutes of one that belongs to the day
 * before stays with that day. Sessions without evidence take part, so late evidence never moves a workout to another day.
 */
function byDay(sessions: readonly Session[]): Map<number, Session[]> {
  const days = new Map<number, Session[]>();
  let chainDay = -Infinity;
  let chainEnd = -Infinity;
  for (const s of [...sessions].sort((a, b) => a.start - b.start || a.end - b.end)) {
    let day = Math.floor(s.start / DAY);
    if (chainDay === day - 1 && s.start - chainEnd < MIDNIGHT_GAP) day = chainDay;
    chainEnd = day === chainDay ? Math.max(chainEnd, s.end) : s.end;
    chainDay = day;
    days.set(day, [...(days.get(day) ?? []), s]);
  }
  return days;
}

/** Section 5 for one week: best days first; equal points, earlier date first. taken: places held by a closed season. */
function weekPlaces(days: { day: number; points: number; basic: boolean }[], taken: readonly Place[]): Map<number, Place> {
  let full = FULL_DAYS - taken.filter((p) => p === "full").length;
  let half = HALF_DAYS - taken.filter((p) => p === "half").length;
  let basic = 0;
  const out = new Map<number, Place>();
  for (const d of [...days].sort((a, b) => b.points - a.points || a.day - b.day)) {
    let place: Place = "none";
    if (!d.basic || basic < BASIC_DAYS) {
      if (full > 0) {
        place = "full";
        full--;
      } else if (half > 0) {
        place = "half";
        half--;
      }
    }
    if (place !== "none" && d.basic) basic++;
    out.set(d.day, place);
  }
  return out;
}

/**
 * Every qualifying day, in date order. locked: days of a closed season, which keep their result and their places.
 * counts: which sessions to use (a squad only gets some); a session's day is decided on the whole timeline first.
 */
export function places(
  sessions: readonly Session[],
  locked: ReadonlyMap<number, DayResult> = new Map(),
  counts: (day: number, session: Session) => boolean = () => true,
): Map<number, DayResult> {
  const weeks = new Map<number, { day: number; points: number; basic: boolean }[]>();
  for (const [day, all] of byDay(sessions)) {
    if (locked.has(day)) continue;
    const used = all.filter((s) => s.level >= 1 && unionSeconds(s.covered) >= MIN_SESSION && counts(day, s));
    const points = dayPoints(unionSeconds(used.flatMap((s) => s.covered)));
    if (points === 0) continue;
    const basic = unionSeconds(used.filter((s) => s.level >= 2).flatMap((s) => s.covered)) < MIN_DAY;
    const week = Math.floor(day / 7);
    weeks.set(week, [...(weeks.get(week) ?? []), { day, points, basic }]);
  }
  const out = new Map(locked);
  for (const [week, days] of weeks) {
    const taken = [...locked].filter(([d]) => Math.floor(d / 7) === week).map(([, v]) => v.place);
    const placed = weekPlaces(days, taken);
    for (const { day, points } of days) out.set(day, { points, place: placed.get(day)! });
  }
  return new Map([...out].sort((a, b) => a[0] - b[0]));
}

const paid = (days: Map<number, DayResult>): Map<number, number> =>
  new Map([...days].map(([day, v]) => [day, placePoints(v)] as const).filter(([, points]) => points > 0));

/** The athlete's own points per day. */
export const awarded = (sessions: readonly Session[], locked?: ReadonlyMap<number, DayResult>) => paid(places(sessions, locked));

export const total = (sessions: readonly Session[], locked?: ReadonlyMap<number, DayResult>): number =>
  [...awarded(sessions, locked).values()].reduce((a, b) => a + b, 0);

/**
 * Section 6: what one member brings a squad. The weekly rule, applied only to days from the first Monday 00:00 at or
 * after joining and to sessions started before leaving.
 */
export function squadAwarded(sessions: readonly Session[], joined: number, left: number): Map<number, number> {
  const firstDay = Math.ceil(joined / (7 * DAY)) * 7;
  return paid(places(sessions, new Map(), (day, s) => day >= firstDay && s.start < left));
}

/** Section 6: who of a week's members (in order of joining) counts for the squad. Remembers new people in `used`. */
export function admit(used: Set<string>, members: readonly string[]): string[] {
  return members.filter((m) => {
    if (!used.has(m) && used.size >= PEOPLE_PER_SEASON) return false;
    used.add(m);
    return true;
  });
}
