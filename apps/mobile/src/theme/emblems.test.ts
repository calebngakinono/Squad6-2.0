import { describe, expect, test } from "vitest";
import { emblemOf } from "./emblems";
import { emblems, emblemSets } from "./print-files";

// Ids as the database makes them, but the same in every run.
const ids = Array.from({ length: 2400 }, (_, i) => `${(i * 2654435761 >>> 0).toString(16).padStart(8, "0")}-0000-4000-8000-${i.toString(16).padStart(12, "0")}`);
const key = (id: string) => {
  const { scene, colors } = emblemOf(id);
  return `${scene}/${colors.rim}/${colors.sky}`;
};

describe("a squad's emblem", () => {
  test("never changes for a squad", () => {
    const id = "97ed9d71-bbdf-4b42-9ea0-0bfddf7eb7c8";
    expect(emblemOf(id)).toEqual(emblemOf(id));
    // Changing the lists or the hash gives every squad a new emblem. If this fails, that is what happened.
    expect([id, "00000000-0000-4000-8000-000000000000", "ffffffff-ffff-4fff-bfff-ffffffffffff"].map(key)).toMatchInlineSnapshot(`
      [
        "cairn/#BBEF98/#2F8E9C",
        "river/#F5CD77/#7A2E3E",
        "fire/#9ADFFA/#14406B",
      ]
    `);
  });

  test("uses every scene in every color set, about equally often", () => {
    const seen = new Map<string, number>();
    for (const id of ids) seen.set(key(id), (seen.get(key(id)) ?? 0) + 1);
    expect(seen.size).toBe(Object.keys(emblems).length * Object.keys(emblemSets).length);
    expect(Math.max(...seen.values())).toBeLessThan((ids.length / seen.size) * 2.5);
  });

  test("has a color for every tone its drawing names", () => {
    for (const set of Object.values(emblemSets)) expect(Object.keys(set).sort()).toEqual(["air", "dark", "disc", "lit", "mid", "rim", "shade", "sky"]);
  });
});
