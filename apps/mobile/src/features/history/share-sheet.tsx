import type { SocialWorkoutCard } from "@squad-six/shared";
import { router } from "expo-router";
import { useRef } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button } from "@/components/button";
import { ButtonRow } from "@/components/button-row";
import { Notice } from "@/components/notice";
import { T } from "@/components/screen-text";
import { Sheet } from "@/components/sheet";
import { useSquadShare } from "@/features/chat/use-squad-share";
import { shareCardImage, type CardHandle } from "@/lib/share-image";
import { layout } from "@/theme/tokens";
import { shortDay, WorkoutPoster } from "./poster";
import type { Done } from "./share-card";

/** The picture takes this much of the screen's height at most, so the ways to share it are on the screen as well. */
const SHARE = 0.53;

type Props = {
  card: SocialWorkoutCard;
  done: Done;
  name: string;
  /** Without it the workout is on Social already, and only its picture can go out. */
  sessionId?: string;
  onDismiss: () => void;
};

// A workout on its way out: as a picture through the phone's own share sheet, into the squad's chat, or as a post.
export function ShareSheet({ card, done, name, sessionId, onDismiss }: Props) {
  const { width, height } = useWindowDimensions();
  const picture = useRef<CardHandle>(null);
  const chat = useSquadShare(sessionId);
  const wide = Math.min(width, layout.modalWidth) - 2 * layout.gutter;
  return (
    <Sheet title="Share this workout" onDismiss={onDismiss}>
      <View style={styles.middle}>
        <WorkoutPoster {...{ card, done, name, picture }} squad={chat.squad} width={Math.round(Math.min(wide, height * SHARE * 0.8))} />
      </View>
      <Button label="Share picture" icon="square.and.arrow.up" onPress={() => void shareCardImage(picture, `${name}, ${shortDay(card.local_date)}`)} />
      {sessionId ? (
        <ButtonRow>
          {chat.squad ? (
            chat.state === "sent" ? (
              <Button
                label="Open chat"
                variant="secondary"
                onPress={() => {
                  onDismiss();
                  router.push("/chat");
                }}
              />
            ) : (
              <Button label="Send to squad" variant="secondary" busy={chat.state === "sending"} accessibilityHint={`Puts it in the chat of ${chat.squad.name}`} onPress={() => void chat.send()} />
            )
          ) : null}
          <Button
            label="Post on Social"
            variant="secondary"
            accessibilityHint="Add a caption and choose who sees it before posting"
            onPress={() => {
              onDismiss();
              router.push({ pathname: "/social-new", params: { workout: sessionId, card: JSON.stringify(card) } });
            }}
          />
        </ButtonRow>
      ) : null}
      {chat.state === "sent" ? (
        <T variant="small" tone="textSecondary" align="center" accessibilityLiveRegion="polite">
          {`Sent to ${chat.squad?.name}.`}
        </T>
      ) : null}
      {chat.error ? <Notice message={chat.error} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({ middle: { alignItems: "center" } });
