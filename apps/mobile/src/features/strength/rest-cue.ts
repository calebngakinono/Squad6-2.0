import Storage from "expo-sqlite/kv-store";
import { Platform } from "react-native";
import { CHANNELS, notificationsAllowed, notificationsModule } from "@/lib/notifications";

// "Rest's up" on a locked phone: one local notification scheduled for the end of the rest, replaced
// whenever the rest changes and cancelled when it is skipped or the workout pauses or ends. Nothing is
// sent anywhere. While the app is open the screen and a haptic do the job (lib/notifications hides
// notifications in the foreground). Permission is the one asked for workout cues; never asked here.

const N = notificationsModule();
const ID_KEY = "squadsix.gym.rest_cue_id";

let chain: Promise<void> = Promise.resolve();
const serial = (fn: () => Promise<void>) => {
  chain = chain.then(fn, fn).catch(() => {});
  return chain;
};

async function cancelSaved() {
  const id = Storage.getItemSync(ID_KEY);
  if (id) await N?.cancelScheduledNotificationAsync(id).catch(() => {});
  Storage.removeItemSync(ID_KEY);
}

export const cancelRestCue = () => serial(cancelSaved);

/** Schedules the cue `inSec` from now (nothing for a rest that is already up). */
export function scheduleRestCue(inSec: number, title: string, body: string) {
  return serial(async () => {
    await cancelSaved();
    if (!N || inSec < 1 || !(await notificationsAllowed())) return;
    const id = await N.scheduleNotificationAsync({
      content: { title, body, sound: true, ...(Platform.OS === "android" ? {} : { interruptionLevel: "active" as const }) },
      trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: inSec, ...(Platform.OS === "android" ? { channelId: CHANNELS.steps.id } : {}) },
    });
    Storage.setItemSync(ID_KEY, id);
  });
}
