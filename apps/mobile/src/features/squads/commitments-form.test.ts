import { describe, expect, it } from "vitest";
import type { Commitments } from "./commitments-api";
import { asksAgain, formOf, inputOf, sameCommitments, tooShort, withDay } from "./commitments-form";

const saved: Commitments = {
  commitments: { squad_id: "s", weekly_workouts: 3, preferred_days: [1, 3], group_days: [6], rest_days: [7], schedule: "Mornings", reminders: true, version: 2, updated_at: "" },
  rules: [
    { id: "c", kind: "consequence", body: "Brings the coffee", position: 0 },
    { id: "a", kind: "rule", body: "Say so in the chat", position: 1 },
    { id: "b", kind: "rule", body: "Be kind", position: 2 },
  ],
};

describe("the captain's form", () => {
  it("sends back what it was given", () => {
    expect(inputOf(formOf(saved))).toEqual({
      weekly_workouts: 3, group_days: [6], preferred_days: [1, 3], rest_days: [7], schedule: "Mornings", rules: ["Say so in the chat", "Be kind"], consequence: "Brings the coffee", reminders: true,
    });
  });

  it("starts empty, with one line for a first rule", () => {
    const form = formOf({ commitments: null, rules: [] });
    expect(form.rules).toEqual([""]);
    expect(inputOf(form)).toEqual({ weekly_workouts: null, group_days: [], preferred_days: [], rest_days: [], schedule: "", rules: [], consequence: "", reminders: false });
  });

  it("gives a day one meaning at a time", () => {
    const { plan } = formOf(saved);
    expect(withDay(plan, 5, "rest")[5]).toBe("rest");
    expect(withDay(plan, 5, "together")[5]).toBeNull();
    expect(withDay(plan, 1, "training")).toEqual(["training", "training", "training", null, null, "together", "rest"]);
  });

  it("knows when nothing has changed", () => {
    const form = formOf(saved);
    expect(sameCommitments(form, { ...form, schedule: " Mornings ", rules: [...form.rules, " "] })).toBe(true);
    expect(sameCommitments(form, { ...form, reminders: false })).toBe(false);
  });

  it("asks everybody again only for the number, a rule or the consequence", () => {
    const form = formOf(saved);
    expect(asksAgain(form, { ...form, plan: withDay(form.plan, 1, "training"), schedule: "Evenings", reminders: false })).toBe(false);
    // Another order, and one of them twice: the server keeps the first.
    expect(asksAgain(form, { ...form, rules: ["Be kind", "Say so in the chat", "be kind"] })).toBe(false);
    expect(asksAgain(form, { ...form, weekly: 4 })).toBe(true);
    expect(asksAgain(form, { ...form, rules: [...form.rules, "Bring a friend"] })).toBe(true);
    expect(asksAgain(form, { ...form, consequence: "" })).toBe(true);
  });

  it("notices a rule that is too short to send", () => {
    expect([tooShort(""), tooShort("  "), tooShort("ok"), tooShort("yes")]).toEqual([false, false, true, false]);
  });
});
