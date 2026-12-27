import type { SocialAchievementCard, SocialSeasonCard, SocialWorkoutCard } from "@squad-six/shared";
import { router } from "expo-router";

/** Something of mine on its way into a post. The server writes the post's card from its own record. */
export type Attachment = { kind: "workout"; id: string; card: SocialWorkoutCard } | { kind: "achievement"; card: SocialAchievementCard } | { kind: "season"; card: SocialSeasonCard };

let attached: Attachment | null = null;

/** Opens the composer, empty or with something of mine. That is handed over here and not in the address, so no link can put anything invented in it. */
export function compose(what: Attachment | null = null, how: "push" | "replace" = "push") {
  attached = what;
  router[how]("/social-new");
}

export const toPost = () => attached;
