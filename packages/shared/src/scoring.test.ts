import { describe, expect, it } from "vitest";
import { rulesAt, scoringVersionSchema } from "./scoring";

const config = { base: 170, min_active_min: { hiit: 15, default: 20 }, categories: { heart_rate: { min_coverage: 0.7, min_range_bpm: 5 }, motion: { min_coverage: 0.6 } } };
const version = (active_from: string | null, more: object = {}) => scoringVersionSchema.parse({ active_from, config: { ...config, ...more } });

describe("rulesAt", () => {
  it("is the newest version that was on when the workout started", () => {
    const first = version("2026-12-01T00:00:00+00:00");
    const second = version("2027-01-01T00:00:00+00:00", { min_active_min: { default: 25 } });
    const draft = version(null, { min_active_min: { default: 5 } });
    const all = [second, draft, first];
    expect(rulesAt(all, new Date("2026-12-20T10:00:00Z"))?.min_active_min).toEqual({ hiit: 15, default: 20 });
    expect(rulesAt(all, new Date("2027-01-02T10:00:00Z"))?.min_active_min).toEqual({ default: 25 });
  });

  it("is null before points began, and while they are off", () => {
    expect(rulesAt([version("2026-12-10T00:00:00Z")], new Date("2026-12-09T23:00:00Z"))).toBeNull();
    expect(rulesAt([version(null)], new Date("2026-12-20T10:00:00Z"))).toBeNull();
    expect(rulesAt([], new Date())).toBeNull();
  });

  it("is null for a version that is written another way, so nothing is promised from it", () => {
    const other = scoringVersionSchema.parse({ active_from: "2026-12-01T00:00:00Z", config: { tiers: [1, 2] } });
    expect(rulesAt([other], new Date("2026-12-20T10:00:00Z"))).toBeNull();
  });
});
