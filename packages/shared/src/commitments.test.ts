import { describe, expect, it } from "vitest";
import { commitmentsInputSchema, dayList, hasCommitments, planDays, planLines, weekPlan, type SquadCommitments } from "./commitments";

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

  it("knows whether anything is set", () => {
    expect(hasCommitments(base, [])).toBe(false);
    expect(hasCommitments(null, [])).toBe(false);
    expect(hasCommitments({ ...base, rest_days: [7] }, [])).toBe(true);
    expect(hasCommitments(base, [{ id: "r", kind: "rule", body: "Be kind", position: 1 }])).toBe(true);
  });

  it("gives each day one meaning, and says the week in words", () => {
    const plan = weekPlan({ group_days: [6], preferred_days: [1, 3, 5, 6], rest_days: [7] });
    expect(plan).toEqual(["training", null, "training", null, "training", "together", "rest"]);
    expect(planLines(plan)).toEqual([
      { kind: "together", text: "Together on Saturday" },
      { kind: "training", text: "Training on Mon, Wed and Fri" },
      { kind: "rest", text: "Rest on Sunday" },
    ]);
    expect(planLines(weekPlan(base))).toEqual([]);
  });

  it("saves the week it was given", () => {
    const days = { group_days: [6], preferred_days: [1, 3], rest_days: [7] };
    expect(planDays(weekPlan(days))).toEqual(days);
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
