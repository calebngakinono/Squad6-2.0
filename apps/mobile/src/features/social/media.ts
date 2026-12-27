import { SOCIAL_VIDEO_MAX_BYTES, SOCIAL_VIDEO_MAX_SECONDS } from "@squad-six/shared";
import * as Crypto from "expo-crypto";
import { File, FileMode, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { createVideoPlayer, type VideoPlayer } from "expo-video";
import { Image, Platform } from "react-native";
import { pickPhoto, type Source } from "@/features/photos/api";
import { base64ToBytes, hasLocationMetadata, stripJpegMetadata } from "@/lib/jpeg";
import { blankMoovMetadata, hasLocationTags, METADATA, topHeader } from "@/lib/mp4";

// Photos and short workout videos for Social. A video is at most a minute long, compressed to 960×540 on the phone (iOS), no
// bigger than 30 MB, with every location and device tag removed before upload, plus a poster frame (a
// small JPEG) so the feed never downloads a video until someone taps play.

export type PreparedVideo = { file: File; width: number; height: number; seconds: number; poster: { bytes: Uint8Array; width: number; height: number } };

export type MediaChoice = { kind: "photo"; uri: string; width: number; height: number } | { kind: "video"; uri: string; width: number; height: number; seconds: number };

/** One photo, whole, with the size it is shown in. */
export async function pickPostPhoto(source: Source): Promise<MediaChoice | null> {
  const uri = await pickPhoto(source);
  // The picker's own size can be 0, and doesn't say which way up the phone was held.
  return uri ? { kind: "photo", uri, ...(await Image.getSize(uri)) } : null;
}

/**
 * One short video from the library. On iOS its own editor cuts a longer one down to a minute. There is no filming in here: that
 * would need the microphone, which the app doesn't ask for (app.json), and iOS then refuses to open the camera for a video.
 */
export async function pickVideo(): Promise<MediaChoice | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["videos"],
    quality: 1,
    exif: false,
    videoMaxDuration: SOCIAL_VIDEO_MAX_SECONDS,
    videoExportPreset: ImagePicker.VideoExportPreset.H264_960x540,
    allowsEditing: Platform.OS === "ios",
  });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  const seconds = (asset.duration ?? 0) / 1000;
  if (seconds > SOCIAL_VIDEO_MAX_SECONDS + 0.5) throw new Error("video_too_long");
  return { kind: "video", uri: asset.uri, width: asset.width, height: asset.height, seconds: Math.max(0.1, seconds) };
}

/** Blanks every metadata box (location, device, dates) in the file, in place, and checks none is left. */
async function stripVideoMetadata(file: File) {
  const handle = file.open(FileMode.ReadWrite);
  try {
    const size = handle.size ?? 0;
    let at = 0;
    let sawMoov = false;
    while (at + 8 <= size) {
      handle.offset = at;
      const head = await handle.readBytes(16);
      const box = topHeader(head, size - at);
      if (!box) break;
      if (box.type === "moov") {
        sawMoov = true;
        handle.offset = at;
        const moov = await handle.readBytes(box.size);
        blankMoovMetadata(moov);
        if (hasLocationTags(moov)) throw new Error("video_metadata");
        handle.offset = at;
        await handle.writeBytes(moov);
      } else if (METADATA.has(box.type)) {
        // A metadata box at the top level (XMP): turn it into zero-filled free space.
        handle.offset = at + 4;
        await handle.writeBytes(new Uint8Array([0x66, 0x72, 0x65, 0x65]));
        handle.offset = at + box.header;
        for (let left = box.size - box.header; left > 0; left -= 65536) await handle.writeBytes(new Uint8Array(Math.min(65536, left)));
      }
      at += box.size;
    }
    if (!sawMoov) throw new Error("bad_video");
  } finally {
    handle.close();
  }
}

/** A player loads its video in the background. Before that it has no pictures to give, and doesn't say so. */
const loaded = (player: VideoPlayer) =>
  new Promise<void>((ready, failed) => {
    const look = () => {
      if (player.status === "readyToPlay") ready();
      else if (player.status === "error") failed(new Error("video_unreadable"));
      else return;
      listening.remove();
    };
    const listening = player.addListener("statusChange", look);
    look();
  });

/** A frame from the video as a small JPEG, for the feed. */
async function makePoster(uri: string): Promise<PreparedVideo["poster"]> {
  const player = createVideoPlayer(uri);
  try {
    await loaded(player);
    const [frame] = await player.generateThumbnailsAsync(0.5, { maxWidth: 960, maxHeight: 960 });
    if (!frame) throw new Error("video_unreadable");
    const image = await ImageManipulator.manipulate(frame).renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
    if (!saved.base64) throw new Error("video_unreadable");
    const bytes = stripJpegMetadata(base64ToBytes(saved.base64));
    if (hasLocationMetadata(bytes)) throw new Error("video_metadata");
    return { bytes, width: saved.width, height: saved.height };
  } finally {
    player.release();
  }
}

/** Checks the picked video's size, copies it into the app's cache, strips the copy's metadata and makes its poster. */
export async function prepareVideo(choice: Extract<MediaChoice, { kind: "video" }>): Promise<PreparedVideo> {
  const picked = new File(choice.uri);
  if ((picked.size ?? 0) > SOCIAL_VIDEO_MAX_BYTES) throw new Error("video_too_big");
  const copy = new File(Paths.cache, `social-${Crypto.randomUUID()}.mp4`);
  // Only once it is whole can anything be taken out of it.
  await picked.copy(copy);
  try {
    await stripVideoMetadata(copy);
    const poster = await makePoster(copy.uri);
    return { file: copy, width: choice.width || poster.width, height: choice.height || poster.height, seconds: choice.seconds, poster };
  } catch (e) {
    copy.delete();
    throw e;
  }
}
