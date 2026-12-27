import { expect, it } from "vitest";
import { forgetAll, remembered } from "./remembered";

it("keeps what pages read until somebody signs out, and works for the next one", () => {
  const cups = remembered<number>();
  const names = remembered<string>();
  cups.set("me", 3);
  names.set("me", "Ari");
  expect(cups.get("me")).toBe(3);
  forgetAll();
  expect([cups.size, names.size]).toEqual([0, 0]);
  cups.set("next", 1);
  expect(cups.get("next")).toBe(1);
});
