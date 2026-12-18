import { describe, expect, it } from "vitest";
import { causeMessage, isOffline, loadErrorMessage } from "./errors";

describe("isOffline", () => {
  it("recognises a request that never reached the server", () => {
    expect(isOffline(new TypeError("Network request failed"))).toBe(true);
    expect(isOffline({ message: "TypeError: Network request failed", code: "" })).toBe(true);
    expect(isOffline({ message: "Failed to fetch" })).toBe(true);
    expect(isOffline(new TypeError("fetch failed"))).toBe(true);
  });

  it("treats an answer from the server as the server's problem", () => {
    expect(isOffline({ message: "Timed out acquiring connection from connection pool.", code: "PGRST003" })).toBe(false);
    expect(isOffline({ message: "upstream connect error", code: "503" })).toBe(false);
    expect(isOffline(null)).toBe(false);
    expect(isOffline(undefined)).toBe(false);
  });
});

describe("loadErrorMessage", () => {
  it("says offline only when the phone is offline", () => {
    expect(loadErrorMessage("your squad", new TypeError("Network request failed"))).toBe(
      "Couldn't load your squad. You seem to be offline. Try again once you're connected.",
    );
    expect(loadErrorMessage("your squad", { code: "PGRST003", message: "Timed out acquiring connection from connection pool." })).toBe(
      "Couldn't load your squad. Squad Six is having trouble on our side. Try again in a minute.",
    );
  });

  it("never blames the connection for an unknown error", () => {
    expect(causeMessage(new Error("boom"))).not.toMatch(/connection|offline/i);
  });

  it("explains the word filter and a suspended account instead of blaming the server", () => {
    expect(causeMessage({ message: "content_not_allowed" })).toMatch(/words Squad Six doesn't allow/);
    expect(causeMessage({ message: "account_suspended" })).toMatch(/suspended/);
  });
});
