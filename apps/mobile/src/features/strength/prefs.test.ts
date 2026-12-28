import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, localCopy, readLocalPrefs, readServerPrefs, syncDecision, toPayload, type Prefs } from "./prefs";

const plan: Prefs = { access: "dumbbells", level: "beginner", unit: "lb", setup: { mode: "plan", goal: "muscle", days: 3, weekdays: [1, 3, 5], minutes: 45, split: "auto", priorities: [], limitations: [] }, progress: { index: 1, at: 1000 }, method: "gym", equipment: [], overrides: { swaps: {}, pain: [] } };

describe("the phone's copy", () => {
  it("reads back what it saved, with when it changed", () => {
    expect(readLocalPrefs(JSON.parse(JSON.stringify(localCopy(plan, 5000))))).toEqual({ prefs: plan, at: 5000 });
  });

  it("keeps what it can from an older copy", () => {
    // Saved before syncing existed: no timestamp, no setup.
    expect(readLocalPrefs({ access: "bodyweight", level: "experienced", unit: null })).toEqual({
      // "No equipment" from before training methods (2026-12-18) is the Bodyweight method.
      prefs: { ...DEFAULT_PREFS, access: "bodyweight", level: "intermediate", method: "bodyweight" }, // "experienced" before three levels
      at: 0,
    });
    expect(readLocalPrefs({ access: "gym", method: "bodyweight", equipment: ["rings", "spaceship", "pullup_bar"] }).prefs).toMatchObject({
      method: "bodyweight",
      equipment: ["pullup_bar", "rings"],
    });
    expect(readLocalPrefs({ access: "spaceship", setup: { mode: "plan", goal: "bulk", days: 3 } })).toEqual({ prefs: DEFAULT_PREFS, at: 0 });
    expect(readLocalPrefs(null)).toEqual({ prefs: DEFAULT_PREFS, at: 0 });
  });
});

describe("the account's copy", () => {
  it("is read when valid", () => {
    expect(readServerPrefs({ prefs: toPayload(plan), updated_at: "2026-12-02T10:00:00+00:00" })).toEqual({
      prefs: plan,
      at: Date.parse("2026-12-02T10:00:00Z"),
    });
  });

  it("counts as nothing saved when missing or invalid", () => {
    expect(readServerPrefs(null)).toBeNull();
    expect(readServerPrefs({ prefs: { access: "gym" }, updated_at: "2026-12-02T10:00:00Z" })).toBeNull(); // fields missing
    expect(readServerPrefs({ prefs: toPayload(plan), updated_at: "not a date" })).toBeNull();
  });

  it("keeps the rest of the copy when one field can't be read", () => {
    const at = "2026-12-02T10:00:00Z";
    expect(readServerPrefs({ prefs: { ...toPayload(plan), level: "pro" }, updated_at: at })?.prefs).toMatchObject({ level: null, access: "dumbbells" });
    expect(readServerPrefs({ prefs: { ...toPayload(plan), setup: { mode: "plan", goal: "muscle", days: 12 } }, updated_at: at })?.prefs.setup).toBeNull();
    // The no-plan mode from before programs reads as no setup: the setup is asked again.
    expect(readServerPrefs({ prefs: { ...toPayload(plan), setup: { mode: "free", focus: "legs" } }, updated_at: at })?.prefs.setup).toBeNull();
  });

  it("reads copies saved before programs: two levels, a goal and days only, the endurance goal", () => {
    const at = "2026-12-02T10:00:00Z";
    const old = readServerPrefs({ prefs: { ...toPayload(plan), level: "new", setup: { mode: "plan", goal: "endurance", days: 4 } }, updated_at: at })!.prefs;
    expect(old.level).toBe("beginner");
    expect(old.setup).toEqual({ mode: "plan", goal: "fat_loss", days: 4 });
    expect(readLocalPrefs({ level: "beginner" }).prefs.level).toBe("beginner");
  });
});

describe("syncing", () => {
  it("takes the newer copy", () => {
    expect(syncDecision({ prefs: plan, at: 100 }, { at: 200 })).toBe("pull");
    expect(syncDecision({ prefs: plan, at: 300 }, { at: 200 })).toBe("push");
    expect(syncDecision({ prefs: plan, at: 200 }, { at: 200 })).toBe("none");
  });

  it("sends the phone's copy when the account has none, if there is anything to send", () => {
    expect(syncDecision({ prefs: plan, at: 100 }, null)).toBe("push");
    expect(syncDecision({ prefs: { ...DEFAULT_PREFS, level: "beginner" }, at: 0 }, null)).toBe("push"); // from before syncing
    expect(syncDecision({ prefs: DEFAULT_PREFS, at: 0 }, null)).toBe("none");
  });

  it("lets an account copy win over a phone copy from before syncing", () => {
    expect(syncDecision({ prefs: { ...DEFAULT_PREFS, level: "beginner" }, at: 0 }, { at: 1 })).toBe("pull");
  });
});
