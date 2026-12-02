import type { SFSymbol } from "@/components/icon";
import type { Activity } from "./machine";

/** A small figure doing the activity (SF Symbols' fitness figures), for the activity picker and cards. */
export const ACTIVITY_SYMBOL: Record<Activity, SFSymbol> = {
  run: "figure.run",
  walk: "figure.walk",
  hike: "figure.hiking",
  cycle: "figure.outdoor.cycle",
  swim: "figure.pool.swim",
  strength: "figure.strengthtraining.traditional",
  hiit: "figure.highintensity.intervaltraining",
  yoga: "figure.yoga",
  indoor_cardio: "figure.elliptical",
  other: "figure.mixed.cardio",
};
