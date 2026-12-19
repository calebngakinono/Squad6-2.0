import { describe, expect, it } from "vitest";
import { commitmentLines, commitmentsInputSchema, dayList, hasCommitments, type SquadCommitments } from "./commitments";

const base: SquadCommitments = {
  squad_id: "s", weekly_workouts: null, preferred_days: [], group_days: [], rest_days: [], schedule: null, reminders: false, version: 1, updated_at: "",
};

describe("squad commitments", () => {
  it("names days plainly", () => {
    expect(dayList([6])).toBe("Saturday");
    expect(dayList([4, 1])).toBe("Monday and Thursday");
    expect(dayList([5, 1, 3, 3])).toBe("Mon, Wed and Fri");
    expect(dayList([])).toBe("");
  });

  it("reads as lines, leaving out what isn't set", () => {
    expect(commitmentLines({ ...base, weekly_workouts: 4, group_days: [6], rest_days: [7], schedule: "Mornings" })).toEqual([
      { title: "Each week", value: "4 workouts" },
      { title: "Group workout", value: "Saturday" },
      { title: "Rest", value: "Sunday" },
      { title: "When", value: "Mornings" },
    ]);
    expect(hasCommitments(base, [])).toBe(false);
    expect(hasCommitments(null, [])).toBe(false);
    expect(hasCommitments({ ...base, rest_days: [7] }, [])).toBe(true);
  });

  it("checks what the captain sends", () => {
    const ok = { weekly_workouts: 4, preferred_days: [1], group_days: [6], rest_days: [7], schedule: "", reminders: true, rules: ["Be kind"], consequence: "" };
    expect(commitmentsInputSchema.safeParse(ok).success).toBe(true);
    expect(commitmentsInputSchema.safeParse({ ...ok, rest_days: [6] }).success).toBe(false);
    expect(commitmentsInputSchema.safeParse({ ...ok, rules: ["a", "b", "c", "d", "e", "f"] }).success).toBe(false);
    expect(commitmentsInputSchema.safeParse({ ...ok, rules: ["ok"] }).success).toBe(false);
    expect(commitmentsInputSchema.safeParse({ ...ok, weekly_workouts: 8 }).success).toBe(false);
  });
});
