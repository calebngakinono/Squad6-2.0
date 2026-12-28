import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Button } from "@/components/button";
import { Notice } from "@/components/notice";
import { T } from "@/components/screen-text";
import { ShareSheet } from "@/components/share-sheet";
import { useSquadShare } from "@/features/chat/use-squad-share";
import { shortDay, WorkoutPoster } from "@/features/history/poster";
import { toShare, type Shared } from "@/features/history/share";
import { compose } from "@/features/social/compose";

export default function ShareWorkoutScreen() {
  const [workout] = useState(toShare);
  return workout ? <ShareWorkout {...workout} /> : <Redirect href="/" />;
}

// A workout on its way out: as a picture through the phone's own share sheet, into the squad's chat, or as a post.
function ShareWorkout({ card, bests, name, sessionId }: Shared) {
  const chat = useSquadShare(sessionId);
  return (
    <ShareSheet
      title="Share this workout"
      name={`${name}, ${shortDay(card.local_date)}`}
      poster={(at) => <WorkoutPoster {...at} {...{ card, bests, name }} squad={chat.squad} />}
      others={
        sessionId
          ? [
              !chat.squad ? null : chat.state === "sent" ? (
                <Button key="chat" label="Open chat" variant="secondary" onPress={() => router.replace("/chat")} />
              ) : (
                <Button key="chat" label="Send to squad" variant="secondary" busy={chat.state === "sending"} accessibilityHint={`Puts it in the chat of ${chat.squad.name}`} onPress={() => void chat.send()} />
              ),
              <Button
                key="social"
                label="Post on Social"
                variant="secondary"
                accessibilityHint="Add a caption and choose who sees it before posting"
                onPress={() => compose({ kind: "workout", id: sessionId, card }, { fixed: true })}
              />,
            ]
          : null
      }
    >
      {chat.error ? <Notice message={chat.error} /> : null}
      {chat.state === "sent" ? (
        <T variant="small" tone="textSecondary" align="center" accessibilityLiveRegion="polite">
          {`Sent to ${chat.squad?.name}.`}
        </T>
      ) : null}
    </ShareSheet>
  );
}
