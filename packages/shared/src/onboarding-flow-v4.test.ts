/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { firstIncompleteStepId, onboardingFlowSchema, pathFor, profileUpdates, validateAnswer } from "./onboarding";

// Flow v4 (replaced by v5 on 2026-12-13): v3's mechanics with refreshed copy and a privacy screen.
// 16 screens, sign-up on 15, Pro offer on 16.
const dir = path.join(import.meta.dirname, "../../../supabase/migrations");
const file = readdirSync(dir).find((f) => f.endsWith("_onboarding_v4.sql"))!;
const sql = readFileSync(path.join(dir, file), "utf8");
const block = sql.slice(sql.indexOf("-- ONBOARDING_V4_START"), sql.indexOf("-- ONBOARDING_V4_END"));
const json = block.slice(block.indexOf("$json$") + 6, block.lastIndexOf("$json$"));

const complete = {
  reason: "habits",
  days_now: 1,
  weekly_commitment: 4,
  obstacles: ["busy"],
  tried: ["apps"],
  squad: "none",
  display_name: "Sam",
  city: 5419384,
};

describe("onboarding flow v4 (from the migration)", () => {
  const flow = onboardingFlowSchema.parse(JSON.parse(json));

  it("is version 4 with 16 screens on every path, privacy before the squad question, sign-up 15th and Pro last", () => {
    expect(flow.version).toBe(4);
    for (const obstacles of [["busy"], ["nobody_notices"]]) {
      const p = pathFor(flow, { ...complete, obstacles });
      expect(p).toHaveLength(16);
      expect(p.indexOf("privacy")).toBe(p.indexOf("how_it_works") + 1);
      expect(p[p.indexOf("privacy") + 1]).toBe("squad");
      expect(p[14]).toBe("signup");
      expect(p[15]).toBe("paywall");
    }
  });

  it("keeps v3's answer ids and squad choices, so profile and post-onboarding routing are unchanged", () => {
    expect(flow.steps.flatMap((s) => (s.field ? [s.field] : [])).sort()).toEqual(["city", "display_name", "weekly_commitment"]);
    expect(profileUpdates(flow, complete)).toEqual({ display_name: "Sam", city: 5419384, weekly_commitment: 4 });
    const squad = flow.steps.find((s) => s.id === "squad")!;
    expect(squad.type === "single_choice" && squad.options.map((o) => o.value)).toEqual(["code", "start", "none"]);
  });

  it("calls people athletes, never users", () => {
    expect(json).not.toMatch(/\busers?\b/i);
  });

  it("can be completed only with every question answered; sign-up and the Pro offer never block it", () => {
    expect(firstIncompleteStepId(flow, complete)).toBeNull();
    expect(firstIncompleteStepId(flow, { ...complete, city: undefined } as never)).toBe("city");
    expect(validateAnswer(flow.steps.find((s) => s.id === "signup")!, undefined)).toBeNull();
    expect(validateAnswer(flow.steps.find((s) => s.id === "paywall")!, undefined)).toBeNull();
  });
});
