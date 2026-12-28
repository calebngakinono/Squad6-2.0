import { spoken } from "@squad-six/shared";
import { Redirect } from "expo-router";
import { useState } from "react";
import { Button } from "@/components/button";
import { ShareSheet } from "@/components/share-sheet";
import { AchievementPoster } from "@/features/achievements/poster";
import { lineOf } from "@/features/achievements/record";
import { achievementToShare, type SharedAchievement } from "@/features/achievements/share";
import { compose } from "@/features/social/compose";
import { useSession } from "@/lib/session";

export default function ShareAchievementScreen() {
  const [achievement] = useState(achievementToShare);
  const { session } = useSession();
  return achievement && session ? <ShareAchievement {...achievement} userId={session.user.id} /> : <Redirect href="/" />;
}

// An achievement on its way out: as a picture through the phone's own share sheet, or as a post.
function ShareAchievement({ card, name, posted, userId }: SharedAchievement & { userId: string }) {
  return (
    <ShareSheet
      title="Share this achievement"
      name={`${card.name}, ${spoken(lineOf(card))}`}
      poster={(at) => <AchievementPoster {...at} card={card} athlete={{ id: userId, name }} />}
      others={
        posted ? null : (
          <Button
            label="Post on Social"
            variant="secondary"
            accessibilityHint="Add a caption and choose who sees it before posting"
            onPress={() => compose({ kind: "achievement", card }, { fixed: true })}
          />
        )
      }
    />
  );
}
