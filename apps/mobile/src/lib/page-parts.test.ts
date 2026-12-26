import { describe, expect, it } from "vitest";
import { keepParts, part, readParts } from "./page-parts";

const offline = () => Promise.reject(new TypeError("Network request failed"));
const broken = () => Promise.reject({ code: "503", message: "upstream connect error" });

describe("readParts", () => {
  it("reads every part, and has nothing to say when they all arrive", async () => {
    expect(await readParts({ squad: part("your squad", Promise.resolve("Early Birds")), days: part("your week", Promise.resolve(2)) })).toEqual({
      parts: { squad: "Early Birds", days: 2 },
      missing: [],
      error: null,
      offline: false,
    });
  });

  it("leaves only the part out that failed, and names it", async () => {
    const page = await readParts({ squad: part("your squad", Promise.resolve("Early Birds")), days: part("your week", broken()) });
    expect(page.parts).toEqual({ squad: "Early Birds", days: null });
    expect(page.missing).toEqual(["days"]);
    expect(page.error).toBe("Couldn't load your week. Squad Six is having trouble on our side. Try again in a minute.");
    expect(page.offline).toBe(false);
  });

  it("says it once when several fail, and says when it is the connection", async () => {
    expect((await readParts({ a: part("your squad", broken()), b: part("your week", broken()) })).error).toMatch(/^Couldn't load all updates\./);
    expect(await readParts({ a: part("your squad", offline()), b: part("your week", offline()) })).toEqual({
      parts: { a: null, b: null },
      missing: ["a", "b"],
      error: "You’re offline. Some updates are unavailable until you reconnect.",
      offline: true,
    });
  });
});

describe("keepParts", () => {
  it("keeps what was read before where nothing new came, and takes everything that did", () => {
    expect(keepParts({ squad: "Early Birds", days: 2 } as object, { parts: { squad: null, days: 0 }, missing: ["squad"] })).toEqual({ squad: "Early Birds", days: 0 });
  });

  it("doesn't take an empty answer for a failed one: whoever has left their city has none", () => {
    expect(keepParts({ city: "Denver" } as object, { parts: { city: null }, missing: [] })).toEqual({ city: null });
  });
});
