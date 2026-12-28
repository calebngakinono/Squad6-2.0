import { describe, expect, it } from "vitest";
import { andList, joinParts, SEP, spoken, unbroken } from "./text";

describe("SEP", () => {
  it("is the bullet operator, never the zero-width middle dot in Overpass", () => {
    expect(SEP).toBe(" ∙ ");
    expect(SEP).not.toContain("·");
  });
});

describe("andList", () => {
  it("reads like a sentence at any length", () => {
    expect([[], ["Monday"], ["Monday", "Friday"], ["Monday", "Wednesday", "Friday"]].map(andList)).toEqual(["", "Monday", "Monday and Friday", "Monday, Wednesday and Friday"]);
  });
});

describe("joinParts", () => {
  it("joins the parts that exist", () => {
    expect(joinParts("Las Vegas, Nevada", "1 of 6 members")).toBe(`Las Vegas, Nevada${SEP}1 of 6 members`);
    expect(joinParts("Denver", null, "", false, "4 members")).toBe(`Denver${SEP}4 members`);
    expect(joinParts()).toBe("");
  });
});

describe("spoken", () => {
  it("reads the dot between the parts as a pause", () => {
    expect(spoken(joinParts("Gym", "53 min"))).toBe("Gym, 53 min");
    expect(spoken("Rest day")).toBe("Rest day");
  });
});

describe("unbroken", () => {
  it("keeps a word with a hyphen on one line, and looks the same", () => {
    expect(unbroken("National Runner-up")).toBe("National Runner\u2060-\u2060up");
    expect(unbroken("National Runner-up").replaceAll("\u2060", "")).toBe("National Runner-up");
    expect(unbroken("City Champion")).toBe("City Champion");
  });
});
