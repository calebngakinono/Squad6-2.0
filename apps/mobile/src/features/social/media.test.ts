import { beforeEach, expect, it, vi } from "vitest";
import { hasLocationTags } from "@/lib/mp4";
import { prepareVideo } from "./media";

// A small file system in memory. Like the phone's, it takes its time to copy.
const disk = vi.hoisted(() => new Map<string, Uint8Array>());
vi.mock("expo-file-system", () => {
  class File {
    uri: string;
    constructor(...parts: string[]) {
      this.uri = parts.join("/");
    }
    get size() {
      return disk.get(this.uri)?.length ?? null;
    }
    async copy(to: File) {
      await new Promise((ok) => setTimeout(ok, 5));
      disk.set(to.uri, disk.get(this.uri)!.slice());
    }
    delete() {
      disk.delete(this.uri);
    }
    open() {
      const bytes = disk.get(this.uri) ?? new Uint8Array();
      const handle = {
        offset: 0,
        size: bytes.length,
        close() {},
        async readBytes(length: number) {
          return bytes.slice(handle.offset, handle.offset + length);
        },
        async writeBytes(part: Uint8Array) {
          bytes.set(part, handle.offset);
          handle.offset += part.length;
        },
      };
      return handle;
    }
  }
  return { File, FileMode: { ReadWrite: "rw" }, Paths: { cache: "cache" } };
});
vi.mock("expo-crypto", () => ({ randomUUID: () => "1" }));
vi.mock("expo-image-picker", () => ({}));
// The player loads its file in the background too. Until then it has no picture, and doesn't say why. A video called "broken" never plays.
vi.mock("expo-video", () => ({
  createVideoPlayer: () => {
    const heard = new Set<() => void>();
    const player = {
      status: "loading",
      addListener(_: "statusChange", listener: () => void) {
        heard.add(listener);
        return { remove: () => heard.delete(listener) };
      },
      generateThumbnailsAsync: async () => (player.status === "readyToPlay" ? [{}] : []),
      release() {},
    };
    setTimeout(() => {
      player.status = disk.has("library/broken.mov") ? "error" : "readyToPlay";
      heard.forEach((listener) => listener());
    }, 5);
    return player;
  },
}));
vi.mock("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg" },
  ImageManipulator: { manipulate: () => ({ renderAsync: async () => ({ saveAsync: async () => ({ base64: "/9j/2Q==", width: 960, height: 540 }) }) }) },
}));
vi.mock("react-native", () => ({ Image: {}, Platform: { OS: "ios" } }));
vi.mock("@/features/photos/api", () => ({ pickPhoto: vi.fn() }));

const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
const box = (type: string, payload: number[]) => [0, 0, 0, 8 + payload.length, ...ascii(type), ...payload];
const filmed = new Uint8Array([...box("ftyp", ascii("isom")), ...box("moov", [...box("mvhd", [1, 2, 3, 4]), ...box("udta", box("©xyz", ascii("+39.7392-104.9903/")))])]);

const choice = { kind: "video", uri: "library/lake.mov", width: 960, height: 540, seconds: 12 } as const;
beforeEach(() => disk.clear());

it("takes the place out of the copy that is posted, and leaves the video in the library alone", async () => {
  disk.set(choice.uri, filmed.slice());
  const video = await prepareVideo(choice);
  const posted = disk.get(video.file.uri)!;
  expect(posted.length).toBe(filmed.length);
  expect(hasLocationTags(posted)).toBe(false);
  expect(disk.get(choice.uri)).toEqual(filmed);
  expect(video).toMatchObject({ width: 960, height: 540, seconds: 12 });
});

it("refuses a video that is too big, and keeps no copy of it", async () => {
  disk.set(choice.uri, new Uint8Array(30 * 1024 * 1024 + 1));
  await expect(prepareVideo(choice)).rejects.toThrow("video_too_big");
  expect([...disk.keys()]).toEqual([choice.uri]);
});

it("refuses a file that isn't a video, and keeps no copy of it", async () => {
  disk.set(choice.uri, new Uint8Array(box("ftyp", ascii("isom"))));
  await expect(prepareVideo(choice)).rejects.toThrow("bad_video");
  expect([...disk.keys()]).toEqual([choice.uri]);
});

it("says so when the video can't be played, and keeps no copy of it", async () => {
  disk.set("library/broken.mov", filmed.slice());
  await expect(prepareVideo({ ...choice, uri: "library/broken.mov" })).rejects.toThrow("video_unreadable");
  expect([...disk.keys()]).toEqual(["library/broken.mov"]);
});
