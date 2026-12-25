import { describe, expect, it } from "vitest";
import { goalLabel, initials } from "./view";

describe("initials", () => {
  it("takes the first and last word, or one letter for one word", () => {
    expect(initials("Sam Lee")).toBe("SL");
    expect(initials("ana maría de la cruz")).toBe("AC");
    expect(initials("Jo")).toBe("J");
    expect(initials(null)).toBe("?");
  });
});

describe("goalLabel", () => {
  it("shows days out of the goal, days alone without one, and keeps counting past it", () => {
    expect(goalLabel(2, 4)).toBe("2 of 4 days");
    expect(goalLabel(0, 1)).toBe("0 of 1 day");
    expect(goalLabel(5, 4)).toBe("5 of 4 days");
    expect(goalLabel(1, null)).toBe("1 day");
  });
});
