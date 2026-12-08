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

export function startRest(itemId: string, restS: number, now: number): Rest {
  const s = Math.min(REST_MAX_S, Math.max(REST_MIN_S, Math.round(restS)));
  return { itemId, startedAt: now, endsAt: now + s * 1000 };
}

/** Seconds left, rounded up (so "0:01" shows until the very end); 0 once it's up. */
export function restLeft(rest: Rest, now: number): number {
  return Math.max(0, Math.ceil((rest.endsAt - now) / 1000));
}

/** Share of the rest done, 0 to 1, for the progress bar. */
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
