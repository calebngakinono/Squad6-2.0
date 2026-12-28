import * as Crypto from "expo-crypto";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { ActionSheetIOS, Alert, Linking, Platform } from "react-native";
import { base64ToBytes, hasLocationMetadata, stripJpegMetadata } from "@/lib/jpeg";
import { supabase } from "@/lib/supabase";

// Photos: profile pictures and photos in squad chat. Every photo is resized and re-encoded as JPEG on
// the phone, then has its metadata (GPS location, camera, time) stripped before upload. Files sit in
// private Storage buckets; the server decides who can read each one (see the photos migration).

export type Bucket = "avatars" | "squad-avatars" | "squad-photos" | "social-media" | "meal-photos";
export type PreparedPhoto = { bytes: Uint8Array; width: number; height: number };

/** Longest side, in pixels: big enough to look sharp on a phone, small enough to upload quickly. */
// Meal photos: 1,024 px is enough for a food estimate and keeps uploads and model costs small.
const MAX_SIDE: Record<Bucket, number> = { avatars: 512, "squad-avatars": 512, "squad-photos": 1600, "social-media": 1600, "meal-photos": 1024 };

export type Source = "camera" | "library";

/**
 * Asks where the photo comes from (camera or library, plus Remove when offered), opens the picker, and
 * returns the chosen photo's local URI. "remove" when Remove was chosen; null when cancelled or refused.
 */
export async function choosePhoto(opts: { title: string; square?: boolean; canRemove?: boolean }): Promise<string | "remove" | null> {
  const choice = await new Promise<Source | "remove" | null>((resolve) => {
    const items: { label: string; value: Source | "remove"; destructive?: boolean }[] = [
      { label: "Take photo", value: "camera" },
      { label: "Choose from library", value: "library" },
      ...(opts.canRemove ? [{ label: "Remove photo", value: "remove" as const, destructive: true }] : []),
    ];
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: opts.title,
          options: [...items.map((i) => i.label), "Cancel"],
          cancelButtonIndex: items.length,
          destructiveButtonIndex: opts.canRemove ? items.length - 1 : undefined,
        },
        (i) => resolve(items[i]?.value ?? null),
      );
    } else {
      Alert.alert(opts.title, undefined, [
        ...items.map((i) => ({ text: i.label, style: i.destructive ? ("destructive" as const) : undefined, onPress: () => resolve(i.value) })),
        { text: "Cancel", style: "cancel", onPress: () => resolve(null) },
      ]);
    }
  });
  return choice === null || choice === "remove" ? choice : pickPhoto(choice, opts.square);
}

const cameraIsOff = () =>
  new Promise<void>((answered) =>
    Alert.alert("Camera is off for Squad Six", "Turn it on in the Settings app to take a photo here.", [
      { text: "Not now", style: "cancel", onPress: () => answered() },
      {
        text: "Open Settings",
        onPress: () => {
          void Linking.openSettings();
          answered();
        },
      },
    ]),
  );

/**
 * Opens the camera or the library for one photo and returns its local URI, or null when none was chosen or the camera is off for
 * the app. It comes back whole. iOS can only cut a square out of it, which is right for a profile picture.
 */
export async function pickPhoto(source: Source, square = false): Promise<string | null> {
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], allowsEditing: square, aspect: [1, 1], quality: 1, exif: false };
  if (source === "camera") {
    const before = await ImagePicker.getCameraPermissionsAsync();
    const { granted } = before.granted ? before : await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      // Somebody who has just said no knows it. It needs saying the next time, when the phone no longer asks.
      if (!before.canAskAgain) await cameraIsOff();
      return null;
    }
  }
  const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  return result.canceled ? null : (result.assets[0]?.uri ?? null);
}

