import type { SocialAchievementCard } from "@squad-six/shared";
import { router } from "expo-router";

/** An achievement of mine or of my squad on its way out. */
export type SharedAchievement = {
  card: SocialAchievementCard;
  /** What I am called. */
  name: string;
  /** It is on Social already, and only its picture can go out. */
  posted?: boolean;
};

let shared: SharedAchievement | null = null;

/** Opens the ways to share it. It is handed over here and not in the address, so no link can put an invented title on a picture. */
export function openShareAchievement(achievement: SharedAchievement) {
  shared = achievement;
  router.push("/share-achievement");
}

/** The one that was handed over. A link that opens the page by itself finds none. */
export const achievementToShare = () => shared;
