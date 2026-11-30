import { describe, expect, test } from "vitest";
import { countable } from "./countable";

describe("countable", () => {
  test("plain integers and grouped numbers count", () => {
    expect(countable("12")).toEqual({ value: 12, decimals: 0, grouped: false });
    expect(countable("1,280")).toEqual({ value: 1280, decimals: 0, grouped: true });
  });

  test("decimals keep their places", () => {
    expect(countable("5.24")).toEqual({ value: 5.24, decimals: 2, grouped: false });
  });

  test("times, words and dashes are shown as they are", () => {
    expect(countable("12:04")).toBeNull();
    expect(countable("Not recorded")).toBeNull();
    expect(countable("–")).toBeNull();
    expect(countable("5:12 /km")).toBeNull();
  });
});
