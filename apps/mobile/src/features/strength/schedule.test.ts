import { describe, expect, it } from "vitest";
import { comingDays, comingSessions, dayLine, dayName, programDay, RETURNING_AFTER_DAYS, suggestedWeekdays } from "./schedule";

// Mon/Wed/Fri, set up on Monday 14 December 2026 at 7am (local time).
const MWF = [1, 3, 5];
const at = (day: number, hour = 18) => new Date(2026, 11, 14 + day, hour).getTime();
const now = (day: number, hour = 20) => new Date(2026, 11, 14 + day, hour);
const setupAt = at(0, 7);
const day = (d: number, finishes: number[], weekdays: number[] | undefined = MWF) => programDay({ weekdays, finishes, setupAt, now: now(d) });

describe("where the week stands", () => {
  it("starts with the first session", () => {
    expect(day(0, []).kind).toBe("first");
    expect(dayLine(day(0, []), "Full body A", now(0))).toBe("Your first session: Full body A");
  });

  it("is done for today once a session is finished today", () => {
    const d = day(0, [at(0)]);
    expect(d.kind).toBe("done");
    expect(dayLine(d, "Full body B", now(0))).toBe("Done for today. Full body B is on Wednesday");
  });

  it("is a rest day between training days, naming the next one", () => {
    const d = day(1, [at(0)]);
    expect(d.kind).toBe("rest");
    expect(dayLine(d, "Full body B", now(1))).toBe("Rest day. Full body B is tomorrow");
    expect(dayLine(day(5, [at(0), at(2), at(4)]), "Full body A", now(5))).toBe("Rest day. Full body A is on Monday");
  });

  it("trains on a scheduled day", () => {
    expect(day(2, [at(0)]).kind).toBe("train");
  });

  it("notices a missed day and never skips the session", () => {
    const d = day(5, [at(0), at(2)]); // Saturday; Friday was missed
    expect(d.kind).toBe("missed");
    expect(d.missed).toEqual([5]);
    expect(dayLine(d, "Full body C", now(5))).toBe("Missed Friday: no problem. Pick up with Full body C");
  });

  it("welcomes someone back after a break", () => {
    const d = programDay({ weekdays: MWF, finishes: [at(-30)], setupAt: at(-60), now: now(0) });
    expect(d.kind).toBe("returning");
    expect(d.daysSinceLast).toBe(30);
    expect(dayLine(d, "Upper A", now(0))).toBe("Welcome back. It's been 30 days, so ease in with Upper A");
    expect(programDay({ weekdays: MWF, finishes: [at(-RETURNING_AFTER_DAYS + 1)], setupAt: at(-60), now: now(0) }).kind).not.toBe("returning");
  });

  it("treats any day as a training day without chosen weekdays (setups from before they were asked)", () => {
    expect(day(1, [at(0)], []).kind).toBe("train");
    expect(day(1, [at(0)], []).nextWeekday).toBeNull();
  });

  it("counts gym workouts trained before the program as history, not as the first session", () => {
    expect(day(0, [at(-3)]).kind).toBe("first");
  });
});

describe("suggested days", () => {
  it("spreads the training days out", () => {
    expect(suggestedWeekdays(2)).toEqual([1, 4]);
    expect(suggestedWeekdays(3)).toEqual([1, 3, 5]);
    expect(suggestedWeekdays(9)).toHaveLength(7);
  });
});

describe("the coming training days", () => {
  const dates = (d: number, more: Partial<Parameters<typeof comingDays>[0]> = {}) =>
    comingDays({ weekdays: MWF, count: 3, finishes: [], now: now(d), ...more }).map((x) => x.getDate());

  it("starts today on a training day, and with the next one on a rest day", () => {
    expect(dates(0)).toEqual([14, 16, 18]);
    expect(dates(1)).toEqual([16, 18, 21]);
  });

  it("starts with the next training day once today is done", () => {
    expect(dates(0, { finishes: [now(0, 7).getTime()] })).toEqual([16, 18, 21]);
    expect(dates(0, { finishes: [now(-3, 23).getTime()] })).toEqual([14, 16, 18]); // another day's workout
  });

  it("goes round the week for more sessions than days", () => {
    expect(dates(4, { count: 4 })).toEqual([18, 21, 23, 25]);
  });

  it("has no dates when any day will do", () => {
    expect(dates(0, { weekdays: [] })).toEqual([]);
    expect(dates(0, { weekdays: undefined })).toEqual([]);
  });

  it("crosses the change to and from summer time without skipping a day", () => {
    const spring = comingDays({ weekdays: [0, 1, 2, 3, 4, 5], count: 4, finishes: [], now: new Date(2027, 2, 13, 23, 30) });
    expect(spring.map((x) => x.getDate())).toEqual([14, 15, 16, 17]);
  });

  it("names the day the way people do", () => {
    expect(dayName(now(0, 0), now(0))).toBe("Today");
    expect(dayName(now(1, 0), now(0))).toBe("Tomorrow");
    expect(dayName(now(4, 0), now(0))).toBe("Fri");
  });

  it("lists the sessions from the next one round, each on the next free day", () => {
    const list = (next: number, d: number, more = {}) =>
      comingSessions({ sessions: ["A", "B", "C"], next, weekdays: MWF, finishes: [], now: now(d), ...more }).map((x) => [x.session, x.day, x.index]);
    expect(list(0, 0)).toEqual([["A", "Today", 0], ["B", "Wed", 1], ["C", "Fri", 2]]);
    // Monday was missed: its session waits for Wednesday.
    expect(list(0, 1)).toEqual([["A", "Tomorrow", 0], ["B", "Fri", 1], ["C", "Mon", 2]]);
    expect(list(2, 2)).toEqual([["C", "Today", 2], ["A", "Fri", 0], ["B", "Mon", 1]]);
    expect(list(1, 0, { weekdays: undefined })).toEqual([["B", null, 1], ["C", null, 2], ["A", null, 0]]);
  });
});
