/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { onboardingFlowSchema, pathFor } from "./onboarding";

// Flow v6 (the active one, 2026-12-17): v5 with the Pro offer replaced by "Free to compete. Always.".
const dir = path.join(import.meta.dirname, "../../../supabase/migrations");
const read = (suffix: string, marker: string) => {
  const sql = readFileSync(path.join(dir, readdirSync(dir).find((f) => f.endsWith(suffix))!), "utf8");
  const block = sql.slice(sql.indexOf(`-- ${marker}_START`), sql.indexOf(`-- ${marker}_END`));
  return block.slice(block.indexOf("$json$") + 6, block.lastIndexOf("$json$"));
};
const json = read("_onboarding_v6_free.sql", "ONBOARDING_V6");
const v5 = onboardingFlowSchema.parse(JSON.parse(read("_onboarding_v5.sql", "ONBOARDING_V5")));

const answers = { reason: "habits", days_now: 1, weekly_commitment: 4, obstacles: ["busy"], tried: ["apps"], squad: "none", display_name: "Sam", city: 5419384, watch: "yes" };

describe("onboarding flow v6 (from the migration)", () => {
  const flow = onboardingFlowSchema.parse(JSON.parse(json));

  it("keeps v5's screens and branches, so no app update is needed", () => {
    expect(flow.version).toBe(6);
    expect(flow.steps.map((s) => [s.id, s.type])).toEqual(v5.steps.map((s) => [s.id, s.type]));
    expect(pathFor(flow, answers)).toEqual(pathFor(v5, answers));
    expect(pathFor(flow, { ...answers, watch: "no" })).toEqual(pathFor(v5, { ...answers, watch: "no" }));
  });

  it("ends with the free-to-compete explanation, never a payment", () => {
    const last = flow.steps.find((s) => s.id === "paywall")!;
    expect(last.title).toBe("Free to compete. Always.");
    expect(last.cta).toBe("Continue for free");
    expect(last.required).toBe(false);
    expect(JSON.stringify(last)).toMatch(/equal terms/);
  });

  it("no longer mentions Squad Six Pro anywhere", () => {
    expect(json).not.toMatch(/\bPro\b/);
  });

  it("calls people athletes, never users", () => {
    expect(json).not.toMatch(/\busers?\b/i);
  });
});