/** Resizes and re-encodes a picked photo as JPEG and strips its metadata. */
export async function preparePhoto(uri: string, bucket: Bucket): Promise<PreparedPhoto> {
  const max = MAX_SIDE[bucket];
  const context = ImageManipulator.manipulate(uri);
  const original = await context.renderAsync();
  // Only ever shrink; a small photo stays its own size.
  if (Math.max(original.width, original.height) > max) {
    context.resize(original.width >= original.height ? { width: max, height: null } : { width: null, height: max });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  if (!saved.base64) throw new Error("photo_unreadable");
  const bytes = stripJpegMetadata(base64ToBytes(saved.base64));
  if (hasLocationMetadata(bytes)) throw new Error("photo_metadata"); // belt and braces: never upload a location
  return { bytes, width: saved.width, height: saved.height };
}

/** Uploads to a fresh random name in the given folder; returns the file's path. */
export async function upload(bucket: Bucket, folder: string, photo: PreparedPhoto): Promise<string> {
  const path = `${folder}/${Crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(bucket).upload(path, photo.bytes, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

// Signed links (private buckets), cached for most of their hour so lists don't refetch them.
const LINK_SECONDS = 3600;
const links = new Map<string, { url: string; until: number }>();
const pending = new Map<string, Promise<string | null>>();

/** A short-lived link to a photo, or null if it can't be read (deleted, removed, no access). */
export function photoUrl(bucket: Bucket, path: string): Promise<string | null> {
  const key = `${bucket}/${path}`;
  const hit = links.get(key);
  if (hit && hit.until > Date.now()) return Promise.resolve(hit.url);
  const inflight = pending.get(key);
  if (inflight) return inflight;
  const p = supabase.storage
    .from(bucket)
    .createSignedUrl(path, LINK_SECONDS)
    .then(({ data, error }) => {
      if (error || !data?.signedUrl) return null;
      links.set(key, { url: data.signedUrl, until: Date.now() + (LINK_SECONDS - 600) * 1000 });
      return data.signedUrl;
    })
    .catch(() => null)
    .finally(() => pending.delete(key));
  pending.set(key, p);
  return p;
}

/** Sets my profile picture from a picked photo; returns its path. The previous file is deleted. */
export async function setMyAvatar(userId: string, uri: string): Promise<string> {
  const photo = await preparePhoto(uri, "avatars");
  const path = await upload("avatars", userId, photo);
  const { data: old, error } = await supabase.rpc("set_my_avatar", { path });
  if (error) {
    await supabase.storage.from("avatars").remove([path]);
    throw error;
  }
  if (old) void supabase.storage.from("avatars").remove([old]);
  return path;
}

/** Removes my profile picture and deletes its file. */
export async function removeMyAvatar(): Promise<void> {
  // The function takes null to remove the picture; the generated types don't say SQL arguments can be null.
  const { data: old, error } = await supabase.rpc("set_my_avatar", { path: null as unknown as string });
  if (error) throw error;
  if (old) void supabase.storage.from("avatars").remove([old]);
}

/** Sends a photo to my squad's chat with an optional caption. */
export async function sendChatPhoto(userId: string, squadId: string, uri: string, caption: string): Promise<void> {
  const photo = await preparePhoto(uri, "squad-photos");
  const path = await upload("squad-photos", `${userId}/${squadId}`, photo);
  const { error } = await supabase.rpc("send_squad_photo", { path, width: photo.width, height: photo.height, body: caption.trim() || undefined });
  if (error) {
    await supabase.storage.from("squad-photos").remove([path]);
    throw error;
  }
}

/** Deletes the file of one of my chat photos (after its message was deleted; nobody can read it by then). */
export function deleteMyChatPhoto(path: string): void {
  void supabase.storage.from("squad-photos").remove([path]);
}

/** Reports someone's current profile picture. */
export async function reportProfilePhoto(path: string): Promise<void> {
  const { error } = await supabase.rpc("report_profile_photo", { path });
  if (error) throw error;
}

/** Reports another squad's current picture. */
export async function reportSquadPhoto(path: string): Promise<void> {
  const { error } = await supabase.rpc("report_squad_photo", { path });
  if (error) throw error;
}

/** Sets my squad's picture from a picked photo (captain only); returns its path. The previous file is deleted. */
export async function setSquadPhoto(squadId: string, uri: string): Promise<string> {
  const photo = await preparePhoto(uri, "squad-avatars");
  const path = await upload("squad-avatars", squadId, photo);
  const { data: old, error } = await supabase.rpc("set_squad_photo", { path });
  if (error) {
    await supabase.storage.from("squad-avatars").remove([path]);
    throw error;
  }
  if (old) void supabase.storage.from("squad-avatars").remove([old]);
  return path;
}

/** Removes my squad's picture and deletes its file (captain only). */
export async function removeSquadPhoto(): Promise<void> {
  // The function takes null to remove the picture; the generated types don't say SQL arguments can be null.
  const { data: old, error } = await supabase.rpc("set_squad_photo", { path: null as unknown as string });
  if (error) throw error;
  if (old) void supabase.storage.from("squad-avatars").remove([old]);
}

const ERRORS: Record<string, string> = {
  invalid_photo: "That photo couldn't be used. Try another one.",
  photo_not_found: "That photo has already been changed.",
  not_captain: "Only the captain can change the squad photo.",
  not_in_squad: "You're not in a squad.",
  photo_unreadable: "That photo couldn't be read. Try another one.",
  not_jpeg: "That photo couldn't be read. Try another one.",
  bad_jpeg: "That photo couldn't be read. Try another one.",
  photo_metadata: "That photo couldn't be cleaned of its location details, so it wasn't sent. Try another one.",
};

export function photoErrorMessage(e: unknown): string | null {
  const code = (e as { message?: string } | null)?.message?.trim() ?? "";
  return ERRORS[code] ?? null;
}
