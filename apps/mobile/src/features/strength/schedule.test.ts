import { describe, expect, it } from "vitest";
import { dayLine, programDay, RETURNING_AFTER_DAYS, suggestedWeekdays } from "./schedule";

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
