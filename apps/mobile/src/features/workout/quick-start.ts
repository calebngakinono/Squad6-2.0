import { Alert } from "react-native";
import { router } from "expo-router";
import { enableCues } from "@/features/guide/cues";
import { formatParam } from "@/features/guide/format";
import { newGuideId, rememberQuick, rememberStarted, type QuickChoice } from "@/features/guide/store";
import { activityInfo, type Activity } from "./machine";
import { goalParam, goalPlan, goalsFor, PLACES } from "./session-setup";
import { refreshGuideCues, startWorkout } from "./store";
import { usesMiles } from "./tracking/track";

const NOUN: Partial<Record<Activity, string>> = { run: "run", walk: "walk", hike: "hike", cycle: "ride" };
export const nounFor = (a: Activity) => NOUN[a] ?? activityInfo(a).label.toLowerCase();

export const NO_CHOICE: QuickChoice = { indoor: false, goal: "open", values: {} };

/** The goal value to use (the remembered one, or the activity's starting point). */
export function goalValueOf(activity: Activity, choice: QuickChoice): number {
  const goal = goalsFor(activity, choice.indoor).includes(choice.goal) ? choice.goal : "open";
  return goal === "open" ? 0 : (choice.values[goal] ?? goalParam(activity, goal).start);
}

/** "Treadmill run", "Indoor ride", "Run". */
export function quickTitle(activity: Activity, indoor: boolean): string {
  const place = PLACES[activity];
  const label = activityInfo(activity).label;
  return indoor && place ? `${place.indoor} ${label.toLowerCase()}` : label;
}

/**
 * Starts a run, walk, hike or ride now with these choices (from the quick-start screen, or Home's
 * "Run again" with the ones used last time). False if another workout is open.
 */
export function startQuick(activity: Activity, choice: QuickChoice): boolean {
  const miles = usesMiles(Intl.DateTimeFormat().resolvedOptions().locale);
  const goal = goalsFor(activity, choice.indoor).includes(choice.goal) ? choice.goal : "open";
  const value = goalValueOf(activity, choice);
  const text = goal === "open" ? null : formatParam(goalParam(activity, goal).param, value, miles);
  const plan = goalPlan(activity, goal, value, newGuideId, `${text} ${nounFor(activity)}`);
  if (!startWorkout(activity, null, plan, { indoor: choice.indoor, paceGoalS: goal === "pace" ? value : null })) {
    Alert.alert("You already have a workout open", "Finish or discard it first.");
    return false;
  }
  rememberQuick(activity, { ...choice, goal });
  if (plan) {
    rememberStarted(plan);
    void enableCues().then((ok) => ok && refreshGuideCues());
  }
  router.dismissAll();
  router.push("/workout");
  return true;
}
