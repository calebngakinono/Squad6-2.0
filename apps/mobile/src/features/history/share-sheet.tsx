import type { SocialWorkoutCard } from "@squad-six/shared";
import { useRef } from "react";
import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { ShareWorkoutButton } from "@/features/chat/share-workout-button";
import { ResultCard } from "@/features/workout/result-card";
import { shareCardImage, type CardHandle } from "@/lib/share-image";

type Props = {
  card: SocialWorkoutCard;
  /** In place of the points, for a workout that earned none. */
  note?: string;
  sessionId: string;
  onDismiss: () => void;
};

// A workout on its way out: as a picture through the phone's own share sheet, or into the squad's chat.
export function ShareSheet({ card, note, sessionId, onDismiss }: Props) {
  const picture = useRef<CardHandle>(null);
  return (
    <Sheet title="Share this workout" onDismiss={onDismiss}>
      <ResultCard card={card} cardRef={picture} note={note} />
      <Button label="Share as image" icon="square.and.arrow.up" onPress={() => void shareCardImage(picture)} />
      <ShareWorkoutButton sessionId={sessionId} onLeave={onDismiss} />
    </Sheet>
  );
}
