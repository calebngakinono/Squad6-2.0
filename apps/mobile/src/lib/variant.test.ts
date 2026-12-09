import { describe, expect, test } from "vitest";
import { appBundle, appScheme, appVariant } from "./variant";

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
  test("each variant has its own bundle ID; staging keeps the original TestFlight app", () => {
    expect(appBundle("production")).toBe("com.squadsix.app.prod");
    expect(appBundle("staging")).toBe("com.squadsix.app");
    expect(appBundle("development")).toBe("com.squadsix.app.dev");
  });
});
