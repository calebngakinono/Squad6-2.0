import type { Sign } from "@/components/icon";
import type { Activity } from "./machine";

/** An athlete doing the activity, for the activity picker and cards. */
export const ACTIVITY_SYMBOL: Record<Activity, Sign> = {
  run: "run",
  walk: "walk",
  hike: "hike",
  cycle: "cycle",
  swim: "swim",
  strength: "strength",
  hiit: "hiit",
  yoga: "yoga",
  indoor_cardio: "indoor_cardio",
  other: "timer",
};
