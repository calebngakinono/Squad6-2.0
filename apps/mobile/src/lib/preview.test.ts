import { describe, expect, it } from "vitest";
import { needsToggle, previewRows } from "./preview";

describe("previewRows", () => {
  const rows = [1, 2, 3, 4, 5, 6, 7, 8];

  it("shows the first few when collapsed and everything when expanded", () => {
    expect(previewRows(rows, 3, false)).toEqual([1, 2, 3]);
    expect(previewRows(rows, 3, true)).toEqual(rows);
    expect(previewRows([1, 2], 3, false)).toEqual([1, 2]);
  });

  it("keeps my own row visible even when it is past the cut, in order", () => {
    expect(previewRows(rows, 3, false, (r) => r === 7)).toEqual([1, 2, 3, 7]);
    expect(previewRows(rows, 3, false, (r) => r === 2)).toEqual([1, 2, 3]);
  });
});

describe("needsToggle", () => {
  it("is true only when some rows are hidden", () => {
    expect(needsToggle([1, 2, 3], 3)).toBe(false);
    expect(needsToggle([1, 2, 3, 4], 3)).toBe(true);
  });
});
