import { describe, expect, it } from "vitest";
import { firstName, goalLabel, initials } from "./view";

describe("initials", () => {
  it("takes the first and last word, or one letter for one word", () => {
    expect(initials("Sam Lee")).toBe("SL");
    expect(initials("ana maría de la cruz")).toBe("AC");
    expect(initials("Jo")).toBe("J");
    expect(initials(null)).toBe("?");
  });
});

describe("firstName", () => {
  it("is the first word of a name, or what stands in for a missing one", () => {
    expect(firstName("Noor QA")).toBe("Noor");
    expect(firstName("  Maximiliana Featherstonehaugh ")).toBe("Maximiliana");
    expect(firstName(null)).toBe("Athlete");
    expect(firstName("  ", "Someone")).toBe("Someone");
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
