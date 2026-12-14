import type { AttachedEvidence } from "@squad-six/shared";
import { describe, expect, it } from "vitest";
import { canRecheckHeartRate, fromWatch, toHeartRateRecheck } from "./heart-rate";

const now = Date.parse("2026-12-13T12:00:00Z");
const soccer: AttachedEvidence = {
  provider: "healthkit",
  external_record_id: "HK-SOCCER",
  source_name: "Caleb’s Apple Watch",
  device_name: "Apple Watch",
  started_at: "2026-12-12T05:20:11Z",
  ended_at: "2026-12-12T06:54:41Z",
  overlap: 1,
  hr_samples: null,
  hr_avg: null,
};

describe("heart rate on watch workouts", () => {
  it("recognises a watch by its device or source name", () => {
    expect(fromWatch({ device_name: "Apple Watch", source_name: "Ladder" })).toBe(true);
    expect(fromWatch({ deviceName: null, sourceName: "Caleb’s Apple Watch" })).toBe(true);
    expect(fromWatch({ device_name: "iPhone", source_name: "Strava" })).toBe(false);
    expect(fromWatch({ device_name: null, source_name: null })).toBe(false);
  });

  it("offers a re-check for a recent watch record stored without heart rate", () => {
    expect(canRecheckHeartRate(soccer, "2026-12-12T06:54:41Z", now)).toBe(true);
  });

  it("but not when heart rate is already there, it isn't from a watch, it's too old, or not from Apple Health", () => {
    expect(canRecheckHeartRate({ ...soccer, hr_samples: 900, hr_avg: 150 }, "2026-12-12T06:54:41Z", now)).toBe(false);
    expect(canRecheckHeartRate({ ...soccer, device_name: "iPhone", source_name: "Strava" }, "2026-12-12T06:54:41Z", now)).toBe(false);
    expect(canRecheckHeartRate(soccer, "2026-12-05T06:54:41Z", now)).toBe(false);
    expect(canRecheckHeartRate({ ...soccer, provider: "health_connect" }, "2026-12-12T06:54:41Z", now)).toBe(false);
    expect(canRecheckHeartRate(soccer, null, now)).toBe(false);
  });

  it("sends only the record id and the heart-rate summary", () => {
    expect(toHeartRateRecheck(soccer, { samples: 900, minutes: 94, min: 88, avg: 151, max: 186 })).toEqual({
      provider: "healthkit", id: "HK-SOCCER", hr_samples: 900, hr_minutes: 94, hr_min: 88, hr_avg: 151, hr_max: 186,
    });
  });
});
