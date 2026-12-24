import { describe, expect, test } from "vitest";
import { primaryTabs, squadBadge, tabBottomInset } from "./tabs";
import { layout } from "./tokens";

describe("native tab boundaries", () => {
  test("the floating iOS bar clears short first-layout insets without doubling larger ones", () => {
    expect(tabBottomInset(34, "ios", true)).toBe(layout.tabClearance);
    expect(tabBottomInset(112, "ios", true)).toBe(112);
  });

  test("detail stacks and Android keep their measured insets", () => {
    expect(tabBottomInset(34, "ios", false)).toBe(34);
    expect(tabBottomInset(16, "android", true)).toBe(16);
    expect(tabBottomInset(0, "android", true)).toBe(0);
  });

  test("the five published destinations keep their routes and order", () => {
    expect(primaryTabs.map(tab => tab.name)).toEqual(["index", "squad", "standings", "nutrition", "social"]);
    expect(new Set(primaryTabs.map(tab => tab.label)).size).toBe(5);
  });

  test("the Squad badge disappears at zero and stays compact for long counts", () => {
    expect(squadBadge(0)).toBeUndefined();
    expect(squadBadge(1)).toBe("1");
    expect(squadBadge(99)).toBe("99");
    expect(squadBadge(100)).toBe("99+");
  });
});
