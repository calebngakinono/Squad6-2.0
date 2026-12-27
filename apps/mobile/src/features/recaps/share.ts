import type { SocialSeasonCard } from "@squad-six/shared";
import { router } from "expo-router";
import type { Titled } from "./view";

/** A season of mine or of my squad on its way out: still to choose what goes with it, or as it was posted. */
export type SharedRecap = {
  /** What I am called. */
  name: string | null;
} & ({ of: Titled; posted?: undefined } | { of?: undefined; posted: SocialSeasonCard });

let shared: SharedRecap | null = null;

/** Opens the ways to share it. It is handed over here and not in the address, so no link can put invented numbers on a picture. */
export function openShareRecap(recap: SharedRecap) {
  shared = recap;
  router.push("/share-recap");
}

/** The one that was handed over. A link that opens the page by itself finds none. */
export const recapToShare = () => shared;
