import { Redirect, router, Stack } from "expo-router";
import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { Notice } from "@/components/notice";
import { Screen } from "@/components/screen";
import { T } from "@/components/screen-text";
import { SheetClose } from "@/components/sheet-close";
import { useSquadShare } from "@/features/chat/use-squad-share";
import { shortDay, WorkoutPoster } from "@/features/history/poster";
import { toShare, type Shared } from "@/features/history/share";
import { useSharePicture } from "@/lib/share-image";
import { layout, space } from "@/theme/tokens";

/** The picture takes this much of the screen's height at most, so the ways to share it are on the screen as well. */
const SHARE = 0.55;

export default function ShareWorkoutScreen() {
  const [workout] = useState(toShare);
  return workout ? <ShareWorkout {...workout} /> : <Redirect href="/" />;
}

// A workout on its way out: as a picture through the phone's own share sheet, into the squad's chat, or as a post.
function ShareWorkout({ card, done, name, sessionId }: Shared) {
  const { width, height } = useWindowDimensions();
  const { picture, busy, share } = useSharePicture();
  const chat = useSquadShare(sessionId);
  const wide = Math.min(width, layout.modalWidth) - 2 * layout.gutter;
  return (
    <Screen
      header
      footer={
        <>
          <Button label="Share picture" icon="square.and.arrow.up" busy={busy !== null} onPress={() => share(`${name}, ${shortDay(card.local_date)}`)} />
          {sessionId ? (
            <ButtonRow>
              {!chat.squad ? null : chat.state === "sent" ? (
                <Button label="Open chat" variant="secondary" onPress={() => router.replace("/chat")} />
              ) : (
                <Button label="Send to squad" variant="secondary" busy={chat.state === "sending"} accessibilityHint={`Puts it in the chat of ${chat.squad.name}`} onPress={() => void chat.send()} />
              )}
              <Button
                label="Post on Social"
                variant="secondary"
                accessibilityHint="Add a caption and choose who sees it before posting"
                onPress={() => router.replace({ pathname: "/social-new", params: { workout: sessionId, card: JSON.stringify(card) } })}
              />
            </ButtonRow>
          ) : null}
        </>
      }
    >
      <Stack.Screen options={{ title: "Share this workout", headerLeft: () => <SheetClose label="Close" /> }} />
      <View style={styles.middle}>
        <WorkoutPoster {...{ card, done, name, picture }} squad={chat.squad} width={Math.round(Math.min(wide, height * SHARE * 0.8))} />
        <View style={styles.said}>
          {chat.error ? <Notice message={chat.error} /> : null}
          {chat.state === "sent" ? (
            <T variant="small" tone="textSecondary" align="center" accessibilityLiveRegion="polite">
              {`Sent to ${chat.squad?.name}.`}
            </T>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: { flexGrow: 1, alignItems: "center", justifyContent: "center", gap: space.inset },
  // Its room is always there, so the picture stays where it is when the words come.
  said: { alignSelf: "stretch", minHeight: 21 },
});
