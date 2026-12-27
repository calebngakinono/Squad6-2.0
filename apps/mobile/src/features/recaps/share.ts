import { router } from "expo-router";
import type { cupOf } from "@/theme/prints";
import type { Titled } from "./view";

/** A season of mine or of my squad on its way out. */
export type SharedRecap = Titled & {
  /** What I am called, or my squad. */
  name: string | null;
  /** The best cup that was won in it. */
  cup: ReturnType<typeof cupOf>;
};

let shared: SharedRecap | null = null;

/** Opens the ways to share it. It is handed over here and not in the address, so no link can put invented numbers on a picture. */
export function openShareRecap(recap: SharedRecap) {
  shared = recap;
  router.push("/share-recap");
}

/** The one that was handed over. A link that opens the page by itself finds none. */
export const recapToShare = () => shared;
