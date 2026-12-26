import { describe, expect, test } from "vitest";
import { isTabAddress, primaryTabs, squadBadge, tabBottomInset, tabLink } from "./tabs";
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

  test("a bar above the tabs gets its room on both, and only there", () => {
    expect(tabBottomInset(34, "ios", true, 60)).toBe(layout.tabClearance + 60);
    expect(tabBottomInset(170, "ios", true, 60)).toBe(170);
    expect(tabBottomInset(16, "android", true, 60)).toBe(76);
    expect(tabBottomInset(34, "ios", false, 60)).toBe(34);
  });

  test("the five published destinations keep their routes and order", () => {
    expect(primaryTabs.map(tab => tab.name)).toEqual(["index", "squad", "standings", "nutrition", "social"]);
    expect(new Set(primaryTabs.map(tab => tab.label)).size).toBe(5);
  });

  test("an address is a tab with or without a query, and a screen that only sounds like one is not", () => {
    for (const address of ["/", "/squad", "/squad?view=challenges", "/standings", "/nutrition", "/social", "squadsix://squad?view=challenges", "squadsix-dev:///social"]) {
      expect(isTabAddress(address)).toBe(true);
    }
    for (const address of ["/index", "/squad-page/1", "/squad-commitments", "/social-post/1", "/nutrition-week", "squadsix://settings", "squadsix://join?code=FE4FDC5L"]) {
      expect(isTabAddress(address)).toBe(false);
    }
  });

  test("a link into a tab says when it was followed, and no other address is touched", () => {
    expect(tabLink("/squad", 5)).toBe("/squad?at=5");
    expect(tabLink("squadsix://squad?view=challenges", 5)).toBe("squadsix://squad?view=challenges&at=5");
    for (const address of ["/past-workout/1", "squadsix://join?code=FE4FDC5L", "squadsix://sign-in#token=a&type=b"]) {
      expect(tabLink(address, 5)).toBe(address);
    }
  });

  test("the Squad badge disappears at zero and stays compact for long counts", () => {
    expect(squadBadge(0)).toBeUndefined();
    expect(squadBadge(1)).toBe("1");
    expect(squadBadge(99)).toBe("99");
    expect(squadBadge(100)).toBe("99+");
  });
});
