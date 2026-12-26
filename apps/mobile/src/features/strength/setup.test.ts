import { describe, expect, it } from "vitest";
import { BODYWEIGHT_EQUIPMENT, EXERCISES } from "./library";
import {
  ADVANCE_DELAY_MS,
  answerRows,
  answersFrom,
  buttonFor,
  chosenMethod,
  EQUIPMENT_ADDS,
  goalOf,
  isAnswered,
  nextSessionIndex,
  ONE_TAP,
  otherSplit,
  planFinishes,
  parseProgress,
  parseSetup,
  sameAnswers,
  sameSessions,
  settled,
  setupFrom,
  stepAfter,
  stepPath,
  weekLine,
  type Answers,
  type Setup,
} from "./setup";

describe("next session in the plan", () => {
  it("starts at the first session", () => {
    expect(nextSessionIndex(3, null, [])).toBe(0);
    expect(nextSessionIndex(3, null, [5000])).toBe(0);
  });

  it("moves on once a gym workout is finished after the session was started", () => {
    expect(nextSessionIndex(3, { index: 0, at: 1000 }, [1500])).toBe(1);
    expect(nextSessionIndex(3, { index: 2, at: 1000 }, [1500])).toBe(0); // wraps to the start of the week
  });

  it("counts every workout finished since, including ones trained elsewhere", () => {
    // Set up on day 1, then three gym workouts (e.g. two imported from Apple Health): day 4 is next.
    expect(nextSessionIndex(6, { index: 0, at: 1000 }, [4000, 3000, 2000])).toBe(3);
    expect(nextSessionIndex(6, { index: 0, at: 1000 }, [4000, 3000, 900])).toBe(2); // one was before the plan
  });

  it("stays on the session when nothing was finished since starting it", () => {
    expect(nextSessionIndex(3, { index: 1, at: 1000 }, [900])).toBe(1);
    expect(nextSessionIndex(3, { index: 1, at: 1000 }, [])).toBe(1);
  });

  it("copes with a plan that got shorter", () => {
    expect(nextSessionIndex(2, { index: 4, at: 1000 }, [])).toBe(0);
  });
});

describe("gym workouts that move the plan on", () => {
  const at = (iso: string) => Date.parse(iso);
  it("counts logged sets at any length and other workouts from 10 minutes", () => {
    const sessions = [
      { id: "live-sets", ended_at: "2026-12-08T10:05:00Z", active_seconds: 120 },
      { id: "imported", ended_at: "2026-12-07T10:00:00Z", active_seconds: 3600 },
      { id: "mis-tap", ended_at: "2026-12-06T10:00:00Z", active_seconds: 18 },
      { id: "no-sets", ended_at: "2026-12-05T10:00:00Z", active_seconds: 1500 },
      { id: "open", ended_at: null, active_seconds: null },
    ];
    expect(planFinishes(sessions, new Set(["live-sets"]))).toEqual([at("2026-12-08T10:05:00Z"), at("2026-12-07T10:00:00Z"), at("2026-12-05T10:00:00Z")]);
  });
});

