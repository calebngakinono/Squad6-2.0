import type * as NotificationsModule from "expo-notifications";
import { AppState, Platform } from "react-native";

// The one place the app talks to iOS notifications: banners and Lock Screen alerts created on the phone
// (local notifications). Remote pushes from the server arrive through the same module. Loaded
// defensively, like haptics, so a development build without the native module simply has none.
//
// While the app is open, banners are not shown on top of it: the screen itself (and an in-app card)
// says what happened. The clocks of a gym workout are the exception: their end makes its sound either way, for a phone
// that lies on a bench, and shows its banner to someone who is on another screen.

let N: typeof NotificationsModule | null = null;
let watching = 0;
/** For what shows the workout's countdown while it is in sight, so the end of that needs no banner. Returns what to call when it no longer is. */
export const watchWorkout = () => {
  watching++;
  return () => void watching--;
};
/** What marks the end of a rest or of a timed set among the notifications. */
export const WORKOUT_CUE = "workout";
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  N = require("expo-notifications");
  N?.setNotificationHandler({
    handleNotification: async ({ request }) => {
      const open = AppState.currentState === "active";
      const clock = request.content.data?.cue === WORKOUT_CUE;
      return { shouldShowBanner: !open || (clock && !watching), shouldShowList: !open, shouldPlaySound: !open || clock, shouldSetBadge: false };
    },
  });
} catch {
  N = null;
}

export const notificationsModule = () => N;

/** Android channels: one per kind, so people can tune them in system settings. */
export const CHANNELS = {
  // The gym rest timer's "rest's up" cue. Same id as before (it once also carried guided-run cues), so
  // Android keeps the sound settings people chose for it.
  steps: { id: "workout-steps", name: "Rest timer" },
  workouts: { id: "workouts", name: "Workouts and points" },
} as const;

let channelsReady = false;
async function ensureChannels() {
  if (!N || channelsReady || Platform.OS !== "android") return;
  channelsReady = true;
  for (const c of Object.values(CHANNELS)) {
    await N.setNotificationChannelAsync(c.id, { name: c.name, importance: N.AndroidImportance.HIGH }).catch(() => {});
  }
}

export async function notificationsAllowed(): Promise<boolean> {
  try {
    return !!N && (await N.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

/** Asks for permission (iOS shows its sheet once). False if refused or unavailable. */
export async function askForNotifications(): Promise<boolean> {
  if (!N) return false;
  try {
    await ensureChannels();
    const current = await N.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await N.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })).granted;
  } catch {
    return false;
  }
}

export type LocalNotice = {
  /** Stable id: the same id replaces an earlier notification instead of stacking a duplicate. */
  id: string;
  title: string;
  body: string;
  /** The screen it opens when tapped (an app route). */
  url: string;
  channel?: keyof typeof CHANNELS;
};

/** Shows a notification now, when allowed. Never throws: notifications are a convenience. */
export async function notifyNow(n: LocalNotice): Promise<boolean> {
  if (!N || !(await notificationsAllowed())) return false;
  try {
    await ensureChannels();
    await N.scheduleNotificationAsync({
      identifier: n.id,
      content: { title: n.title, body: n.body, sound: true, data: { url: n.url } },
      trigger: Platform.OS === "android" ? { channelId: CHANNELS[n.channel ?? "workouts"].id } : null,
    });
    return true;
  } catch {
    return false;
  }
}
