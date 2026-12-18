import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, localCopy, readLocalPrefs, readServerPrefs, syncDecision, toPayload, type Prefs } from "./prefs";

const plan: Prefs = { access: "dumbbells", level: "new", unit: "lb", setup: { mode: "plan", goal: "muscle", days: 3 }, progress: { index: 1, at: 1000 }, method: "gym", equipment: [] };

describe("the phone's copy", () => {
  it("reads back what it saved, with when it changed", () => {
    expect(readLocalPrefs(JSON.parse(JSON.stringify(localCopy(plan, 5000))))).toEqual({ prefs: plan, at: 5000 });
  });

  it("keeps what it can from an older copy", () => {
    // Saved before syncing existed: no timestamp, no setup.
    expect(readLocalPrefs({ access: "bodyweight", level: "experienced", unit: null })).toEqual({
      // "No equipment" from before training methods (2026-12-18) is the Bodyweight method.
      prefs: { ...DEFAULT_PREFS, access: "bodyweight", level: "experienced", method: "bodyweight" },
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
    expect(readServerPrefs({ prefs: { ...toPayload(plan), level: "pro" }, updated_at: "2026-12-02T10:00:00Z" })).toBeNull();
    expect(readServerPrefs({ prefs: toPayload(plan), updated_at: "not a date" })).toBeNull();
    expect(readServerPrefs({ prefs: { ...toPayload(plan), setup: { mode: "plan", goal: "muscle", days: 12 } }, updated_at: "2026-12-02T10:00:00Z" })).toBeNull();
  });

  it("drops a focus this version doesn't know", () => {
    const row = { prefs: { ...toPayload(plan), setup: { mode: "free", focus: "glutes-only" } }, updated_at: "2026-12-02T10:00:00Z" };
    expect(readServerPrefs(row)?.prefs.setup).toBeNull();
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
    expect(syncDecision({ prefs: { ...DEFAULT_PREFS, level: "new" }, at: 0 }, null)).toBe("push"); // from before syncing
    expect(syncDecision({ prefs: DEFAULT_PREFS, at: 0 }, null)).toBe("none");
  });

  it("lets an account copy win over a phone copy from before syncing", () => {
    expect(syncDecision({ prefs: { ...DEFAULT_PREFS, level: "new" }, at: 0 }, { at: 1 })).toBe("pull");
  });
});
