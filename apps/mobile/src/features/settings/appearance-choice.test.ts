import { describe, expect, it } from "vitest";
import { colorSchemeOverride, parseAppearance } from "./appearance-choice";

describe("parseAppearance", () => {
  it("keeps a chosen look, and is dark by default", () => {
    expect(parseAppearance("light")).toBe("light");
    expect(parseAppearance("dark")).toBe("dark");
    expect(parseAppearance("system")).toBe("system");
    expect(parseAppearance(null)).toBe("dark");
    expect(parseAppearance("sepia")).toBe("dark");
  });
});

describe("colorSchemeOverride", () => {
  it("forces light or dark, or hands control back to the phone", () => {
    expect(colorSchemeOverride("light")).toBe("light");
    expect(colorSchemeOverride("dark")).toBe("dark");
    expect(colorSchemeOverride("system")).toBe("unspecified");
  });
});
