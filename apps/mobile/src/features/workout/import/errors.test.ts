import { describe, expect, it } from "vitest";
import { importErrorMessage } from "./errors";

describe("importErrorMessage", () => {
  it("says why the server turned a workout down", () => {
    expect(importErrorMessage({ message: "manual_record" })).toMatch(/by hand/);
    expect(importErrorMessage({ message: "too_old" })).toMatch(/last 7 days/);
    expect(importErrorMessage({ message: "timezone_required" })).toMatch(/time zone/);
  });

  it("tells no connection from a problem of ours", () => {
    const offline = importErrorMessage({ message: "TypeError: Network request failed" });
    const ours = importErrorMessage({ message: "canceling statement due to statement timeout" });
    expect(offline).toMatch(/^Couldn't add it\. /);
    expect(offline).toMatch(/offline/);
    expect(ours).not.toBe(offline);
  });
});
