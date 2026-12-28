import type { SocialAchievementCard, SocialSeasonCard, SocialWorkoutCard } from "@squad-six/shared";
import { router } from "expo-router";
import type { MediaChoice } from "./media";

/** Something of mine on its way into a post. The server writes the post's card from its own record. */
export type Attachment = { kind: "workout"; id: string; card: SocialWorkoutCard } | { kind: "achievement"; card: SocialAchievementCard } | { kind: "season"; card: SocialSeasonCard };

/** What goes into a post with its words: one thing at most. */
export type Enclosed = MediaChoice | Attachment;

type Start = {
  what: Attachment | null;
  /** It comes from its own page to be shared: the post is about it, and nothing can take its place. */
  fixed: boolean;
};
let start: Start = { what: null, fixed: false };

/** Opens the composer, empty or with something of mine. That is handed over here and not in the address, so no link can put anything invented in it. */
export function compose(what: Attachment | null = null, { fixed = false } = {}) {
  start = { what, fixed };
  // From the sheet where a thing is shared it takes that one's place.
  router[fixed ? "replace" : "push"]("/social-new");
}

export const toPost = () => start;
