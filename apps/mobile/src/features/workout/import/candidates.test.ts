import { describe, expect, it } from "vitest";
import type { PlatformWorkout } from "../evidence/match";
import { sameSession } from "../evidence/match";
import { activityTitle, findCandidates, squadActivityFor } from "./candidates";
import { appBundle } from "@/lib/variant";

const now = Date.parse("2026-12-01T18:00:00Z");
const min = 60_000;
const w = (id: string, over: Partial<PlatformWorkout> = {}): PlatformWorkout => ({
  provider: "healthkit",
  id,
  sourceName: "Ladder",
  bundleId: "com.ladder.app",
  deviceName: "Apple Watch",
  activity: "traditionalStrengthTraining",
  start: now - 60 * min,
  end: now - 15 * min,
  userEntered: false,
  distanceM: null,
  energyKcal: 310,
  ...over,
});
const opts = { handled: new Set<string>(), mine: [], now };

describe("which Apple Health workouts to offer", () => {
  it("offers a recent workout from another app, mapped to a Squad Six activity", () => {
    const [c] = findCandidates([w("a")], opts);
    expect(c).toMatchObject({ id: "a", squadActivity: "strength", title: "Traditional Strength Training" });
  });

  it("never offers hand-typed records, Squad Six's own, very short or old ones", () => {
    const list = [
      w("typed", { userEntered: true }),
      w("ours", { bundleId: appBundle() }),
      w("short", { start: now - 4 * min, end: now }),
      w("old", { start: now - 8 * 24 * 60 * min, end: now - 8 * 24 * 60 * min + 40 * min }),
    ];
    expect(findCandidates(list, opts)).toEqual([]);
  });

  it("doesn't ask again about one already added or dismissed", () => {
    expect(findCandidates([w("a")], { ...opts, handled: new Set(["a"]) })).toEqual([]);
  });

  it("skips one at the same time as a workout already in Squad Six (no double counting)", () => {
    const live = { start: now - 55 * min, end: now - 20 * min };
    expect(findCandidates([w("a")], { ...opts, mine: [live] })).toEqual([]);
    // A short walk earlier the same day is a different workout.
    expect(findCandidates([w("a")], { ...opts, mine: [{ start: now - 200 * min, end: now - 170 * min }] })).toHaveLength(1);
  });

  it("lists the newest first", () => {
    const older = w("older", { start: now - 300 * min, end: now - 250 * min });
    expect(findCandidates([older, w("newer")], opts).map((c) => c.id)).toEqual(["newer", "older"]);
  });
});

describe("activities and names", () => {
  it("maps Apple Health activities, with Other for the rest", () => {
    expect(squadActivityFor("running")).toBe("run");
    expect(squadActivityFor("highIntensityIntervalTraining")).toBe("hiit");
    expect(squadActivityFor("pilates")).toBe("yoga");
    expect(squadActivityFor("curling")).toBe("other");
    expect(squadActivityFor(null)).toBe("other");
  });

  it("names them the way people say them", () => {
    expect(activityTitle("running")).toBe("Run");
    expect(activityTitle("stairClimbing")).toBe("Stair Climbing");
    expect(activityTitle(null)).toBe("Workout");
    expect(activityTitle("other")).toBe("Workout");
  });

  it("gives them the server's names, so a workout keeps its name when it is added", async () => {
    // @ts-expect-error Tests run in Node, but its types stay out of the app.
    const { readdirSync, readFileSync } = await import("node:fs");
    const folder = new URL("../../../../../../supabase/migrations/", import.meta.url);
    const sql: string[] = readdirSync(folder).map((file: string) => readFileSync(new URL(file, folder), "utf8"));
    const names = sql.filter((text) => text.includes("insert into public.platform_activity_types")).flatMap((text) => [...text.matchAll(/\('healthkit', '(\w+)', '([^']+)'\)/g)]);
    expect(names.length).toBeGreaterThan(80);
    for (const [, code, name] of names) expect(activityTitle(code), code).toBe(name);
  });

  it("calls two records the same session when they share half of the shorter one", () => {
    expect(sameSession({ start: 0, end: 100 }, { start: 40, end: 140 })).toBe(true);
    expect(sameSession({ start: 0, end: 100 }, { start: 60, end: 200 })).toBe(false);
  });
});
