import { useEffect, useState } from "react";
import { loadSquadHome } from "@/features/squads/api";
import { useSession } from "@/lib/session";
import { chatApi, chatErrorMessage } from "./api";

/**
 * Sends one of my finished workouts to my squad's chat. The server writes the message from its own records (activity,
 * minutes, counted points or "unverified"), so it can't claim more than was earned. No squad, no `squad`.
 */
export function useSquadShare(sessionId: string | undefined) {
  const { session } = useSession();
  const userId = session?.user.id;
  const [squad, setSquad] = useState<{ id: string; name: string } | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    loadSquadHome(userId).then(
      (h) => setSquad(h.kind === "in-squad" ? { id: h.squad.id, name: h.squad.name } : null),
      () => setSquad(null),
    );
  }, [userId]);

  async function send() {
    if (!sessionId) return;
    setState("sending");
    setError(null);
    try {
      await chatApi.shareWorkout(sessionId);
      setState("sent");
    } catch (e) {
      setError(chatErrorMessage(e));
      setState("idle");
    }
  }

  return { squad, state, error, send };
}
