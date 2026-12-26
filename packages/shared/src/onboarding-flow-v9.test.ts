/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { onboardingFlowSchema } from "./onboarding";

// Flow v9 (the active one, 2026-12-25): v8 with the Apple Health screen in words that fit iOS 27's permission sheet.
const dir = path.join(import.meta.dirname, "../../../supabase/migrations");
const read = (suffix: string, marker: string) => {
  const sql = readFileSync(path.join(dir, readdirSync(dir).find((f) => f.endsWith(suffix))!), "utf8");
  const block = sql.slice(sql.indexOf(`-- ${marker}_START`), sql.indexOf(`-- ${marker}_END`));
  return onboardingFlowSchema.parse(JSON.parse(block.slice(block.indexOf("$json$") + 6, block.lastIndexOf("$json$"))));
};
const v8 = read("_onboarding_v8_copy.sql", "ONBOARDING_V8");
const v9 = read("_onboarding_v9_copy.sql", "ONBOARDING_V9");

describe("onboarding flow v9 (from the migration)", () => {
  it("changes only what the Apple Health screen says, so no app update is needed", () => {
    const itemsOf = (id: string) => {
      const step = v9.steps.find((s) => s.id === id)!;
      return step.type === "info" ? step.items : [];
    };
    const v8WithNewWords = {
      ...v8,
      version: 9,
      steps: v8.steps.map((s) => (s.id === "watch_setup" ? { ...s, items: itemsOf("watch_setup") } : s)),
    };
    expect(v9).toEqual(v8WithNewWords);
  });

  it("names the two things to allow instead of a button that iOS 27 dropped", () => {
    const text = JSON.stringify(v9.steps.find((s) => s.id === "watch_setup"));
    expect(text).not.toMatch(/Turn On All/);
    expect(text).toMatch(/Turn on Workouts and Heart Rate/);
  });
});
