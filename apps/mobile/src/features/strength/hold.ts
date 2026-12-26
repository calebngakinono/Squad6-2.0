// A timed set (a plank, an L-sit, a farmer's carry): someone is counted in while they get into position, then timed until
// they stop it. Wall-clock based like the rest, so it is right when the phone was locked in between. The seconds it logs
// are measured, and can be corrected like any set. Pure, so it is unit-tested.

export type Hold = { setId: string; goAt: number; /** Seconds it aims for. */ aim: number | null };

/** Time to put the phone down and get into position (seconds). */
export const COUNT_IN_S = 5;
/** Without anything to aim for, the picture is all lit after this long (seconds). */
const OPEN_S = 60;

export const startHold = (setId: string, aim: number | null, countIn = COUNT_IN_S, now = Date.now()): Hold => ({ setId, goAt: now + countIn * 1000, aim });

/** ready: counting in. holding: being timed. reached: past what it aimed for, and still being timed. */
export function holdPhase(hold: Hold | null, now: number): "ready" | "holding" | "reached" | null {
  if (!hold) return null;
  if (now < hold.goAt) return "ready";
  return hold.aim && now >= hold.goAt + hold.aim * 1000 ? "reached" : "holding";
}

/** Seconds until it starts, rounded up. */
export const secondsToGo = (hold: Hold, now: number): number => Math.max(0, Math.ceil((hold.goAt - now) / 1000));

/** Whole seconds held, rounded down: nobody gets a second they didn't hold. */
export const secondsHeld = (hold: Hold, now = Date.now()): number => Math.max(0, Math.floor((now - hold.goAt) / 1000));

/** How much of what it aims for is done, 0 to 1. */
export const holdShare = (hold: Hold, now: number): number => Math.min(1, Math.max(0, (now - hold.goAt) / 1000 / (hold.aim ?? OPEN_S)));
