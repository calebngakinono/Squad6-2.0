/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { onboardingFlowSchema, pathFor } from "./onboarding";

// Flow v8 (2026-12-19, replaced by v9 on 2026-12-25): v7 with the "How Squad Six works" copy brought up to date.
const dir = path.join(import.meta.dirname, "../../../supabase/migrations");
const read = (suffix: string, marker: string) => {
  const sql = readFileSync(path.join(dir, readdirSync(dir).find((f) => f.endsWith(suffix))!), "utf8");
  const block = sql.slice(sql.indexOf(`-- ${marker}_START`), sql.indexOf(`-- ${marker}_END`));
  return block.slice(block.indexOf("$json$") + 6, block.lastIndexOf("$json$"));
};
const json = read("_onboarding_v8_copy.sql", "ONBOARDING_V8");
const v7 = onboardingFlowSchema.parse(JSON.parse(read("_onboarding_v7.sql", "ONBOARDING_V7")));
const answers = {
  reason: "habits", days_now: 1, weekly_commitment: 4, obstacles: ["busy"], tried: ["apps"], squad: "none",
  display_name: "Sam", city: 5419384, training_environment: "home", watch: "apple_watch",
};

describe("onboarding flow v8 (from the migration)", () => {
  const flow = onboardingFlowSchema.parse(JSON.parse(json));

  it("keeps v7's screens, answers and branches, so no app update is needed", () => {
    expect(flow.version).toBe(8);
    expect(flow.steps.map((s) => [s.id, s.type, s.field])).toEqual(v7.steps.map((s) => [s.id, s.type, s.field]));
    for (const watch of ["apple_watch", "other", "no"]) expect(pathFor(flow, { ...answers, watch })).toEqual(pathFor(v7, { ...answers, watch }));
  });

  it("no longer promises evidence, boards or seasons the app doesn't have", () => {
    expect(json).not.toMatch(/GPS|phone motion|phone is enough|the world|January|December/);
    expect(json).toMatch(/Four seasons a year/);
    expect(json).not.toMatch(/\bPro\b/);
    expect(json).not.toMatch(/\busers?\b/i);
  });
});
