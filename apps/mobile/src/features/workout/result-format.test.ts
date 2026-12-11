import { describe, expect, it } from "vitest";
import { cardDuration } from "./result-format";

describe("cardDuration", () => {
  it("shows minutes, hours and minutes, or seconds under a minute", () => {
    expect(cardDuration(42)).toBe("42m");
    expect(cardDuration(95)).toBe("1h 35m");
    expect(cardDuration(8 / 60)).toBe("8s");
    expect(cardDuration(0)).toBe("1s");
  });
});
