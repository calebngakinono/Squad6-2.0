import { describe, expect, it } from "vitest";
import { blankMoovMetadata, children, hasLocationTags, readHeader, topHeader } from "./mp4";

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
function box(type: string, payload: number[]): number[] {
  const size = 8 + payload.length;
  return [(size >>> 24) & 255, (size >>> 16) & 255, (size >>> 8) & 255, size & 255, ...ascii(type), ...payload];
}

// A moov like an iPhone writes: movie header, a track with its own udta, the movie's udta with ©xyz,
// and a meta box with the Apple location key.
const location = [...box("©xyz", ascii("+39.7392-104.9903/"))];
const moov = new Uint8Array(
  box("moov", [
    ...box("mvhd", new Array(20).fill(1)),
    ...box("trak", [...box("tkhd", new Array(12).fill(2)), ...box("udta", ascii("name"))]),
    ...box("udta", location),
    ...box("meta", ascii("com.apple.quicktime.location.ISO6709 +39.7-104.9")),
  ]),
);

describe("video metadata", () => {
  it("reads box headers", () => {
    expect(readHeader(moov, 0, moov.length)).toMatchObject({ type: "moov", size: moov.length, header: 8 });
    expect(children(moov, 8, moov.length).map((b) => b.type)).toEqual(["mvhd", "trak", "udta", "meta"]);
  });

  it("blanks every metadata box in place, keeping sizes so the video still plays", () => {
    const bytes = moov.slice();
    expect(hasLocationTags(bytes)).toBe(true);
    expect(blankMoovMetadata(bytes)).toBe(3);
    expect(bytes.length).toBe(moov.length);
    expect(children(bytes, 8, bytes.length).map((b) => b.type)).toEqual(["mvhd", "trak", "free", "free"]);
    expect(hasLocationTags(bytes)).toBe(false);
    // The movie and track headers are untouched.
    expect(Array.from(bytes.slice(8, 36))).toEqual(Array.from(moov.slice(8, 36)));
  });

  it("reads a top-level header from its first bytes", () => {
    expect(topHeader(moov.slice(0, 16), moov.length)).toMatchObject({ type: "moov", size: moov.length });
    expect(topHeader(new Uint8Array([0, 0, 0, 0, ...ascii("mdat")]), 500)).toMatchObject({ type: "mdat", size: 500 });
    expect(topHeader(moov.slice(0, 16), 10)).toBeNull(); // claims more than the file has
  });

  it("refuses bytes that aren't a moov box", () => {
    expect(() => blankMoovMetadata(new Uint8Array(box("free", [1, 2, 3])))).toThrow("bad_video");
  });

  it("reads 64-bit box sizes", () => {
    const big = new Uint8Array([0, 0, 0, 1, ...ascii("mdat"), 0, 0, 0, 0, 0, 0, 0, 20, 9, 9, 9, 9]);
    expect(readHeader(big, 0, big.length)).toMatchObject({ type: "mdat", header: 16, size: 20 });
  });
});
