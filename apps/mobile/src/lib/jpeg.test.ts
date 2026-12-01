import { describe, expect, it } from "vitest";
import { base64ToBytes, hasLocationMetadata, isJpeg, stripJpegMetadata } from "./jpeg";

const seg = (marker: number, payload: number[]) => [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 0xff, ...payload];
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

// A tiny JPEG-shaped file: SOI, JFIF, EXIF with a fake GPS block, ICC profile, XMP, comment, a
// quantisation table, then the scan with image bytes (which may contain 0xFF) and EOI.
const jfif = seg(0xe0, [...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]);
const exif = seg(0xe1, [...ascii("Exif"), 0, 0, ...ascii("GPS 40.7128 -74.0060")]);
const icc = seg(0xe2, [...ascii("ICC_PROFILE"), 0, 1, 1, 9, 9]);
const xmp = seg(0xe1, ascii("http://ns.adobe.com/xap/1.0/ <gps/>"));
const comment = seg(0xfe, ascii("taken at home"));
const dqt = seg(0xdb, [0, 1, 2, 3]);
const scan = [0xff, 0xda, 0, 4, 1, 2, 0x12, 0xff, 0x00, 0x34, 0xff, 0xd9];
const file = Uint8Array.from([0xff, 0xd8, ...jfif, ...exif, ...icc, ...xmp, ...comment, ...dqt, ...scan]);

describe("stripJpegMetadata", () => {
  it("drops EXIF, XMP and comments, and keeps what the image needs", () => {
    const out = stripJpegMetadata(file);
    expect(Array.from(out)).toEqual([0xff, 0xd8, ...jfif, ...icc, ...dqt, ...scan]);
    expect(hasLocationMetadata(file)).toBe(true);
    expect(hasLocationMetadata(out)).toBe(false);
    expect(new TextDecoder().decode(out)).not.toContain("GPS");
  });

  it("leaves a clean file as it was", () => {
    const clean = stripJpegMetadata(file);
    expect(Array.from(stripJpegMetadata(clean))).toEqual(Array.from(clean));
  });

  it("refuses anything that isn't a well-formed JPEG", () => {
    expect(() => stripJpegMetadata(Uint8Array.from([0x89, 0x50, 0x4e, 0x47]))).toThrow("not_jpeg");
    expect(() => stripJpegMetadata(Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0x40, 0x00, 1, 2]))).toThrow("bad_jpeg");
  });
});

describe("base64ToBytes", () => {
  it("decodes standard and data: base64", () => {
    expect(Array.from(base64ToBytes("/9j/"))).toEqual([0xff, 0xd8, 0xff]);
    expect(Array.from(base64ToBytes("data:image/jpeg;base64,/9j/4A=="))).toEqual([0xff, 0xd8, 0xff, 0xe0]);
    expect(isJpeg(base64ToBytes("/9j/4AAQ"))).toBe(true);
  });

  it("round-trips arbitrary bytes", () => {
    const bytes = Uint8Array.from({ length: 300 }, (_, i) => (i * 37) % 256);
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    expect(Array.from(base64ToBytes(btoa(s)))).toEqual(Array.from(bytes));
  });
});
