/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { firstIncompleteStepId, onboardingFlowSchema, pathFor, profileUpdates } from "./onboarding";

// Flow v5 (replaced by v6 on 2026-12-17): v4 plus "Do you wear an Apple Watch?" after the account step, and for a watch
// wearer a screen on allowing heart rate in Apple Health (2026-12-13).
const dir = path.join(import.meta.dirname, "../../../supabase/migrations");
const file = readdirSync(dir).find((f) => f.endsWith("_onboarding_v5.sql"))!;
const sql = readFileSync(path.join(dir, file), "utf8");
const block = sql.slice(sql.indexOf("-- ONBOARDING_V5_START"), sql.indexOf("-- ONBOARDING_V5_END"));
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
  watch: "yes",
};

describe("onboarding flow v5 (from the migration)", () => {
  const flow = onboardingFlowSchema.parse(JSON.parse(json));

  it("asks about a watch right after the account, and shows the heart-rate screen only to watch wearers", () => {
    expect(flow.version).toBe(5);
    const yes = pathFor(flow, complete);
    expect(yes).toHaveLength(18);
    expect(yes.slice(14)).toEqual(["signup", "watch", "watch_setup", "paywall"]);
    const no = pathFor(flow, { ...complete, watch: "no" });
    expect(no).toHaveLength(17);
    expect(no.slice(14)).toEqual(["signup", "watch", "paywall"]);
  });

  it("uses a layout older app builds already know, so their onboarding still loads", () => {
    const setup = flow.steps.find((s) => s.id === "watch_setup")!;
    expect(setup.type === "info" && setup.layout).toBe("how_it_works");
    expect(JSON.stringify(setup)).toMatch(/Turn On All/);
  });

  it("keeps v4's profile answers, and needs the watch answer to finish", () => {
    expect(profileUpdates(flow, complete)).toEqual({ display_name: "Sam", city: 5419384, weekly_commitment: 4 });
    expect(firstIncompleteStepId(flow, complete)).toBeNull();
    expect(firstIncompleteStepId(flow, { ...complete, watch: undefined } as never)).toBe("watch");
  });

  it("calls people athletes, never users", () => {
    expect(json).not.toMatch(/\busers?\b/i);
  });
});
