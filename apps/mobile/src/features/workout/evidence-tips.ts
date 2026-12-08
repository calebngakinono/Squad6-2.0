// What would let a workout earn points next time, by activity. Pure, so it is unit-tested. These are
// tips only: an answer to "where did you train?" never earns points by itself.

export type TrainingPlace = "outdoors" | "indoors";

/** Activities where indoors or outdoors changes what can verify the workout. */
export const ASKS_PLACE = new Set(["run", "walk", "hike", "cycle"]);

const HEALTH_APP = "saves workouts to Apple Health";

/**
 * The one or two most useful things to do differently. `place` is the person's own answer, only
 * asked for ASKS_PLACE activities; `healthConnected` is whether Apple Health is connected on this phone.
 */
export function evidenceTips(activity: string, place: TrainingPlace | null, healthConnected: boolean): string[] {
  const tips: string[] = [];
  switch (activity) {
    case "strength":
      tips.push("Log at least 6 sets as you go, ticking each one off.");
      break;
    case "run":
    case "walk":
    case "hike":
      tips.push(
        place === "indoors"
          ? "On a treadmill, keep your phone in a pocket or armband so it can count your steps."
          : "Outside, allow Location for Squad Six so GPS can record the route, and keep your phone on you.",
      );
      break;
    case "cycle":
      tips.push(
        place === "indoors"
          ? `Indoors, record the ride with a bike app, smart trainer or watch that ${HEALTH_APP}.`
          : "Outside, allow Location for Squad Six so GPS can record the ride.",
      );
      break;
    case "swim":
      tips.push(`Record the swim with a watch or swim tracker that ${HEALTH_APP}.`);
      break;
    case "yoga":
      tips.push(`Record the session with a watch, a heart-rate strap or a yoga app that ${HEALTH_APP}.`);
      break;
    default:
      tips.push("Keep your phone in a pocket or armband so it can count your movement.");
  }
  if (!healthConnected) {
    tips.push("Connect Apple Health so a workout from a watch or another app is matched automatically.");
  }
  return tips;
}

/**
 * For a workout that was too short: the next step, with the minimum read from the server's own reason
 * ("Active time was under the 20-minute minimum."), so the phone never hard-codes the rule. Null for any
 * other reason (e.g. the daily limit, whose reason already says what happened).
 */
export function tooShortTip(reason: string | null): string | null {
  const minutes = reason?.match(/under the (\d+)-minute minimum/i)?.[1];
  return minutes ? `Workouts earn points from ${minutes} minutes of active time. Pausing stops the clock.` : null;
}

/**
 * The line on an activity's tile in the picker: what will let it earn points, said before the timer
 * starts rather than discovered after the workout. Matches evidenceTips; it never promises points.
 */
export function pointsHint(activity: string, healthConnected: boolean): string {
  switch (activity) {
    case "run":
    case "walk":
    case "hike":
      return "GPS records your distance";
    case "cycle":
      return "GPS records your ride";
    case "strength":
      return "Log 6 sets to earn points";
    case "swim":
    case "yoga":
      return healthConnected ? "Earns points from a watch workout in Apple Health" : "Earns points only with Apple Health";
    default:
      return "Keep your phone on you to earn points";
  }
}

/** The points line for where the workout happens (the quick-start screen's Outdoor / Indoor choice). */
export function placeHint(activity: string, indoor: boolean, healthConnected: boolean): string {
  if (!indoor) return pointsHint(activity, healthConnected);
  if (activity === "cycle") return healthConnected ? "Indoors, points come from a watch or bike app workout in Apple Health" : "Indoors, a ride earns points only with Apple Health";
  return "Indoors, your phone counts your steps: keep it in a pocket or armband";
}
