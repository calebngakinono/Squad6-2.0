import { messageTime, type ChatMessage } from "@squad-six/shared";
import { router, useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { MessageRow } from "@/components/message-row";
import { firstName } from "@/features/goals/view";
import type { MySquad } from "@/features/squads/api";
import { SquadAvatar } from "@/features/squads/squad-photo";
import { size } from "@/theme/tokens";
import { loadLatestMessage } from "./api";
import { chatPreview } from "./preview";
import { useUnread } from "./unread";

type Props = { squad: Pick<MySquad, "id" | "name" | "members">; userId: string; avatars: Record<string, string | null | undefined> };

/** The last thing said in the squad's chat, and how much of it is new. Opens the chat. */
export function LatestMessage({ squad, userId, avatars }: Props) {
  const unread = useUnread();
  // Undefined until it is known: then the row only names the chat.
  const [message, setMessage] = useState<ChatMessage | null | undefined>();
  const { id } = squad;
  const focused = useIsFocused();
  // Again when I come back to it, and when something new has come.
  useEffect(() => {
    if (!focused) return;
    let current = true;
    loadLatestMessage(id).then(
      (m) => current && setMessage(m),
      () => {},
    );
    return () => {
      current = false;
    };
  }, [focused, id, unread]);

  const mine = message?.user_id === userId;
  const sender = squad.members.find((m) => m.userId === message?.user_id)?.name;
  return (
    <MessageRow
      picture={
        message ? (
          <Avatar name={sender ?? null} path={avatars[message.user_id]} size={size.avatar.member} tone={mine ? "accent" : "raised"} />
        ) : (
          <SquadAvatar squadId={id} name={squad.name} size={size.avatar.member} />
        )
      }
      title="Squad chat"
      preview={message ? chatPreview(message, mine ? "You" : firstName(sender, "A former member")) : message === null ? "Nobody has written yet. Say hello." : "Messages, photos and workouts"}
      when={message ? messageTime(message.created_at, new Date()) : undefined}
      unread={unread}
      onPress={() => router.push("/chat")}
    />
  );
}
