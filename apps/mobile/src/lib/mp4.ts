// Removing location and other personal metadata from an MP4/MOV video before it is shared. Phones write
// where a video was filmed into metadata boxes ("udta" with ©xyz, "meta" with
// com.apple.quicktime.location.ISO6709, XMP in "uuid"). This blanks those boxes in place: each becomes a
// "free" box of the same size filled with zeros, so nothing after it moves and the video still plays
// (players skip free boxes). Pure functions over bytes; the file reading is in features/social/video.ts.

export type Box = { type: string; start: number; header: number; size: number };

/** Boxes that hold other boxes, which may contain metadata further down. */
const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "edts"]);
/** Boxes that can carry where and when it was filmed, the device, the person. */
export const METADATA = new Set(["udta", "meta", "uuid"]);

const type = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);

/** Reads a box header at `at`; `end` is where the parent ends. Returns null when it doesn't fit. */
export function readHeader(b: Uint8Array, at: number, end: number, fileOffset = 0): Box | null {
  if (at + 8 > end) return null;
  let size = ((b[at] << 24) >>> 0) + (b[at + 1] << 16) + (b[at + 2] << 8) + b[at + 3];
  let header = 8;
  if (size === 1) {
    if (at + 16 > end) return null;
    size = Number((BigInt(b[at + 8]) << 56n) | (BigInt(b[at + 9]) << 48n) | (BigInt(b[at + 10]) << 40n) | (BigInt(b[at + 11]) << 32n)
      | (BigInt(b[at + 12]) << 24n) | (BigInt(b[at + 13]) << 16n) | (BigInt(b[at + 14]) << 8n) | BigInt(b[at + 15]));
    header = 16;
  } else if (size === 0) {
    size = end - at;
  }
  if (size < header || at + size > end) return null;
  return { type: type(b, at + 4), start: fileOffset + at, header, size };
}

/**
 * A top-level box header from the first 16 bytes at a file position, when the box itself is much
 * longer than what was read. `remaining` is the bytes left in the file from there.
 */
export function topHeader(head: Uint8Array, remaining: number): Box | null {
  if (head.length < 8) return null;
  const size32 = ((head[0] << 24) >>> 0) + (head[1] << 16) + (head[2] << 8) + head[3];
  const kind = type(head, 4);
  if (size32 === 0) return { type: kind, start: 0, header: 8, size: remaining };
  if (size32 === 1) {
    if (head.length < 16) return null;
    let big = 0;
    for (let i = 8; i < 16; i++) big = big * 256 + head[i];
    return big >= 16 && big <= remaining ? { type: kind, start: 0, header: 16, size: big } : null;
  }
  return size32 >= 8 && size32 <= remaining ? { type: kind, start: 0, header: 8, size: size32 } : null;
}

/** The direct children of a box (or of the whole buffer). */
export function children(b: Uint8Array, start: number, end: number): Box[] {
  const out: Box[] = [];
  let at = start;
  while (at < end) {
    const box = readHeader(b, at, end);
    if (!box) break;
    out.push(box);
    at += box.size;
  }
  return out;
}

function blank(b: Uint8Array, box: Box) {
  b.set([0x66, 0x72, 0x65, 0x65], box.start + 4); // "free"
  b.fill(0, box.start + box.header, box.start + box.size);
}

/**
 * Blanks every metadata box inside a "moov" box (given as its whole bytes, header included), in place.
 * Returns how many were blanked. Throws "bad_video" when the bytes aren't a moov box.
 */
export function blankMoovMetadata(moov: Uint8Array): number {
  const root = readHeader(moov, 0, moov.length);
  if (!root || root.type !== "moov") throw new Error("bad_video");
  let count = 0;
  const walk = (start: number, end: number) => {
    for (const box of children(moov, start, end)) {
      if (METADATA.has(box.type)) {
        blank(moov, box);
        count++;
      } else if (CONTAINERS.has(box.type)) {
        walk(box.start + box.header, box.start + box.size);
      }
    }
  };
  walk(root.header, root.size);
  return count;
}

const LOCATION_MARKERS = ["©xyz", "ISO6709", "com.apple.quicktime.location", "GPSLatitude", "exif:GPS"];

/** Whether bytes still contain a location tag anywhere (a final check before upload). */
export function hasLocationTags(b: Uint8Array): boolean {
  // Latin-1 decode: one character per byte, so the © (0xA9) in ©xyz matches.
  let text = "";
  for (let i = 0; i < b.length; i += 8192) text += String.fromCharCode(...b.subarray(i, i + 8192));
  return LOCATION_MARKERS.some((m) => text.includes(m));
}
