import type { ImageSourcePropType } from "react-native";

// Photographs bundled with the app (assets/images/photos, CC0 from StockSnap via Openverse: free to use,
// no attribution required; sources in PHOTO_CREDITS.md). Used sparingly, where a picture says more than
// words: finding a squad and the first Social post (the activity tiles use drawn figures since 2026-12-02). Never as filler next to numbers.

export const HERO_PHOTOS = {
  /** Runners on a park road: finding or starting a squad. */
  squad: require("../../assets/images/photos/hero-squad.jpg") as ImageSourcePropType,
  /** Two runners on a bridge: the first Social post. */
  social: require("../../assets/images/photos/hero-social.jpg") as ImageSourcePropType,
};
