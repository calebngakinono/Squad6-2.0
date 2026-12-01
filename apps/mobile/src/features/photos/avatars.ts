import { useEffect, useState, useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { photoUrl, type Bucket } from "./api";

// Who has which profile picture, by user id, shared by every screen: looked up in batches through
// profile_avatars and kept for a few minutes. My own change is applied straight away.

const FRESH_MS = 5 * 60 * 1000;
const known = new Map<string, { path: string | null; at: number }>();
const listeners = new Set<() => void>();
let version = 0;
const notify = () => {
  version++;
  listeners.forEach((l) => l());
};

let queue = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;

function request(ids: string[]) {
  const now = Date.now();
  for (const id of ids) {
    const hit = known.get(id);
    if (!hit || now - hit.at > FRESH_MS) queue.add(id);
  }
  if (queue.size === 0 || timer) return;
  // Gather the ids every screen asks for in the same moment into one request.
  timer = setTimeout(async () => {
    const batch = [...queue].slice(0, 100);
    queue = new Set([...queue].slice(100));
    timer = null;
    const { data, error } = await supabase.rpc("profile_avatars", { ids: batch });
    if (error) return;
    const at = Date.now();
    const found = new Map((data ?? []).map((r: { user_id: string; avatar_path: string | null }) => [r.user_id, r.avatar_path]));
    for (const id of batch) known.set(id, { path: found.get(id) ?? null, at });
    notify();
    if (queue.size) request([]);
  }, 30);
}

/** Records a picture I just set or removed, so every screen shows it at once. */
export function rememberAvatar(userId: string, path: string | null) {
  known.set(userId, { path, at: Date.now() });
  notify();
}

/** Profile picture paths for these people (missing until looked up, null for none). */
export function useAvatarPaths(ids: readonly (string | null | undefined)[]): Record<string, string | null> {
  const key = ids.filter(Boolean).join(",");
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
  );
  useEffect(() => {
    if (key) request(key.split(","));
  }, [key]);
  const out: Record<string, string | null> = {};
  for (const id of ids) if (id && known.has(id)) out[id] = known.get(id)!.path;
  return out;
}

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
