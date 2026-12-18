import { describe, expect, it } from "vitest";
import { cardDuration, formatDistance } from "./result-format";

describe("cardDuration", () => {
  it("shows minutes, hours and minutes, or seconds under a minute", () => {
    expect(cardDuration(42)).toBe("42m");
    expect(cardDuration(95)).toBe("1h 35m");
    expect(cardDuration(8 / 60)).toBe("8s");
    expect(cardDuration(0)).toBe("1s");
  });
});

describe("formatDistance", () => {
  it("shows kilometres or miles", () => {
    expect(formatDistance(5000, false)).toBe("5.00 km");
    expect(formatDistance(1609.344, true)).toBe("1.00 mi");
  });
});
