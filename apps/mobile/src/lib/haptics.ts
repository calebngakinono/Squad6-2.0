import type * as HapticsModule from "expo-haptics";

// Small taps of feedback for the moments that matter. Never required for meaning (the screen always
// shows what happened) and never thrown: a phone without a haptic engine, or a development build made
// before expo-haptics was added, just stays quiet instead of crashing at import.
let Haptics: typeof HapticsModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Haptics = require("expo-haptics");
} catch {
  Haptics = null;
}

const quiet = () => {};
const run = (fn: (h: typeof HapticsModule) => Promise<void>) => {
  if (!Haptics) return;
  try {
    void fn(Haptics).catch(quiet);
  } catch {
    // Native module missing in this build.
  }
};

export const haptic = {
  /** A main button pressed. */
  tap: () => run((h) => h.impactAsync(h.ImpactFeedbackStyle.Light)),
  /** An option picked (choice row, pill, segment). */
  select: () => run((h) => h.selectionAsync()),
  /** Something worth celebrating landed (a finished workout counted, onboarding done). */
  success: () => run((h) => h.notificationAsync(h.NotificationFeedbackType.Success)),
  /** Something failed. */
  error: () => run((h) => h.notificationAsync(h.NotificationFeedbackType.Error)),
};
