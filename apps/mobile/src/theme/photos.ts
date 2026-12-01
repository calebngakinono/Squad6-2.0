import type { ImageSourcePropType } from "react-native";
import type { Activity } from "@/features/workout/machine";

// Photographs bundled with the app (assets/images/photos, CC0 from StockSnap via Openverse: free to use,
// no attribution required; sources in PHOTO_CREDITS.md). Used sparingly, where a picture says more than
// words: the activity tiles, finding a squad, and the first Social post. Never as filler next to numbers.

export const ACTIVITY_PHOTOS: Record<Activity, ImageSourcePropType> = {
  run: require("../../assets/images/photos/activity-run.jpg"),
  walk: require("../../assets/images/photos/activity-walk.jpg"),
  hike: require("../../assets/images/photos/activity-hike.jpg"),
  cycle: require("../../assets/images/photos/activity-cycle.jpg"),
  swim: require("../../assets/images/photos/activity-swim.jpg"),
  strength: require("../../assets/images/photos/activity-strength.jpg"),
  hiit: require("../../assets/images/photos/activity-hiit.jpg"),
  yoga: require("../../assets/images/photos/activity-yoga.jpg"),
  indoor_cardio: require("../../assets/images/photos/activity-indoor_cardio.jpg"),
  other: require("../../assets/images/photos/activity-other.jpg"),
};

export const HERO_PHOTOS = {
  /** Runners on a park road: finding or starting a squad. */
  squad: require("../../assets/images/photos/hero-squad.jpg") as ImageSourcePropType,
  /** Two runners on a bridge: the first Social post. */
  social: require("../../assets/images/photos/hero-social.jpg") as ImageSourcePropType,
};
