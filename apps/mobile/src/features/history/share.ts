import type { SocialWorkoutCard } from "@squad-six/shared";
import { router } from "expo-router";

/** One of my workouts on its way out. */
export type Shared = {
  card: SocialWorkoutCard;
  /** How many new bests were in it. */
  bests?: number;
  name: string;
  /** Without it the workout is on Social already, and only its picture can go out. */
  sessionId?: string;
};

let shared: Shared | null = null;

/** Opens the ways to share a workout. It is handed over here and not in the address, so no link can put invented numbers on a picture. */
export function openShare(workout: Shared) {
  shared = workout;
  router.push("/share-workout");
}

/** The workout that was handed over. A link that opens the page by itself finds none. */
export const toShare = () => shared;
