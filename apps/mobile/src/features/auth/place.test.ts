import { describe, expect, it } from "vitest";
import { placeFor } from "./place";

const session = { loading: false, signedIn: true } as const;

describe("placeFor", () => {
  it("shows nothing on a fresh start until it is known who is here", () => {
    expect(placeFor(null, { loading: true, signedIn: false, status: "loading" })).toBeNull();
    expect(placeFor(null, { ...session, status: "loading" })).toBeNull();
    expect(placeFor(null, { loading: false, signedIn: false, status: "loading" })).toBe("out");
  });

  it("keeps the signed-out screens while a new sign-in loads", () => {
    expect(placeFor("out", { ...session, status: "loading" })).toBe("out");
    expect(placeFor("out", { ...session, status: "done" })).toBe("app");
    expect(placeFor("out", { ...session, status: "needed" })).toBe("setup");
  });

  it("never shows one account's screens while another's load", () => {
    expect(placeFor("app", { ...session, status: "loading" })).toBeNull();
    expect(placeFor("setup", { ...session, status: "loading" })).toBeNull();
  });

  it("opens the app when the onboarding check fails, and leaves it on signing out", () => {
    expect(placeFor("out", { ...session, status: "error" })).toBe("app");
    expect(placeFor("app", { loading: false, signedIn: false, status: "loading" })).toBe("out");
  });
});
