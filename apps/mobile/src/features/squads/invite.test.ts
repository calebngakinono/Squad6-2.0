import { describe, expect, it } from "vitest";
import { inTwo, inviteMessage, inviteReason, placesOpen, spelledOut } from "./invite";

describe("inviteReason", () => {
  it("counts down to being ranked below four members", () => {
    expect(inviteReason("Sharks", 1)).toBe("3 more athletes and Sharks gets ranked.");
    expect(inviteReason("Sharks", 3)).toBe("1 more athlete and Sharks gets ranked.");
  });
  it("counts open seats from four up, and says nothing when full", () => {
    expect(inviteReason("Sharks", 4)).toBe("Room for 2 more.");
    expect(inviteReason("Sharks", 5)).toBe("Room for 1 more.");
    expect(inviteReason("Sharks", 6)).toBeNull();
  });
});

describe("inviteMessage", () => {
  it("carries the name, the code and the link", () => {
    expect(inviteMessage("Sharks", "FE4FDC5L")).toBe("There’s a place for you in Sharks on Squad Six. Code: FE4F DC5L\nsquadsix-dev://join?code=FE4FDC5L");
  });
});

describe("an invite code", () => {
  it("is written in two halves and read out letter by letter", () => {
    expect(inTwo("FE4FDC5L")).toBe("FE4F DC5L");
    expect(spelledOut("FE4FDC5L")).toBe("F E 4 F, D C 5 L");
  });
});

describe("placesOpen", () => {
  it("counts what is left of six", () => {
    expect(placesOpen(1)).toBe("5 places open");
    expect(placesOpen(5)).toBe("1 place open");
  });
});
