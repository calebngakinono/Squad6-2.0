import { describe, expect, it } from "vitest";
import { inviteMessage } from "./invite";
import { inviteCharacters, inviteCodeFromPath } from "./invite-link";

describe("inviteCodeFromPath", () => {
  it("finds the code in the app's own link and in the path the router sees", () => {
    expect(inviteCodeFromPath("squadsix://join?code=FE4FDC5L")).toBe("FE4FDC5L");
    expect(inviteCodeFromPath("squadsix-staging://join?code=FE4FDC5L")).toBe("FE4FDC5L");
    expect(inviteCodeFromPath("/join?code=fe4f-dc5l")).toBe("FE4FDC5L");
    expect(inviteCodeFromPath("/join?ref=x&code=FE4FDC5L")).toBe("FE4FDC5L");
  });

  it("ignores other links and bad codes", () => {
    expect(inviteCodeFromPath("/standings")).toBeNull();
    expect(inviteCodeFromPath("/join")).toBeNull();
    expect(inviteCodeFromPath("/join?code=NOPE")).toBeNull();
    expect(inviteCodeFromPath("/join?code=%E0%A4%A")).toBeNull();
  });
});

describe("inviteCharacters", () => {
  it("takes what is typed, however it is grouped", () => {
    expect(inviteCharacters("fe4f")).toBe("FE4F");
    expect(inviteCharacters("fe4f dc5l")).toBe("FE4FDC5L");
    expect(inviteCharacters("FE4F-DC5L")).toBe("FE4FDC5L");
  });

  it("leaves out what is never in a code", () => {
    expect(inviteCharacters("FO1E0I")).toBe("FE");
  });

  it("finds the code in a pasted invitation", () => {
    expect(inviteCharacters(inviteMessage("Code Breakers", "FE4FDC5L"))).toBe("FE4FDC5L");
    expect(inviteCharacters(`${inviteMessage("Code Breakers", "FE4FDC5L")} See you on Saturday!`)).toBe("FE4FDC5L");
    expect(inviteCharacters("Join us! Code: FE4F DC5L")).toBe("FE4FDC5L");
  });
});
