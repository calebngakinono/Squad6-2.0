import Storage from "expo-sqlite/kv-store";
import { Platform } from "react-native";
import { CHANNELS, notificationsAllowed, notificationsModule, WORKOUT_CUE } from "@/lib/notifications";

// The end of a rest, or of the time a set aims for, on a locked phone or one that lies on a bench: one local
// notification, replaced whenever that time changes and cancelled when the rest is skipped or the workout pauses or
// ends. Nothing is sent anywhere. With the app open it makes its sound too, beside the screen and a buzz
// (lib/notifications). A tap on it opens the workout. Permission is the one asked for workout cues; never asked here.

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

export const cancelCue = () => serial(cancelSaved);

/** Schedules the cue `inSec` from now (nothing for a time that is up already). */
export function scheduleCue(inSec: number, title: string, body: string) {
  return serial(async () => {
    await cancelSaved();
    if (!N || inSec < 1 || !(await notificationsAllowed())) return;
    const id = await N.scheduleNotificationAsync({
      content: { title, body, sound: true, data: { url: "/workout", cue: WORKOUT_CUE }, ...(Platform.OS === "android" ? {} : { interruptionLevel: "active" as const }) },
      trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: inSec, ...(Platform.OS === "android" ? { channelId: CHANNELS.steps.id } : {}) },
    });
    Storage.setItemSync(ID_KEY, id);
  });
}
