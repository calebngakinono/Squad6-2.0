import { describe, expect, it } from "vitest";
import { askedWhen, doorOf, doorWords, lampsAt, seekingWords, whoIsIn, type Invitation } from "./joining";

const invitation = (members: number, more: Partial<Invitation> = {}): Invitation => ({
  squad: { id: "sharks", name: "Sharks", city: "Denver, Colorado", members },
  about: null,
  mine: null,
  request: null,
  ...more,
});

describe("doorOf", () => {
  it("is open while there is a place", () => {
    expect(doorOf(invitation(5))).toBe("open");
    expect(doorOf(invitation(6))).toBe("full");
  });
  it("remembers a request, also after the last place went", () => {
    expect(doorOf(invitation(4, { request: "r1" }))).toBe("asked");
    expect(doorOf(invitation(6, { request: "r1" }))).toBe("asked");
  });
  it("needs no code: the squad's own page asks the same", () => {
    const squad = { id: "sharks", members: 4 };
    expect(doorOf({ squad, mine: null, request: null })).toBe("open");
    expect(doorOf({ squad, mine: null, request: "r1" })).toBe("asked");
  });
  it("knows somebody who has a squad", () => {
    expect(doorOf(invitation(4, { mine: { id: "sharks", name: "Sharks" } }))).toBe("mine");
    expect(doorOf(invitation(4, { mine: { id: "owls", name: "Owls" } }))).toBe("elsewhere");
  });
});

describe("lampsAt", () => {
  it("lights everybody's lamp, whoever has trained today", () => {
    expect(lampsAt("open", 4)).toEqual(["lit", "lit", "lit", "lit", "you", "open"]);
    expect(lampsAt("full", 6)).toEqual(Array(6).fill("lit"));
  });
  it("hangs yours up once you have asked", () => {
    expect(lampsAt("asked", 4)).toEqual(["lit", "lit", "lit", "lit", "asked", "open"]);
    expect(lampsAt("asked", 6)).toEqual(Array(6).fill("lit"));
  });
  it("asks nobody who couldn't come", () => {
    expect(lampsAt("elsewhere", 4)).toEqual(["lit", "lit", "lit", "lit", "open", "open"]);
    expect(lampsAt("mine", 1)).toEqual(["lit", ...Array(5).fill("open")]);
  });
});

describe("the words", () => {
  it("counts who is in and what is open", () => {
    expect(whoIsIn(1)).toBe("1 athlete, 5 places open");
    expect(whoIsIn(5)).toBe("5 athletes, 1 place open");
    expect(whoIsIn(6)).toBe("6 athletes");
  });
  it("says what stands in the way", () => {
    expect(doorWords("elsewhere", invitation(4, { mine: { id: "owls", name: "Owls" } })).title).toBe("You’re in Owls");
    expect(doorWords("asked", invitation(6, { request: "r1" })).text).toContain("All six places are taken right now");
    expect(doorWords("asked", invitation(4, { request: "r1" })).text).toContain("The captain sees your request");
  });
});

describe("while they wait", () => {
  it("says who has the request", () => {
    expect(seekingWords([]).title).toBe("Find your squad");
    expect(seekingWords([{ squadName: "Owls" }])).toEqual({ title: "Waiting for a yes", line: "Owls has your request." });
    expect(seekingWords([{ squadName: "Owls" }, { squadName: "Sharks" }]).line).toBe("2 squads have your request.");
  });
  it("says when they asked", () => {
    const today = new Date(2026, 11, 25, 12);
    expect(askedWhen(new Date(2026, 11, 25, 8).toISOString(), today)).toBe("Asked today");
    expect(askedWhen(new Date(2026, 11, 24, 23).toISOString(), today)).toBe("Asked yesterday");
    expect(askedWhen(new Date(2026, 11, 21, 8).toISOString(), today)).toBe("Asked on Mon, Dec 21");
  });
});