describe("setup questions", () => {
  const full: Answers = { method: "gym", access: "gym", level: "beginner", goal: "general", weekdays: [1, 3, 5], minutes: 45, split: "auto", priorities: [], limitations: [] };

  it("asks what they train with, experience, goal, the week, what to focus on and go easy on, then a review", () => {
    expect(stepPath({})).toEqual(["method", "level", "goal", "week", "priorities", "limitations", "review"]);
    // Bodyweight asks which equipment they have right after.
    expect(stepPath({ method: "bodyweight" })).toEqual(["method", "equipment", "level", "goal", "week", "priorities", "limitations", "review"]);
    expect(stepPath({}, true)).toEqual(["focus"]);
  });

  it("knows which questions are answered", () => {
    expect(isAnswered("method", { method: "gym" })).toBe(false); // which gym?
    expect(isAnswered("method", { method: "gym", access: "dumbbells" })).toBe(true);
    expect(isAnswered("method", { method: "bodyweight" })).toBe(true);
    expect(isAnswered("equipment", { equipment: [] })).toBe(true); // "No equipment" is an answer
    expect(isAnswered("priorities", { priorities: [] })).toBe(true); // "No preference"
    expect(isAnswered("limitations", {})).toBe(false);
    expect(isAnswered("week", { weekdays: [1], minutes: 45 })).toBe(false); // at least two
    expect(isAnswered("week", { weekdays: [0, 1, 2, 3, 4, 5, 6], minutes: 45 })).toBe(false); // a rest day, always
    expect(isAnswered("week", { weekdays: [1, 4] })).toBe(false); // and for how long
    expect(isAnswered("week", { weekdays: [1, 4], minutes: 45 })).toBe(true);
    expect(isAnswered("priorities", { priorities: ["chest", "back", "arms"] })).toBe(false); // up to two
    expect(isAnswered("focus", { focus: null })).toBe(true); // "Pick my own exercises"
    expect(isAnswered("review", full)).toBe(true);
  });

  it("goes from question to question, and back to the review when one answer is being changed", () => {
    expect(stepAfter("method", { method: "bodyweight" })).toBe("equipment");
    expect(stepAfter("method", { method: "gym", access: "gym" })).toBe("level");
    expect(stepAfter("limitations", full)).toBe("review");
    expect(stepAfter("review", full)).toBeNull();
    expect(stepAfter("focus", {}, { todayOnly: true })).toBeNull();
    expect(stepAfter("goal", full, { changing: true })).toBe("review");
    // A new way of training brings its own question first.
    expect(stepAfter("method", { ...full, method: "bodyweight" }, { changing: true })).toBe("equipment");
    expect(stepAfter("equipment", { ...full, method: "bodyweight", equipment: [] }, { changing: true })).toBe("review");
  });

  it("offers the other split next to the week, and none when there is only one", () => {
    expect(otherSplit({ weekdays: [2, 5] })).toBeNull();
    expect(otherSplit({ weekdays: [1, 3, 5] })).toEqual({ label: "Upper / lower", recommended: false, value: "upper_lower" });
    expect(otherSplit({ weekdays: [1, 3, 5], split: "upper_lower" })).toEqual({ label: "Full body", recommended: true, value: "auto" });
    // A split these days don't offer counts as the recommended one.
    expect(otherSplit({ weekdays: [1, 3, 5], split: "ppl" })?.value).toBe("upper_lower");
  });

  it("sums the answers up for the review", () => {
    expect(answerRows({ ...full, weekdays: [0, 1, 3], priorities: ["chest", "back"], limitations: ["lower_back"] })).toEqual([
      { step: "method", label: "Train with", value: "Full gym" },
      { step: "level", label: "Experience", value: "Beginner" },
      { step: "goal", label: "Goal", value: "General fitness" },
      { step: "week", label: "Week", value: "Mon, Wed, Sun · 45 min" },
      { step: "priorities", label: "Focus on", value: "Chest, Back" },
      { step: "limitations", label: "Go easy on", value: "Lower back" },
    ]);
    const bare = answerRows({ ...full, method: "bodyweight", equipment: [] });
    expect(bare.find((r) => r.step === "equipment")?.value).toBe("None");
    expect(bare.find((r) => r.step === "priorities")?.value).toBe("No preference");
    expect(bare.find((r) => r.step === "limitations")?.value).toBe("Nothing");
  });

  it("says what the days chosen mean", () => {
    expect(weekLine({})).toBe("Pick 2 to 6 days.");
    expect(weekLine({ weekdays: [1, 3, 5] })).toBe("3 days a week.");
    expect(weekLine({ weekdays: [1, 3, 5], minutes: 60 })).toBe("3 days a week, 60 minutes each.");
    expect(weekLine({ weekdays: [0, 1, 2, 3, 4, 5, 6], minutes: 60 })).toBe("6 at most: everyone needs a rest day.");
  });

  it("only promises exercises the equipment opens up", () => {
    for (const q of BODYWEIGHT_EQUIPMENT) expect(EXERCISES.some((e) => e.equipment.includes(q))).toBe(true);
    const named = (q: keyof typeof EQUIPMENT_ADDS, ...ids: string[]) => {
      for (const id of ids) expect(EXERCISES.find((e) => e.id === id)?.equipment).toContain(q);
    };
    named("pullup_bar", "pull_up", "chin_up", "hanging_leg_raise");
    named("dip_bars", "negative_dip", "dip");
    named("bands", "band_pull_apart", "band_assisted_pull_up");
    named("rings", "ring_row", "ring_push_up", "ring_dip");
    named("parallettes", "tuck_l_sit", "l_sit");
    named("vest", "weighted_pull_up", "weighted_dip");
  });

  it("turns answers into a setup, with the days counted from the weekdays", () => {
    expect(setupFrom({ ...full, weekdays: [5, 1, 3] })).toEqual({
      mode: "plan", goal: "general", days: 3, weekdays: [1, 3, 5], minutes: 45, split: "auto", priorities: [], limitations: [],
    });
    expect(setupFrom({ ...full, minutes: undefined })).toBeNull();
    // A split the days don't offer falls back to the recommended one.
    expect(setupFrom({ ...full, weekdays: [1, 4], split: "ppl" })?.split).toBe("auto");
  });

  it("starts Change setup from what was chosen", () => {
    const setup = setupFrom(full)!;
    expect(answersFrom({ access: "gym", level: "beginner", setup, method: "gym", equipment: [] })).toEqual(full);
    // First time: nothing is an answer yet.
    expect(answersFrom({ access: "gym", level: null, setup: null, method: "gym", equipment: [] })).toEqual({});
    // A setup from before weekdays were asked: the days spread over the week.
    expect(answersFrom({ access: "gym", level: null, setup: { mode: "plan", goal: "muscle", days: 3 }, method: "gym", equipment: [] }).weekdays).toEqual([1, 3, 5]);
  });

  it("reads the way of training back, also from before training methods", () => {
    expect(chosenMethod({ method: "gym", access: "dumbbells" })?.label).toBe("Dumbbells and a bench");
    expect(chosenMethod({ method: "bodyweight", access: "gym" })?.label).toBe("Bodyweight");
    expect(chosenMethod({ method: "gym", access: "bodyweight" })).toBeUndefined(); // asked again
  });

  it("keeps the place in the week when the sessions stay the same", () => {
    const setup = setupFrom(full)!;
    const kept = (after: Setup, method: "gym" | "bodyweight" = "gym") => sameSessions({ method: "gym", setup }, { method, setup: after });
    expect(kept({ ...setup, minutes: 90, goal: "strength", weekdays: [2, 4, 6] })).toBe(true);
    expect(kept({ ...setup, split: "full_body" })).toBe(true); // what "auto" means on three days
    expect(kept({ ...setup, split: "upper_lower" })).toBe(false);
    expect(kept(setupFrom({ ...full, weekdays: [1, 2, 4, 5] })!)).toBe(false);
    expect(kept(setup, "bodyweight")).toBe(false);
  });

  it("notices changes worth saving", () => {
    expect(sameAnswers(full, { ...full, weekdays: [5, 3, 1] })).toBe(true);
    expect(sameAnswers(full, { ...full, level: "advanced" })).toBe(false);
    expect(sameAnswers(full, { ...full, access: "dumbbells" })).toBe(false);
    expect(sameAnswers(full, { ...full, priorities: ["core"] })).toBe(false);
    const bare: Answers = { ...full, method: "bodyweight", equipment: ["rings", "vest"] };
    expect(sameAnswers(bare, { ...bare, equipment: ["vest", "rings"] })).toBe(true);
    expect(sameAnswers(bare, { ...bare, access: "dumbbells" })).toBe(true); // not part of a bodyweight program
  });

  it("uses the program's goal for suggestions", () => {
    expect(goalOf(setupFrom(full))).toBe("general");
    expect(goalOf(null)).toBeUndefined();
  });
});

