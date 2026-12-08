import Constants from "expo-constants";
import Storage from "expo-sqlite/kv-store";
import { Platform } from "react-native";
import { supabase } from "@/lib/supabase";
import { notificationsAllowed, notificationsModule } from "@/lib/notifications";

// Remote push: this phone's Expo push token, registered to the signed-in account so the server can reach
// it (supabase/migrations/*_push_notifications.sql). Only once the person has allowed notifications; never
// asks by itself. Removed on sign-out, so a shared phone stops getting the previous person's pushes.

const KEY = "squadsix.push_token";

/** Registers this phone for pushes to `uid`, if notifications are allowed. Quietly does nothing otherwise. */
export async function registerPush(uid: string): Promise<void> {
  const N = notificationsModule();
  if (!N || Platform.OS === "web" || !(await notificationsAllowed())) return;
  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const { data: token } = await N.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    const { error } = await supabase.rpc("register_push_token", { token, platform: Platform.OS === "ios" ? "ios" : "android" });
    if (!error) Storage.setItemSync(KEY, token);
  } catch {
    // No push credentials in this build, or offline: try again next launch.
  }
}

/** Before signing out: this phone stops receiving the account's pushes. */
export async function unregisterPush(): Promise<void> {
  const token = Storage.getItemSync(KEY);
  if (!token) return;
  try {
    await supabase.rpc("unregister_push_token", { token });
  } catch {
    // Offline: the server drops it when Expo reports the device gone, or when another account claims it.
  }
  Storage.removeItemSync(KEY);
}
