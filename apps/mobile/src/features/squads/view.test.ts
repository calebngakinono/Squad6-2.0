import { describe, expect, it } from "vitest";
import type { Member } from "./api";
import { inOrder, leavingWords, memberFacts, mustRead, whoAgreed } from "./view";

const member = (userId: string, more: Partial<Member> = {}): Member => ({ userId, name: `${userId} QA`, city: "Denver, Colorado", role: "member", joinedAt: "2026-12-08T17:00:00Z", agreed: 0, ...more });
const maya = member("Maya", { role: "captain", agreed: 2, joinedAt: "2026-12-10T17:00:00Z" });
const noor = member("Noor", { agreed: 2 });
const eli = member("Eli", { agreed: 1 });

describe("people in Squad settings", () => {
  const now = new Date("2026-12-25T18:00:00Z");
  const whole = (words: string) => words.replaceAll(" ", "\u00A0");
  it("says where someone lives and since when they are here", () => {
    expect(memberFacts(noor, now, "UTC")).toEqual(["Denver, Colorado", whole("since Dec 8")]);
    expect(memberFacts({ ...noor, city: null }, now, "UTC")).toEqual([`In the squad ${whole("since Dec 8")}`]);
    expect(memberFacts({ ...noor, joinedAt: "2025-11-02T09:00:00Z" }, now, "UTC")).toEqual(["Denver, Colorado", whole("since Nov 2, 2025")]);
  });

  it("puts the captain first and keeps the order they came in", () => {
    expect(inOrder([noor, maya, eli]).map((m) => m.userId)).toEqual(["Maya", "Noor", "Eli"]);
  });
});

describe("agreeing", () => {
  it("names who has agreed to what stands now, me first", () => {
    expect(whoAgreed([maya, noor, eli], 2, "Noor").map((m) => m.userId)).toEqual(["Noor", "Maya"]);
  });

  it("asks whoever hasn’t read the latest version", () => {
    const squad = { members: [maya, noor, eli] };
    expect(mustRead(squad, { version: 2 }, "Eli")).toBe(true);
    expect(mustRead(squad, { version: 2 }, "Noor")).toBe(false);
    expect(mustRead(squad, null, "Eli")).toBe(false);
  });
});

describe("leaving", () => {
  it("says what happens to the points, and that a different squad waits a week", () => {
    const words = leavingWords({ members: [maya, noor], myRole: "member" }, "Noor");
    expect(words).toMatch(/^You keep your points, and the squad keeps what you earned for it\./);
    expect(words).toMatch(/A different squad has to wait a week\.$/);
  });

  it("names who takes over from the captain: whoever has been here longest", () => {
    expect(leavingWords({ members: [noor, eli, maya], myRole: "captain" }, "Maya")).toMatch(/^Noor becomes captain\. /);
  });

  it("closes a squad that nobody is left in, without a wait", () => {
    expect(leavingWords({ members: [maya], myRole: "captain" }, "Maya")).toBe("You’re the last one here, so the squad closes. You keep your points.");
  });
});