describe("reading the saved setup", () => {
  it("accepts what it writes and what older versions wrote", () => {
    expect(parseSetup(setupFrom(full()))).toEqual(setupFrom(full()));
    expect(parseSetup({ mode: "plan", goal: "muscle", days: 3 })).toEqual({ mode: "plan", goal: "muscle", days: 3 });
    expect(parseSetup({ mode: "plan", goal: "endurance", days: 3 })).toEqual({ mode: "plan", goal: "fat_loss", days: 3 });
    expect(parseProgress({ index: 2, at: 123 })).toEqual({ index: 2, at: 123 });
  });

  it("ignores anything else, including the no-plan mode from before programs (asked again)", () => {
    expect(parseSetup(undefined)).toBeNull();
    expect(parseSetup({ mode: "plan", goal: "bulk", days: 3 })).toBeNull();
    expect(parseSetup({ mode: "free", focus: "chest" })).toBeNull();
    expect(parseSetup({ mode: "plan", goal: "muscle", days: 3, minutes: 50 })).toBeNull();
    expect(parseProgress({ index: -1, at: 1 })).toBeNull();
  });
});

function full(): Answers {
  return { method: "gym", access: "gym", level: "beginner", goal: "general", weekdays: [1, 3, 5], minutes: 45, split: "auto", priorities: [], limitations: [] };
}

describe("setup pacing", () => {
  const button = (step: Parameters<typeof buttonFor>[0], a: Answers = {}, more = {}) => buttonFor(step, a, { answeredBefore: false, saved: false, ...more });

  it("moves on by itself for questions with one answer, after a visible beat", () => {
    expect([...ONE_TAP].sort()).toEqual(["goal", "level", "method"]);
    expect(ADVANCE_DELAY_MS).toBeGreaterThanOrEqual(300);
    expect(button("goal")).toBeNull();
    // Coming back to an answer needs a way past it that doesn't ask for a second tap on the same choice.
    expect(button("goal", {}, { answeredBefore: true })).toBe("Continue");
  });

  it("lets a question be left empty, and says what that means", () => {
    expect(button("equipment")).toBe("No equipment");
    expect(button("priorities")).toBe("No preference");
    expect(button("limitations")).toBe("Nothing to go easy on");
    expect(button("limitations", { limitations: ["knee"] })).toBe("Continue");
    expect(settled("priorities", {})).toEqual({ priorities: [] });
    expect(settled("priorities", { priorities: ["core"] })).toEqual({ priorities: ["core"] });
    expect(settled("week", {})).toEqual({});
  });

  it("says which half of the week is still open", () => {
    expect(button("week", { minutes: 45 })).toBe("Pick your days");
    expect(button("week", { minutes: 45, weekdays: [0, 1, 2, 3, 4, 5, 6] })).toBe("Pick your days"); // one too many
    expect(button("week", { weekdays: [1, 4] })).toBe("Pick the minutes");
    expect(button("week", { weekdays: [1, 4], minutes: 45 })).toBe("Continue");
  });

  it("starts a new program and saves a changed one", () => {
    expect(button("review")).toBe("Start my program");
    expect(button("review", {}, { saved: true })).toBe("Save my program");
  });
});
