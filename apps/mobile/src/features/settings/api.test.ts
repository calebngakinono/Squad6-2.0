import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));

describe("settingsErrorMessage", async () => {
  const { settingsErrorMessage } = await import("./api");

  it("explains the weekly limit on time zone changes", () => {
    expect(settingsErrorMessage({ message: "home timezone can change once every 7 days" })).toMatch(/last 7 days/);
  });

  it("falls back to offline or server trouble, by cause", () => {
    expect(settingsErrorMessage(new Error("fetch failed"))).toMatch(/offline/);
    expect(settingsErrorMessage(undefined)).toMatch(/having trouble on our side/);
  });
});
