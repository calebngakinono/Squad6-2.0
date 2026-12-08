import { describe, expect, it } from "vitest";
import { average7, averageChange } from "./weight-trend";

const e = (local_date: string, weight_kg: number) => ({ local_date, weight_kg });

describe("weight trend", () => {
  it("averages the last 7 days only", () => {
    const entries = [e("2026-11-30", 90), e("2026-12-02", 80), e("2026-12-08", 82)];
    expect(average7(entries, "2026-12-08")).toBe(81);
    expect(average7([], "2026-12-08")).toBeNull();
  });
  it("compares with 4 weeks earlier when there's data for both", () => {
    const entries = [e("2026-11-09", 84), e("2026-11-10", 84.4), e("2026-12-07", 83), e("2026-12-08", 82.8)];
    expect(averageChange(entries, "2026-12-08")).toBe(-1.3);
    expect(averageChange([e("2026-12-08", 82)], "2026-12-08")).toBeNull();
  });
});
