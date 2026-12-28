import { describe, expect, it } from "vitest";
import cases from "./v2-cases.json" with { type: "json" };
import { random, type Random } from "./random.ts";
import { admit, awarded, dayPoints, places, squadAwarded, total, type Session } from "./v2.ts";

const MIN = 60;
const DAY = 86_400;
/** A session on a day (0 = Monday), at an hour, all of it covered by evidence. */
const at = (day: number, minutes: number, more: Partial<Session> = {}, hour = 10): Session => {
  const start = day * DAY + hour * 3600;
  return { start, end: start + minutes * MIN, covered: [[start, start + minutes * MIN]], level: 2, ...more };
};
const sum = (points: Map<number, number>) => [...points.values()].reduce((a, b) => a + b, 0);

describe("the examples in the specification", () => {
  it.each([[19.99, 0], [20, 200], [25, 204], [30, 208], [40, 215], [45, 219], [50, 223], [60, 230], [240, 230]])(
    "a day with %d minutes is worth %d", (minutes, points) => expect(dayPoints(Math.floor(minutes * 60))).toBe(points));

  it("rounds halves up", () => expect([1200 + 40, 1200 + 39].map((s) => dayPoints(s))).toEqual([201, 200]));

  it("the extra 20 points exist but are off", () => {
    expect(dayPoints(120 * MIN)).toBe(230);
    expect([60, 90, 120, 300].map((m) => dayPoints(m * MIN, 20))).toEqual([230, 240, 250, 250]);
  });

  it("two short sessions add up: 25 + 25 minutes is 223", () => expect(total([at(0, 25), at(0, 25, {}, 18)])).toBe(223));

  it("a perfect week is worth 1,150, with nothing for the seventh day", () => {
    const week = places([0, 1, 2, 3, 4, 5, 6].map((d) => at(d, 60)));
    expect([...week.values()].map((v) => v.place)).toEqual(["full", "full", "full", "full", "half", "half", "none"]);
    expect(total([0, 1, 2, 3, 4, 5, 6].map((d) => at(d, 60)))).toBe(1150);
  });

  it("Ana leaves on Wednesday evening: the squad keeps 657, she keeps 1,145", () => {
    const ana = [30, 45, 60, 60, 60, 60, 60].map((m, d) => at(d, m));
    expect(Object.fromEntries(awarded(ana))).toEqual({ 1: 110, 2: 230, 3: 230, 4: 230, 5: 230, 6: 115 });
    expect(total(ana)).toBe(1145);
    expect(Object.fromEntries(squadAwarded(ana, -DAY, 2 * DAY + 20 * 3600))).toEqual({ 0: 208, 1: 219, 2: 230 });
  });

  it("Ben joins on Thursday: he counts for the squad from Monday", () => {
    const ben = [3, 4, 5, 7, 8].map((d) => at(d, 60));
    expect(sum(awarded(ben))).toBe(1150);
    expect(Object.fromEntries(squadAwarded(ben, 3 * DAY + 8 * 3600, Infinity))).toEqual({ 7: 230, 8: 230 });
  });

  it("evidence that arrived late counts two days a week", () =>
    expect(total([0, 1, 2, 3].map((d) => at(d, 60, { level: 1 })))).toBe(460));

  it("a session starting within 30 minutes of yesterday's stays with yesterday", () => {
    const late = at(0, 50, {}, 23); // 23:00 to 23:50
    const next = (gap: number): Session => ({ ...at(1, 30), start: late.end + gap * MIN, end: late.end + (gap + 30) * MIN, covered: [[late.end + gap * MIN, late.end + (gap + 30) * MIN]] });
    expect([...places([late, next(29)]).keys()]).toEqual([0]);
    expect([...places([late, next(30)]).keys()]).toEqual([0, 1]);
  });

  it("a session needs 10 counted minutes to help its day", () => {
    expect(total([at(0, 15), at(0, 9, {}, 18)])).toBe(0);
    expect(total([at(0, 15), at(0, 10, {}, 18)])).toBe(204);
  });

  it("no more than eight people a season, and returning takes no second place", () => {
    const used = new Set(["a", "b", "c", "d", "e", "f"]);
    expect(admit(used, ["a", "b", "g", "h", "i"])).toEqual(["a", "b", "g", "h"]);
    expect(admit(used, ["i", "a", "g"])).toEqual(["a", "g"]);
    expect(used.size).toBe(8);
  });
});

