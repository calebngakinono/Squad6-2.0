import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { supabase } from "@/lib/supabase";
import { inQuietHours } from "./quiet";

// What each person wants to be notified about, saved on the server (notification_preferences, so pushes
// from the server follow the same choices) with the last copy on the phone, so detection running in the
// background can read it without a network.

export type NotificationPrefs = {
  workout_detection: boolean;
  auto_import: boolean;
  scoring: boolean;
  goal_progress: boolean;
  squad_activity: boolean;
  squad_messages: boolean;
  /** Somebody would like to join my squad, or I am let into one. */
  join_requests: boolean;
  direct_messages: boolean;
  challenges: boolean;
  reminders: boolean;
  /** Squad commitment reminders and change notices (when the squad turned reminders on). */
  commitments: boolean;
  /** Monthly awards won by me or my squad. */
  awards: boolean;
  quiet_start: string;
  quiet_end: string;
};

export const DEFAULT_PREFS: NotificationPrefs = {
  workout_detection: true,
  auto_import: false,
  scoring: true,
  goal_progress: true,
  squad_activity: true,
  squad_messages: true,
  join_requests: true,
  direct_messages: true,
  challenges: true,
  reminders: false,
  commitments: true,
  awards: true,
  quiet_start: "21:30",
  quiet_end: "07:30",
};

const COLUMNS = Object.keys(DEFAULT_PREFS).join(", ");
const key = (uid: string) => `squadsix.notification_prefs.v1.${uid}`;

let current: { uid: string; prefs: NotificationPrefs } | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

/** The saved choices (the phone's copy; defaults until loaded once). */
export function cachedPrefs(uid: string): NotificationPrefs {
  if (current?.uid === uid) return current.prefs;
  let prefs = DEFAULT_PREFS;
  try {
    const raw = Storage.getItemSync(key(uid));
    if (raw) prefs = { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) };
  } catch {
    prefs = DEFAULT_PREFS;
  }
  current = { uid, prefs };
  return prefs;
}

function remember(uid: string, prefs: NotificationPrefs) {
  current = { uid, prefs };
  Storage.setItemSync(key(uid), JSON.stringify(prefs));
  emit();
}

/** Reads the server's copy (no row yet = defaults) and keeps it on the phone. */
export async function loadPrefs(uid: string): Promise<NotificationPrefs> {
  const { data, error } = await supabase.from("notification_preferences").select(COLUMNS).eq("user_id", uid).maybeSingle();
  if (error) throw error;
  const prefs = { ...DEFAULT_PREFS, ...((data as Partial<NotificationPrefs> | null) ?? {}) };
  prefs.quiet_start = prefs.quiet_start.slice(0, 5);
  prefs.quiet_end = prefs.quiet_end.slice(0, 5);
  remember(uid, prefs);
  return prefs;
}

/** Saves a change at once on the phone, then on the server; puts it back if the server refuses. */
export async function savePrefs(uid: string, patch: Partial<NotificationPrefs>): Promise<void> {
  const before = cachedPrefs(uid);
  const next = { ...before, ...patch };
  remember(uid, next);
  const { error } = await supabase.from("notification_preferences").upsert({ user_id: uid, ...next, updated_at: new Date().toISOString() });
  if (error) {
    remember(uid, before);
    throw error;
  }
}

export function useNotificationPrefs(uid: string): NotificationPrefs {
  cachedPrefs(uid);
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => (current?.uid === uid ? current.prefs : DEFAULT_PREFS),
  );
}

/** Whether to stay quiet now (quiet hours in the person's home time zone, the phone's when unknown). */
export function quietNow(prefs: NotificationPrefs, timeZone: string | null, now = new Date()): boolean {
  const tz = timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
  return inQuietHours({ start: prefs.quiet_start, end: prefs.quiet_end }, now, tz);
}
