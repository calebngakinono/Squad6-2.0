// Photo bytes for upload. A photo can carry where it was taken (EXIF GPS), the phone model and more in
// metadata blocks; precise location is never shown to other people, so every photo has those blocks
// removed here, on the phone, before it is uploaded. Pure, so it is unit-tested.

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const LOOKUP = (() => {
  const table = new Int16Array(256).fill(-1);
  for (let i = 0; i < B64.length; i++) table[B64.charCodeAt(i)] = i;
  table["-".charCodeAt(0)] = 62; // URL-safe alphabet too
  table["_".charCodeAt(0)] = 63;
  return table;
})();

/** Base64 (with or without a data: prefix, padding or line breaks) to bytes. */
export function base64ToBytes(input: string): Uint8Array {
  const clean = input.replace(/^data:[^,]*,/, "").replace(/[^A-Za-z0-9+/_-]/g, "");
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let n = 0;
  for (let i = 0; i < clean.length; i++) {
    value = (value << 6) | LOOKUP[clean.charCodeAt(i)];
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[n++] = (value >> bits) & 0xff;
    }
  }
  return out.subarray(0, n);
}

/** Whether these bytes start like a JPEG. */
export const isJpeg = (b: Uint8Array) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

const ICC = [0x49, 0x43, 0x43, 0x5f, 0x50, 0x52, 0x4f, 0x46, 0x49, 0x4c, 0x45, 0x00]; // "ICC_PROFILE\0"

/**
 * The same JPEG without its metadata: EXIF (GPS, camera, time), XMP, IPTC and comments are dropped. Kept:
 * the JFIF header and the colour profile (ICC), so the photo looks the same, and every block the image
 * itself needs. Throws on something that isn't a well-formed JPEG, so a photo is never uploaded unchecked.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (!isJpeg(bytes)) throw new Error("not_jpeg");
  const parts: Uint8Array[] = [bytes.subarray(0, 2)]; // SOI
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error("bad_jpeg");
    const marker = bytes[i + 1];
    if (marker === 0xff) {
      i += 1; // fill byte
      continue;
    }
    // Start of scan: the image data runs to the end of the file; keep the rest as it is.
    if (marker === 0xda) {
      parts.push(bytes.subarray(i));
      break;
    }
    // Markers without a length.
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(bytes.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (marker === 0xd9) {
      parts.push(bytes.subarray(i, i + 2));
      break;
    }
    if (i + 4 > bytes.length) throw new Error("bad_jpeg");
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    const end = i + 2 + length;
    if (length < 2 || end > bytes.length) throw new Error("bad_jpeg");
    const isApp = marker >= 0xe1 && marker <= 0xef; // APP1–APP15 (APP0 is JFIF, kept)
    const isIcc = marker === 0xe2 && ICC.every((c, k) => bytes[i + 4 + k] === c);
    const isComment = marker === 0xfe;
    if (!((isApp && !isIcc) || isComment)) parts.push(bytes.subarray(i, end));
    i = end;
  }
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** Whether any metadata block that can hold a location (EXIF, XMP) is still in this JPEG. */
export function hasLocationMetadata(bytes: Uint8Array): boolean {
  let i = 2;
  while (i + 4 <= bytes.length && bytes[i] === 0xff) {
    const marker = bytes[i + 1];
    if (marker === 0xda || marker === 0xd9) return false;
    if (marker === 0xe1) return true;
    i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
  }
  return false;
}

/** Bytes as base64 (for sending a photo in a JSON request). */
export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}
