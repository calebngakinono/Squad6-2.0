// The rest timer between sets: a countdown that starts when a set is logged, from the exercise's
// suggested rest. Wall-clock based (start and end times), so it survives the app being closed and is
// right when the phone comes back. Phone only: rest is never sent anywhere and never used for points.
// Pure, so it is unit-tested.

export type Rest = { itemId: string; startedAt: number; endsAt: number };

/** Shortest and longest rest the controls allow (seconds). */
export const REST_MIN_S = 0;
export const REST_MAX_S = 15 * 60;
/** One tap of −/+ on the rest timer. */
export const REST_STEP_S = 15;
/** How long the screen says that a rest is up before it goes back to the exercise (seconds). */
export const REST_OVER_S = 20;

export function startRest(itemId: string, restS: number, now: number): Rest {
  const s = Math.min(REST_MAX_S, Math.max(REST_MIN_S, Math.round(restS)));
  return { itemId, startedAt: now, endsAt: now + s * 1000 };
}

/** Seconds left, rounded up (so "0:01" shows until the very end); 0 once it's up. */
export function restLeft(rest: Rest, now: number): number {
  return Math.max(0, Math.ceil((rest.endsAt - now) / 1000));
}

/** running: time left. over: it has just run out. Null without a rest, and once it is long past. */
export function restPhase(rest: Rest | null | undefined, now: number): "running" | "over" | null {
  if (!rest || now >= rest.endsAt + REST_OVER_S * 1000) return null;
  return restLeft(rest, now) > 0 ? "running" : "over";
}

/** Share of the rest done, 0 to 1. */
export function restShare(rest: Rest, now: number): number {
  const total = rest.endsAt - rest.startedAt;
  if (total <= 0) return 1;
  return Math.min(1, Math.max(0, (now - rest.startedAt) / total));
}

/** Longer or shorter by `bySeconds`; never ends before now, never longer than the maximum. */
export function adjustRest(rest: Rest, bySeconds: number, now: number): Rest {
  const endsAt = Math.min(rest.startedAt + REST_MAX_S * 1000, Math.max(now, rest.endsAt + bySeconds * 1000));
  return { ...rest, endsAt };
}

/** "1:30", "0:05". */
export function formatRest(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The same as a voice says it: "1 minute 30 seconds left". */
export function spokenLeft(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const parts = [minutes > 0 ? `${minutes} ${minutes === 1 ? "minute" : "minutes"}` : "", rest > 0 || minutes === 0 ? `${rest} ${rest === 1 ? "second" : "seconds"}` : ""];
  return `${parts.filter(Boolean).join(" ")} left`;
}

/** For a countdown that stands alone: "Rest, 1 minute 30 seconds left". */
export const spokenRest = (seconds: number) => `Rest, ${spokenLeft(seconds)}`;
