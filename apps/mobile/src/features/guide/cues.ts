import type * as NotificationsModule from "expo-notifications";
import Storage from "expo-sqlite/kv-store";
import { AppState, Platform } from "react-native";
import { cueFor, upcomingCues } from "./cue-plan";
import type { GuideStep, Mark } from "./model";

// Step cues on a locked phone: local notifications (sound and vibration on the lock screen, or on a
// watch mirroring the phone). Time steps are scheduled ahead and rescheduled whenever the plan or its
// position changes; distance steps are cued the moment GPS shows them done. Nothing is sent anywhere:
// these are local notifications only. While the app is open the screen and a haptic do the job, so
// cues are not shown on top of it.

// Loaded defensively, like haptics: a development build made before expo-notifications was added just
// has no cues instead of crashing at import.
let N: typeof NotificationsModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  N = require("expo-notifications");
} catch {
  N = null;
}

const IDS_KEY = "squadsix.guide.cue_ids";
const CHANNEL = "workout-steps";

try {
  N?.setNotificationHandler({
    handleNotification: async () => {
      const open = AppState.currentState === "active";
      return { shouldShowBanner: !open, shouldShowList: !open, shouldPlaySound: !open, shouldSetBadge: false };
    },
  });
} catch {
  N = null;
}

let ready: Promise<boolean> | null = null;

/** Notification permission, asked once when the first planned workout starts. False if refused. */
export function enableCues(): Promise<boolean> {
  ready ??= (async () => {
    const Notifications = N;
    if (!Notifications) return false;
    try {
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync(CHANNEL, { name: "Workout steps", importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 250, 150, 250] });
      }
      const current = await Notifications.getPermissionsAsync();
      if (current.granted) return true;
      if (!current.canAskAgain) return false;
      return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })).granted;
    } catch {
      return false; // a build without the module, or notifications unavailable
    }
  })();
  const result = ready;
  void result.then((ok) => {
    if (!ok) ready = null; // ask again next time (Settings may have changed)
  });
  return result;
}

export async function cuesAllowed(): Promise<boolean> {
  try {
    return !!N && (await N.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

// Scheduling runs one call at a time, so a cancel never races a newer schedule.
let chain: Promise<void> = Promise.resolve();
const serial = (fn: () => Promise<void>) => {
  chain = chain.then(fn, fn).catch(() => {});
  return chain;
};

async function cancelSaved() {
  const raw = Storage.getItemSync(IDS_KEY);
  const ids: string[] = raw ? (JSON.parse(raw) as string[]) : [];
  await Promise.all(ids.map((id) => N?.cancelScheduledNotificationAsync(id).catch(() => {})));
  Storage.removeItemSync(IDS_KEY);
}

/** Removes every scheduled step cue (pause, finish, discard). */
export function cancelCues() {
  return serial(cancelSaved);
}

/** Replaces the scheduled cues with the ones from where the workout is now. Only while it is running. */
export function scheduleCues(steps: readonly GuideStep[], marks: readonly Mark[], activeSec: number, distM: number | null, miles: boolean) {
  return serial(async () => {
    await cancelSaved();
    const Notifications = N;
    if (!Notifications || !(await cuesAllowed())) return;
    const ids: string[] = [];
    for (const cue of upcomingCues(steps, marks, activeSec, distM, miles)) {
      ids.push(
        await Notifications.scheduleNotificationAsync({
          content: { title: cue.title, body: cue.body, sound: true, ...(Platform.OS === "android" ? {} : { interruptionLevel: "active" as const }) },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: cue.inSec, ...(Platform.OS === "android" ? { channelId: CHANNEL } : {}) },
        }),
      );
    }
    Storage.setItemSync(IDS_KEY, JSON.stringify(ids));
  });
}

/** A step just changed while the phone was away from the app (a distance step done): cue it now. */
export async function cueNow(steps: readonly GuideStep[], index: number, miles: boolean) {
  if (!N || AppState.currentState === "active" || !(await cuesAllowed())) return;
  try {
    await N.scheduleNotificationAsync({ content: { ...cueFor(steps, index, miles), sound: true }, trigger: Platform.OS === "android" ? { channelId: CHANNEL } : null });
  } catch {
    // Not fatal: the screen shows the step when the app is opened.
  }
}
