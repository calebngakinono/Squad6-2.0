/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { INFO_LAYOUTS, onboardingFlowSchema, pathFor, PROFILE_FIELDS } from "./onboarding";
import { TRAINING_ENVIRONMENTS } from "./places";

// Flow v7 (the active one, 2026-12-19): training environment, commitments, any watch or tracker, Nutrition intro.
const dir = path.join(import.meta.dirname, "../../../supabase/migrations");
const sql = readFileSync(path.join(dir, readdirSync(dir).find((f) => f.endsWith("_onboarding_v7.sql"))!), "utf8");
const block = sql.slice(sql.indexOf("-- ONBOARDING_V7_START"), sql.indexOf("-- ONBOARDING_V7_END"));
const json = block.slice(block.indexOf("$json$") + 6, block.lastIndexOf("$json$"));

const answers = {
  reason: "habits", days_now: 1, weekly_commitment: 4, obstacles: ["busy"], tried: ["apps"], squad: "none",
  display_name: "Sam", city: 5419384, training_environment: "home", watch: "apple_watch",
};

describe("onboarding flow v7 (from the migration)", () => {
  const flow = onboardingFlowSchema.parse(JSON.parse(json));
  const ids = (a: Record<string, unknown>) => pathFor(flow, a as never);

  it("is version 7 and uses only profile fields and layouts installed builds know", () => {
    expect(flow.version).toBe(7);
    expect(flow.steps.flatMap((s) => (s.field ? [s.field] : [])).every((f) => (PROFILE_FIELDS as readonly string[]).includes(f))).toBe(true);
    expect(flow.steps.every((s) => s.type !== "info" || INFO_LAYOUTS.includes(s.layout))).toBe(true);
  });

  it("asks where you train, with exactly the values the server keeps", () => {
    const step = flow.steps.find((s) => s.id === "training_environment")!;
    expect(step.type === "single_choice" && step.options.map((o) => o.value)).toEqual([...TRAINING_ENVIRONMENTS]);
    expect(ids(answers)).toContain("training_environment");
  });

  it("shows the commitments to everyone, before the squad question", () => {
    const p = ids(answers);
    expect(p.indexOf("commitments")).toBeGreaterThan(p.indexOf("privacy"));
    expect(p.indexOf("commitments")).toBeLessThan(p.indexOf("squad"));
  });

  it("sends each kind of wearer the right way, and everyone through Nutrition to the free screen", () => {
    const tail = (watch: string) => ids({ ...answers, watch }).slice(ids(answers).indexOf("watch"));
    expect(tail("apple_watch")).toEqual(["watch", "watch_setup", "nutrition", "paywall"]);
    expect(tail("other")).toEqual(["watch", "other_tracker", "nutrition", "paywall"]);
    expect(tail("no")).toEqual(["watch", "nutrition", "paywall"]);
  });

  it("keeps Nutrition optional and never ties it to points, and asks for no payment", () => {
    expect(JSON.stringify(flow.steps.find((s) => s.id === "nutrition"))).toMatch(/Never affects points/);
    expect(flow.steps.at(-1)!.id).toBe("paywall");
    expect(flow.steps.at(-1)!.cta).toBe("Continue for free");
    expect(json).not.toMatch(/\bPro\b/);
    expect(json).not.toMatch(/\busers?\b/i);
  });
});
