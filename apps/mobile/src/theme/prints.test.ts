import { describe, expect, test } from "vitest";
import * as files from "./print-files";
import { artworkFor, editionOf } from "./prints";

// Reads the files on disk; plain JavaScript, so that Node's types stay out of the app.
type Check = { stale: () => string[]; unlisted: () => string[]; pictures: () => { path: string; size: [number, number] }[]; databaseNames: () => string[] };
const check: Check = await import(/* @vite-ignore */ new URL("../../../../design/assets/check.mjs", import.meta.url).href);

describe("the prints", () => {
  test("are what their drawings make (if not, run design/assets/build.mjs and docs.mjs)", () => expect(check.stale()).toEqual([]));
  test("are all in the manifest", () => expect(check.unlisted()).toEqual([]));

  test("have a small picture each: 56 points wide at three pixels a point", () => {
    const { prints, places, cups, medals } = files;
    const [coins, blocks] = [true, false].map((coin) => check.pictures().filter(({ path }) => path.includes("/medals/") === coin));
    expect(blocks).toHaveLength(Object.keys(prints).length + Object.keys(places).length + Object.keys(cups).length * 3);
    expect(blocks.filter(({ size: [w, h] }) => w !== 168 || h !== 210)).toEqual([]);
    expect(coins).toHaveLength(Object.keys(medals).length);
    expect(coins.filter(({ size: [w, h] }) => w !== 168 || h !== 168)).toEqual([]);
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
    for (const name of ["badge:workouts-7", "trophy:world-1", "trophy:city-4", "badge:toString", ""]) expect(artworkFor(name)).toBeNull();
  });

  test("carry the edition: a short month, or a season with its year", () => {
    expect([editionOf("2026-12"), editionOf("2027-winter"), editionOf("2026-fall"), editionOf(null), editionOf("someday")]).toEqual(["DEC ’26", "WINTER ’27", "FALL ’26", null, null]);
  });
});
