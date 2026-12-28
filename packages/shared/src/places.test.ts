import { describe, expect, it } from "vitest";
import { checkAtPlace, distanceMeters, placeAt, placeInputSchema } from "./places";

const gym = { latitude: 39.7392, longitude: -104.9903, accuracy: 10 };
// About 111 m per 0.001 degree of latitude.
const north = (m: number) => ({ latitude: gym.latitude + m / 111_195, longitude: gym.longitude, accuracy: 10 });

describe("distanceMeters", () => {
  it("measures short distances", () => {
    expect(Math.round(distanceMeters(gym, north(100)))).toBe(100);
    expect(distanceMeters(gym, gym)).toBe(0);
  });
});

describe("checkAtPlace", () => {
  it("matches within 150 m", () => {
    expect(checkAtPlace(gym, north(120))).toEqual({ matched: true });
    expect(checkAtPlace(gym, north(400))).toEqual({ matched: false, reason: "far" });
  });
  it("won't decide from a vague reading", () => {
    expect(checkAtPlace(gym, { ...north(10), accuracy: 1500 })).toEqual({ matched: false, reason: "imprecise" });
    expect(checkAtPlace(gym, { ...north(10), accuracy: null })).toEqual({ matched: false, reason: "imprecise" });
  });
  it("never matches a simulated location", () => {
    expect(checkAtPlace(gym, { ...gym, mocked: true })).toEqual({ matched: false, reason: "simulated" });
  });
});

describe("placeAt", () => {
  it("picks the nearest matching place", () => {
    const places = [
      { id: "far", spot: north(1000) },
      { id: "near", spot: north(20) },
      { id: "close", spot: north(90) },
    ];
    expect(placeAt(places, gym)?.id).toBe("near");
    expect(placeAt([{ id: "far", spot: north(1000) }], gym)).toBeNull();
  });
});

describe("placeInputSchema", () => {
  it("trims and limits names", () => {
    expect(placeInputSchema.parse({ name: "  Garage ", kind: "home", location_check: false }).name).toBe("Garage");
    expect(placeInputSchema.safeParse({ name: "   ", kind: "home", location_check: false }).success).toBe(false);
  });
});
