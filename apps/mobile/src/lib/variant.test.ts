import { describe, expect, test } from "vitest";
import { appScheme, appVariant } from "./variant";

describe("app variant", () => {
  test("unknown or missing means development", () => {
    expect(appVariant(undefined)).toBe("development");
    expect(appVariant("prod")).toBe("development");
    expect(appVariant("staging")).toBe("staging");
    expect(appVariant("production")).toBe("production");
  });
  test("each variant has its own scheme", () => {
    expect(appScheme("production")).toBe("squadsix");
    expect(appScheme("staging")).toBe("squadsix-staging");
    expect(appScheme("development")).toBe("squadsix-dev");
  });
});
