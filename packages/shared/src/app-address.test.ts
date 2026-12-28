import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { currentAddress } from "./app-address";

describe("currentAddress", () => {
  it("opens challenges inside Squad, where they moved", () => {
    expect(currentAddress("/challenges")).toBe("/squad?view=challenges");
    expect(currentAddress("squadsix://challenges")).toBe("/squad?view=challenges");
    expect(currentAddress("squadsix-staging:///challenges?from=push")).toBe("/squad?view=challenges");
  });

  it("leaves every other address as it came", () => {
    for (const address of ["", "/", "/squad", "/squad?view=challenges", "/past-workout/1", "/join?code=FE4FDC5L", "squadsix://join?code=FE4FDC5L", "/challenges/1"]) {
      expect(currentAddress(address)).toBe(address);
    }
  });
});

// Nothing else checks the addresses in the database functions against the screens the app has.
it("every address the server sends opens a screen that exists", () => {
  const migrations = new URL("../../../supabase/migrations/", import.meta.url);
  const sent = new Set(
    readdirSync(migrations).flatMap((file) =>
      [...readFileSync(new URL(file, migrations), "utf8").matchAll(/'(\/[a-z][a-z-]*)(?:[/?][^']*)?'/g)].map((match) => match[1]),
    ),
  );
  const app = new URL("../../../apps/mobile/src/app/", import.meta.url);
  const screens = [...readdirSync(app), ...readdirSync(new URL("(tabs)/", app))].map((name) => `/${name.replace(/\.tsx$/, "")}`);
  expect(sent).toContain("/challenges");
  expect(sent).toContain("/past-workout");
  expect([...sent].filter((address) => !screens.includes(currentAddress(address).replace(/\?.*/, "")))).toEqual([]);
});
