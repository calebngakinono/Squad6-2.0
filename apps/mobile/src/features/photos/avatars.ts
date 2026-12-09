import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { photoUrl, type Bucket } from "./api";
import { createIdLookup } from "./lookup";

// Who has which profile picture, by user id, shared by every screen: looked up in batches through
// profile_avatars and kept for a few minutes. My own change is applied straight away.
const avatars = createIdLookup<string | null>(async (ids) => {
  const { data, error } = await supabase.rpc("profile_avatars", { ids });
  if (error) throw error;
  return new Map((data ?? []).map((r: { user_id: string; avatar_path: string | null }) => [r.user_id, r.avatar_path]));
}, null);

/** Records a picture I just set or removed, so every screen shows it at once. */
export const rememberAvatar = (userId: string, path: string | null) => avatars.remember(userId, path);

/** Profile picture paths for these people (missing until looked up, null for none). */
export const useAvatarPaths = (ids: readonly (string | null | undefined)[]) => avatars.use(ids);

// Squad pictures, by squad id, the same way (squad_photos).
const squadPhotos = createIdLookup<string | null>(async (ids) => {
  const { data, error } = await supabase.rpc("squad_photos", { ids });
  if (error) throw error;
  return new Map((data ?? []).map((r: { squad_id: string; photo_path: string | null }) => [r.squad_id, r.photo_path]));
}, null);

/** Records a squad picture the captain just set or removed. */
export const rememberSquadPhoto = (squadId: string, path: string | null) => squadPhotos.remember(squadId, path);

/** Squad picture paths for these squads (missing until looked up, null for none). */
export const useSquadPhotoPaths = (ids: readonly (string | null | undefined)[]) => squadPhotos.use(ids);

// Certified athletes (a badge in Social), by user id (certified_athletes).
const certified = createIdLookup<boolean>(async (ids) => {
  const { data, error } = await supabase.rpc("certified_athletes", { ids });
  if (error) throw error;
  return new Map((data ?? []).map((r: { user_id: string }) => [r.user_id, true]));
}, false);

/** Which of these athletes are certified (missing until looked up). */
export const useCertified = (ids: readonly (string | null | undefined)[]) => certified.use(ids);

/** A signed link for a photo path, or null while it loads or when there is none. */
export function usePhotoUrl(bucket: Bucket, path: string | null | undefined): string | null {
  const [loaded, setLoaded] = useState<{ path: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!path) return;
    let live = true;
    photoUrl(bucket, path).then((url) => live && setLoaded({ path, url }));
    return () => {
      live = false;
    };
  }, [bucket, path]);
  return path && loaded?.path === path ? loaded.url : null;
}