describe("the approved Python model", () => {
  it(`gives the same places and points in ${cases.length} histories`, () => {
    for (const [i, c] of cases.entries()) {
      const sessions = c.s.map(([start, end, level, flat]) => {
        const f = flat as number[];
        const covered: [number, number][] = [];
        for (let k = 0; k < f.length; k += 2) covered.push([f[k]!, f[k + 1]!]);
        return { start, end, level, covered } as Session;
      });
      const got = Object.fromEntries([...places(sessions)].map(([d, v]) => [d, [v.points, v.place]]));
      expect(got, `case ${i}`).toEqual(c.days);
      expect(Object.fromEntries(squadAwarded(sessions, c.joined, c.left)), `case ${i}, squad`).toEqual(c.squad);
    }
  });
});

const HISTORIES = Number(process.env.HISTORIES ?? 500);
const SEED = Number(process.env.SEED ?? 20261223);
/** Runs a property on random histories; a failure prints the seed that repeats it. */
const holds = (name: string, property: (r: Random) => boolean) =>
  it(name, () => {
    for (let k = 0; k < HISTORIES; k++) if (!property(random(SEED + k))) throw new Error(`Fails for SEED=${SEED + k} HISTORIES=1`);
  });
const session = (r: Random, day = r.int(0, 13)): Session => {
  const start = day * DAY + r.pick([r.int(300, 1300), r.int(0, 200), r.int(1300, 1439)]) * MIN;
  const length = r.pick([r.int(300, 1800), r.int(1200, 5400), r.int(1200, 14_400)]);
  const cut = r.int(0, length);
  const covered: [number, number][] = r.chance(0.7) ? [[start, start + length]] : [[start, start + cut], [start + r.int(cut, length), start + length]];
  return { start, end: start + length, covered, level: r.pick([0, 1, 2, 2, 2, 3, 4]) };
};
const history = (r: Random) => Array.from({ length: r.int(1, 22) }, () => session(r));
const apart = (x: Session, all: Session[]) => all.every((s) => x.start - s.end >= 1800 || s.start - x.end >= 1800);

describe(`properties, ${HISTORIES} random histories each`, () => {
  holds("a week is never worth more than 1,150", (r) => {
    const points = awarded(history(r));
    return [0, 1, 2].every((w) => sum(new Map([...points].filter(([d]) => Math.floor(d / 7) === w))) <= 1150);
  });
  holds("adding a workout never lowers the total", (r) => {
    const s = history(r), x = session(r);
    return !apart(x, s) || total([...s, x]) >= total(s);
  });
  holds("arrival order does not matter", (r) => {
    const s = history(r);
    return JSON.stringify([...places(s)]) === JSON.stringify([...places(r.shuffle(s))]);
  });
  holds("the same workout from a second app adds nothing", (r) => {
    const s = history(r);
    return total([...s, { ...r.pick(s) }]) === total(s);
  });
  holds("cutting one workout in two never pays, whatever the pause", (r) => {
    const m = r.int(20, 240), k = r.int(1, m - 1), pause = r.pick([5, 35, 200, 400]);
    const second = at(0, m - k), shift = (k + pause) * MIN;
    const moved: Session = { ...second, start: second.start + shift, end: second.end + shift, covered: [[second.start + shift, second.end + shift]] };
    return total([at(0, k), moved]) <= total([at(0, m)]);
  });
  holds("a better device changes nothing", (r) => {
    const s = history(r);
    return total(s.map((x) => ({ ...x, level: x.level >= 2 ? 4 : x.level }))) === total(s);
  });
  holds("days of a closed season never change, and hold their places", (r) => {
    const s = history(r), cut = r.int(1, 13);
    const locked = new Map([...places(s)].filter(([d]) => d < cut));
    const after = places([...s, session(r), session(r)], locked);
    const count = (w: number, place: string) => [...after].filter(([d, v]) => Math.floor(d / 7) === w && v.place === place).length;
    return [...locked].every(([d, v]) => JSON.stringify(after.get(d)) === JSON.stringify(v)) && [0, 1].every((w) => count(w, "full") <= 4 && count(w, "half") <= 2);
  });
  holds("training after leaving never changes what the old squad has", (r) => {
    const s = history(r), left = r.int(0, 13) * DAY + r.int(0, DAY - 1), x = session(r, 14);
    return JSON.stringify([...squadAwarded(s, 0, left)]) === JSON.stringify([...squadAwarded([...s, x], 0, left)]);
  });
  holds("two squads together never get more than the athlete earned", (r) => {
    const s = history(r), left = r.int(0, 13) * DAY + 42_000, joined = left + r.int(0, 3) * DAY;
    return sum(squadAwarded(s, 0, left)) + sum(squadAwarded(s, joined, Infinity)) <= total(s);
  });
});
