import { describe, expect, test } from "vitest";
import * as files from "./print-files";
import { artworkFor, cupOf, editionOf } from "./prints";
import { inProof, proofInksOn } from "./proof";
import { palette } from "./tokens";

// Reads the files on disk; plain JavaScript, so that Node's types stay out of the app.
type Check = { stale: () => string[]; unlisted: () => string[]; pictures: () => { path: string; size: [number, number] }[]; databaseNames: () => string[] };
const check: Check = await import(/* @vite-ignore */ new URL("../../../../design/assets/check.mjs", import.meta.url).href);

describe("the prints", () => {
  test("are what their drawings make (if not, run design/assets/build.mjs and docs.mjs)", () => expect(check.stale()).toEqual([]));
  test("are all in the manifest", () => expect(check.unlisted()).toEqual([]));

  test("have ready-made pictures with three pixels to the point: 56 and 124 points wide, a squad's shield 40 points tall", () => {
    const { prints, places, cups, medals, emblems, emblemSets } = files;
    const count = (all: object) => Object.keys(all).length;
    const found = new Map<string, number>();
    for (const { path, size } of check.pictures()) {
      const kind = `${path.split("/").at(-2)} ${size.join(" × ")}`;
      found.set(kind, (found.get(kind) ?? 0) + 1);
    }
    expect(Object.fromEntries(found)).toEqual({
      "prints 168 × 210": count(prints),
      "prints 372 × 465": count(prints) * 3, // finished, and a first proof on dark and on light paper
      "places 168 × 210": count(places),
      "places 372 × 465": count(places),
      "cups 168 × 210": count(cups) * 3,
      "cups 372 × 465": count(cups) * 3,
      "medals 168 × 168": count(medals) * 3, // the same
      "emblems 108 × 120": count(emblems) * count(emblemSets),
    });
  });

  test("have their first proofs in the theme's own colors", () => {
    expect(files.proofInks).toEqual({ dark: proofInksOn(palette.dark), light: proofInksOn(palette.light) });
    expect(inProof("#000000", files.proofInks.dark)).toBe(palette.dark.surfaceRaised.toLowerCase());
    expect(inProof("#FFFFFF", files.proofInks.light)).toBe("#fefefe");
  });

  test("cover every achievement in the database", () => {
    const names = check.databaseNames();
    expect(names.length).toBeGreaterThanOrEqual(41);
    expect(names.filter((name) => !artworkFor(name, "2026-fall"))).toEqual([]);
  });

  test("put a title's cup in the season it was won in", () => {
    expect(artworkFor("trophy:squad-city-2", "2027-spring")).toMatchObject({ drawing: files.places.spring.drawing, cup: { drawing: files.cups["city-squad"].drawing, metal: 2 } });
    expect(artworkFor("trophy:national-1", null)).toMatchObject({ drawing: files.places.winter.drawing, cup: { metal: 1 } });
  });

  test("are left out for artwork this version doesn't know", () => {
    for (const name of ["badge:workouts-7", "trophy:world-1", "trophy:city-4", "badge:toString", ""]) expect([artworkFor(name), cupOf(name)]).toEqual([null, null]);
  });

  test("carry the edition: a short month, or a season with its year", () => {
    expect([editionOf("2026-12"), editionOf("2027-winter"), editionOf("2026-fall"), editionOf(null), editionOf("someday")]).toEqual(["DEC ’26", "WINTER ’27", "FALL ’26", null, null]);
  });
});
