import { SEP, type ChatMessage } from "@squad-six/shared";
import { activityLabel } from "@/features/history/view";

/** A message in one line, for where the chat is only named: "Noor: See you at 6?", "You shared a workout ∙ Gym ∙ 47 min". */
export function chatPreview(message: Pick<ChatMessage, "kind" | "body" | "workout">, sender: string): string {
  const said = message.body?.replace(/\s+/g, " ").trim();
  if (message.kind === "workout" && message.workout) {
    const { activity, name, active_minutes } = message.workout;
    return [`${sender} shared a workout`, activityLabel(activity, name), `${active_minutes} min`].join(SEP);
  }
  if (message.kind === "photo" && !said) return `${sender} sent a photo`;
  return `${sender}: ${said ?? ""}`;
}
