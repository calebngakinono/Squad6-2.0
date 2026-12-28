import { useEffect, useState, useSyncExternalStore } from "react";
import { isOpen, workoutStore } from "./store";

export const useWorkout = () => useSyncExternalStore(workoutStore.subscribe, workoutStore.getSnapshot);

/** Whether a workout is going on, or paused. Renders only when that changes. */
export const useWorkoutOpen = () => useSyncExternalStore(workoutStore.subscribe, () => isOpen(workoutStore.getSnapshot().workout));

/**
 * Re-renders every second while `running`, for a clock that counts from or to `from`: just after each whole second of it,
 * so it never shows a second late.
 */
export function useNow(running: boolean, from = 0): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const at = Date.now();
      setNow(at);
      const into = (((at - from) % 1000) + 1000) % 1000;
      timer = setTimeout(tick, 1000 - into + 5);
    };
    let timer = setTimeout(tick, 0); // catch up at once after resuming
    return () => clearTimeout(timer);
  }, [running, from]);
  // When not running, the live time doesn't depend on "now" (no open interval), so the last value is fine.
  return now;
}
