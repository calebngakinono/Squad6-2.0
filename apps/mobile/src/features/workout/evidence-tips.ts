// What would let a workout earn points next time. Pure, so it is unit-tested.

type Workout = {
  activity: string;
  /** From another app or a watch, through Apple Health. */
  imported: boolean;
  /** Apple Health is connected on this phone. */
  healthConnected: boolean;
};

/** The one or two most useful things to do differently. Gym workouts are logged here, everything else comes from a health record. */
export function evidenceTips({ activity, imported, healthConnected }: Workout): string[] {
  const connect = healthConnected ? [] : ["Connect Apple Health so a workout from a watch or another app is matched automatically."];
  if (activity !== "strength") return ["Record it with a watch that measures your heart rate.", ...connect];
  return imported ? ["Wear a watch that measures your heart rate, or log your sets in Squad Six as you go."] : ["Log at least 6 sets as you go, ticking each one off.", ...connect];
}

/**
 * For a workout that was too short: the next step, with the minimum read from the server's own reason
 * ("Active time was under the 20-minute minimum."), so the phone never hard-codes the rule. Null for any
 * other reason (e.g. the daily limit, whose reason already says what happened).
 */
export function tooShortTip(reason: string | null, imported = false): string | null {
  const minutes = reason?.match(/under the (\d+)-minute minimum/i)?.[1];
  return minutes ? `Workouts earn points from ${minutes} minutes of active time.${imported ? "" : " Pausing stops the clock."}` : null;
}
